BEGIN;
-- Удалить пустую строку-сироту sites (id 19, без контента)
DELETE FROM sites WHERE id = 19 AND host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai';

-- Перенести автосайт (id 1) на новый домен
UPDATE sites SET host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai' WHERE id = 1;

-- Реестр: старый avto-домен заменить новым, сироту id 14 убрать
DELETE FROM site_registry WHERE id = 14;
UPDATE site_registry
   SET domain = 'xn---24-5cdkt0dfvpe9b.xn--p1ai'
 WHERE id = 1 AND domain = 'avto-blog.ru';

-- Chrome: домен и канонический адрес
UPDATE site_chrome
   SET data = jsonb_set(jsonb_set(data, '{domain}', '"xn---24-5cdkt0dfvpe9b.xn--p1ai"'), '{canonicalUrl}', '"https://xn---24-5cdkt0dfvpe9b.xn--p1ai"')
 WHERE site_id = 1;
COMMIT;

SELECT id, domain, topic FROM site_registry ORDER BY id;
SELECT id, host FROM sites ORDER BY id;
SELECT data->>'domain', data->>'canonicalUrl' FROM site_chrome WHERE site_id = 1;