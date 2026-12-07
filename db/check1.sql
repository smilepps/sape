\echo '=== 1. Articles without ru translation ==='
SELECT count(*) AS no_ru_articles
FROM articles a
WHERE NOT EXISTS (SELECT 1 FROM article_translations t WHERE t.article_id = a.id AND t.lang = 'ru');

\echo '=== 2. Of those: how many have a cyrillic non-ru translation ==='
SELECT count(DISTINCT a.id) AS cyrillic_candidates
FROM articles a
JOIN article_translations t ON t.article_id = a.id AND t.lang <> 'ru'
WHERE t.title ~ '[А-Яа-яЁё]'
  AND NOT EXISTS (SELECT 1 FROM article_translations t2 WHERE t2.article_id = a.id AND t2.lang = 'ru');

\echo '=== 3. Non-cyrillic, non-ru articles without ru (the 6 bio ones?) ==='
SELECT a.id, a.site_id, string_agg(DISTINCT t.lang, ',') AS langs, string_agg(t.title, ' | ') AS titles
FROM articles a
JOIN article_translations t ON t.article_id = a.id AND t.lang <> 'ru'
WHERE NOT (t.title ~ '[А-Яа-яЁё]')
  AND NOT EXISTS (SELECT 1 FROM article_translations t2 WHERE t2.article_id = a.id AND t2.lang = 'ru')
GROUP BY a.id, a.site_id;

\echo '=== 4. Duplicate publications (site_id, slug) ==='
SELECT site_id, slug, count(*) FROM article_publications GROUP BY site_id, slug HAVING count(*) > 1;

\echo '=== 5. Duplicate stats rows ==='
SELECT site_id, slug, count(*) FROM article_stats GROUP BY site_id, slug HAVING count(*) > 1;

\echo '=== 6. site_chrome sample shape ==='
SELECT site_id, left(data::text, 300) AS chrome_head FROM site_chrome ORDER BY site_id LIMIT 3;

\echo '=== 7. site_i18n rows ==='
SELECT site_id, lang, left(data::text, 200) AS i18n_head FROM site_i18n ORDER BY site_id, lang;

\echo '=== 8. sites.default_lang values ==='
SELECT id, host, default_lang FROM sites ORDER BY id;

\echo '=== 9. publications without matching articles / orphans ==='
SELECT count(*) AS pub_orphans FROM article_publications p LEFT JOIN articles a ON a.id = p.article_id WHERE a.id IS NULL;
SELECT count(*) AS stats_orphans FROM article_stats s LEFT JOIN sites s2 ON s2.id = s.site_id WHERE s2.id IS NULL;