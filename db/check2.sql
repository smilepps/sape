\echo '=== chrome for 16, 17 ==='
SELECT site_id, left(data::text, 500) FROM site_chrome WHERE site_id IN (16,17);

\echo '=== i18n ru full for 16, 17 ==='
SELECT site_id, data::text FROM site_i18n WHERE lang='ru' AND site_id IN (16,17);

\echo '=== 6 articles without ru translation (via publications) ==='
SELECT a.id, p.site_id, p.slug, t.title, t.lang
FROM articles a
JOIN article_publications p ON p.article_id = a.id
JOIN article_translations t ON t.article_id = a.id
WHERE NOT EXISTS (SELECT 1 FROM article_translations t2 WHERE t2.article_id = a.id AND t2.lang = 'ru')
  AND NOT (t.title ~ '[А-Яа-яЁё]')
ORDER BY a.id, t.lang;

\echo '=== zone keys in chrome ==='
SELECT site_id, data->>'zone' AS zone FROM site_chrome ORDER BY site_id;

\echo '=== sections/faqs of non-ru articles: lang distribution ==='
SELECT s.lang, count(*) FROM article_sections s
JOIN article_translations t ON t.article_id = s.article_id
WHERE NOT EXISTS (SELECT 1 FROM article_translations t2 WHERE t2.article_id = s.article_id AND t2.lang = 'ru')
GROUP BY s.lang;
SELECT f.lang, count(*) FROM article_faqs f
WHERE NOT EXISTS (SELECT 1 FROM article_faqs f2 WHERE f2.article_id = f.article_id AND f2.lang = 'ru')
GROUP BY f.lang;

\echo '=== paragraphs/items counts (language-neutral tables) ==='
SELECT count(*) AS paragraphs FROM article_paragraphs;
SELECT count(*) AS items FROM article_section_items;

\echo '=== any translation row with both ru and non-ru for same article ==='
SELECT article_id, count(*) FROM article_translations GROUP BY article_id HAVING count(*) > 1 LIMIT 10;