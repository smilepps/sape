-- Миграция 1: удаление языкового слоя и зон, консолидация на русском.
\set ON_ERROR_STOP on
BEGIN;

-- 1. Кириллические не-ru переводы статей без ru-перевода -> ru
UPDATE article_translations t
SET lang = 'ru'
WHERE t.lang <> 'ru'
  AND t.title ~ '[А-Яа-яЁё]'
  AND NOT EXISTS (
    SELECT 1 FROM article_translations t2
    WHERE t2.article_id = t.article_id AND t2.lang = 'ru'
  );

-- 2. Дедупликация ru-строк (оставить минимальный id на статью)
DELETE FROM article_translations t
WHERE t.lang = 'ru'
  AND EXISTS (
    SELECT 1 FROM article_translations t2
    WHERE t2.article_id = t.article_id AND t2.lang = 'ru' AND t2.id < t.id
  );

-- 3. Удалить все не-ru переводы, кроме 6 статей bio.com (переводятся отдельно)
DELETE FROM article_translations
WHERE lang <> 'ru'
  AND article_id NOT IN (17,20,21,22,23,27);

-- 4. Разделы/FAQ: снести все языковые версии кроме ru и en
DELETE FROM article_sections WHERE lang NOT IN ('ru','en');
DELETE FROM article_faqs WHERE lang NOT IN ('ru','en');

-- 5. У статей, у которых уже есть ru-разделы, удалить en-версии (дубли переводов)
DELETE FROM article_sections s
WHERE s.lang = 'en'
  AND EXISTS (SELECT 1 FROM article_sections s2 WHERE s2.article_id = s.article_id AND s2.lang = 'ru');
DELETE FROM article_faqs f
WHERE f.lang = 'en'
  AND EXISTS (SELECT 1 FROM article_faqs f2 WHERE f2.article_id = f.article_id AND f2.lang = 'ru');

-- 6. Оставшиеся en-разделы/FAQ (56 кириллических статей + 6 bio) -> ru.
--    Контент bio-статей будет заменён русским переводом сразу после миграции.
UPDATE article_sections SET lang = 'ru' WHERE lang = 'en';
UPDATE article_faqs SET lang = 'ru' WHERE lang = 'en';

-- 7. Очистить сиротствующие абзацы и элементы списков
DELETE FROM article_paragraphs WHERE section_id NOT IN (SELECT id FROM article_sections);
DELETE FROM article_section_items WHERE section_id NOT IN (SELECT id FROM article_sections);

-- 8. Слияние ru-оверлея site_i18n в site_chrome (семенатика mergeDict из site-db.ts)
DO $$
DECLARE
  r RECORD;
  base JSONB;
  dict JSONB;
  k TEXT;
  v JSONB;
  arrkey TEXT;
  bi INT;
BEGIN
  FOR r IN
    SELECT c.site_id, c.data, i.data AS dict
    FROM site_chrome c
    JOIN site_i18n i ON i.site_id = c.site_id AND i.lang = 'ru'
  LOOP
    base := COALESCE(r.data, '{}'::jsonb);
    dict := COALESCE(r.dict, '{}'::jsonb);

    IF dict ? 'site' THEN
      FOR k, v IN SELECT key, value FROM jsonb_each(dict->'site')
      LOOP
        base := jsonb_set(base, ARRAY[k], v);
      END LOOP;
    END IF;

    FOREACH arrkey IN ARRAY ARRAY['categories','groups','navSections'] LOOP
      IF base ? arrkey AND dict ? arrkey
         AND jsonb_typeof(base->arrkey) = 'array'
         AND jsonb_typeof(dict->arrkey) = 'array' THEN
        FOR bi IN 0..(jsonb_array_length(base->arrkey) - 1) LOOP
          IF bi < jsonb_array_length(dict->arrkey) THEN
            base := jsonb_set(base, ARRAY[arrkey, bi::text],
                      (base->arrkey)->bi || (dict->arrkey)->bi);
          END IF;
        END LOOP;
      END IF;
    END LOOP;

    UPDATE site_chrome SET data = base WHERE site_id = r.site_id;
  END LOOP;
END $$;

-- 9. Убрать ключи zone/lang из хромы и страниц
UPDATE site_chrome SET data = data - 'zone' - 'lang' WHERE data ? 'zone' OR data ? 'lang';
UPDATE site_pages SET data = data - 'zone' WHERE data ? 'zone';

-- 10. Снести таблицу i18n и языковые колонки
DROP TABLE IF EXISTS site_i18n;
ALTER TABLE sites DROP COLUMN IF EXISTS default_lang;
ALTER TABLE article_translations DROP COLUMN lang;
ALTER TABLE article_sections DROP COLUMN lang;
ALTER TABLE article_faqs DROP COLUMN lang;

-- 11. Уникальные ограничения (нужны для ON CONFLICT в views/likes)
CREATE UNIQUE INDEX IF NOT EXISTS uq_article_publications_site_slug ON article_publications(site_id, slug);
CREATE UNIQUE INDEX IF NOT EXISTS uq_article_stats_site_slug ON article_stats(site_id, slug);
CREATE UNIQUE INDEX IF NOT EXISTS uq_article_translations_article ON article_translations(article_id);

-- 12. Индексы под горячие пути запросов
CREATE INDEX IF NOT EXISTS idx_sites_host ON sites(host);
CREATE INDEX IF NOT EXISTS idx_article_publications_slug ON article_publications(slug);
CREATE INDEX IF NOT EXISTS idx_site_pages_site ON site_pages(site_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_site_pages_site_key ON site_pages(site_id, page_key);
CREATE INDEX IF NOT EXISTS idx_site_faq_site ON site_faq(site_id);
CREATE INDEX IF NOT EXISTS idx_site_keywords_site ON site_keywords(site_id);

COMMIT;

-- Контроль
SELECT 'translations_total' AS check_name, count(*) FROM article_translations;
SELECT 'articles_without_translation' AS check_name, count(*) FROM articles a WHERE NOT EXISTS (SELECT 1 FROM article_translations t WHERE t.article_id = a.id);
SELECT 'sections_left' AS check_name, count(*) FROM article_sections;
SELECT 'faqs_left' AS check_name, count(*) FROM article_faqs;
SELECT 'chrome_zone_left' AS check_name, count(*) FROM site_chrome WHERE data ? 'zone';
SELECT 'i18n_table' AS check_name, to_regclass('site_i18n')::text;
SELECT 'bio6_translations_alive' AS check_name, count(*) FROM article_translations WHERE article_id IN (17,20,21,22,23,27);