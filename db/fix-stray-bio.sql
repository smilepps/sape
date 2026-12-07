-- 1. Убрать био-статью review-bio-cell-replacement с не-bio сайтов
DELETE FROM article_publications
WHERE slug = 'review-bio-cell-replacement' AND site_id NOT IN (2,3);

-- 2. Удалить био-статьи с сайта 6 (diy): контент не соответствует тематике
DELETE FROM article_publications p
USING articles a
WHERE p.article_id = a.id
  AND p.site_id = 6
  AND (
    a.category IN ('bioethics','biotechnology','longevity','molecular-biology','regeneration','rejuvenation','biology')
    OR a.category_label IN ('Биоэтика','Биотехнологии','Долголетие','Молекулярная биология','Регенерация','Омоложение')
  );

-- Итог: сколько био-статей осталось на не-bio сайтах (должно быть 0)
SELECT p.site_id, count(*) AS remaining_bio
FROM article_publications p
JOIN articles a ON a.id = p.article_id
WHERE p.site_id NOT IN (2,3)
  AND (
    a.category IN ('bioethics','biotechnology','longevity','molecular-biology','regeneration','rejuvenation','biology')
    OR a.category_label IN ('Биоэтика','Биотехнологии','Долголетие','Молекулярная биология','Регенерация','Омоложение')
  )
GROUP BY p.site_id;