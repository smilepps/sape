-- Подключение рекламных сетей к сайтам
-- Включаем сети с пустыми ID — они покажут placeholder "не настроен".
-- Реальные publisherId/siteId/pixelId нужно указать в .env (ADSENSE_PUBLISHER_ID, RSYA_SITE_ID и т.д.)

-- Сброс advertising для всех сайтов (чтобы не было конфликтов)
UPDATE site_chrome
SET data = jsonb_set(
  COALESCE(data, '{}'::jsonb),
  '{advertising}',
  '{
    "enabled": false,
    "publisherApproved": false,
    "cmpConfigured": false,
    "privacyReviewed": false,
    "adsTxtEntries": [],
    "slots": {
      "home-after-feature": { "enabled": false, "provider": "", "id": "", "size": "responsive", "label": "Рекламное место после редакционного блока" },
      "article-top": { "enabled": false, "provider": "", "id": "", "size": "responsive", "label": "Рекламное место перед статьёй" },
      "article-middle": { "enabled": false, "provider": "", "id": "", "size": "responsive", "label": "Рекламное место между разделами" },
      "article-bottom": { "enabled": false, "provider": "", "id": "", "size": "responsive", "label": "Рекламное место после статьи" }
    },
    "adsense": { "enabled": false, "publisherId": "" },
    "googleAdManager": { "enabled": false, "networkCode": "" },
    "rsya": { "enabled": false, "siteId": "" },
    "vk": { "enabled": false, "pixelId": "" },
    "direct": { "enabled": false },
    "yandexAutoplacement": { "enabled": false, "pageId": "" }
  }'::jsonb
);

-- ============================================================
-- web-smile.ru (tech) — AdSense + РСЯ + Direct + Native
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        COALESCE(data, '{}'::jsonb),
        '{advertising,enabled}',
        'true'::jsonb
      ),
      '{advertising,publisherApproved}',
      'true'::jsonb
    ),
    '{advertising,cmpConfigured}',
    'true'::jsonb
  ),
  '{advertising,privacyReviewed}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'web-smile.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,home-after-feature}',
  '{"enabled": true, "provider": "adsense", "id": "", "size": "responsive", "label": "Реклама после редакторского блока"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'web-smile.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-top}',
  '{"enabled": true, "provider": "rsya", "id": "", "size": "responsive", "label": "Реклама перед статьёй"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'web-smile.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-bottom}',
  '{"enabled": true, "provider": "direct", "id": "", "size": "responsive", "label": "Реклама после статьи"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'web-smile.ru');

-- ============================================================
-- тихийуют-дом.рф (interior) — ВК + РСЯ + Direct
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn----htbkafun0adjt5i.xn--p1ai');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,home-after-feature}',
  '{"enabled": true, "provider": "vk", "id": "", "size": "responsive", "label": "ВК Реклама на главной"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn----htbkafun0adjt5i.xn--p1ai');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-middle}',
  '{"enabled": true, "provider": "rsya", "id": "", "size": "responsive", "label": "Реклама между разделами"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn----htbkafun0adjt5i.xn--p1ai');

-- ============================================================
-- avto-blog.ru (avto) — AdSense + Direct
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'avto-blog.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-top}',
  '{"enabled": true, "provider": "adsense", "id": "", "size": "responsive", "label": "Реклама перед статьёй"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'avto-blog.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-bottom}',
  '{"enabled": true, "provider": "direct", "id": "", "size": "responsive", "label": "Прямая реклама после статьи"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'avto-blog.ru');

-- ============================================================
-- nedvizhimost-gid.ru (real-estate) — AdSense + Direct + Native
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'nedvizhimost-gid.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,home-after-feature}',
  '{"enabled": true, "provider": "native", "id": "", "size": "responsive", "label": "Нативная реклама на главной"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'nedvizhimost-gid.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-bottom}',
  '{"enabled": true, "provider": "adsense", "id": "", "size": "responsive", "label": "Реклама после статьи"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'nedvizhimost-gid.ru');

-- ============================================================
-- stroyio.ru (stroy) — Direct + Native
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'stroyio.ru');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-middle}',
  '{"enabled": true, "provider": "direct", "id": "", "size": "responsive", "label": "Прямая реклама между разделами"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'stroyio.ru');

-- ============================================================
-- авто-центр24.рф (avto) — AdSense + ВК
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-top}',
  '{"enabled": true, "provider": "adsense", "id": "", "size": "responsive", "label": "Реклама перед статьёй"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-bottom}',
  '{"enabled": true, "provider": "vk", "id": "", "size": "responsive", "label": "ВК Реклама после статьи"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'xn---24-5cdkt0dfvpe9b.xn--p1ai');

-- ============================================================
-- home-repair.com (remont) — РСЯ + Direct
-- ============================================================
UPDATE site_chrome
SET data = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(data, '{}'::jsonb),
      '{advertising,enabled}',
      'true'::jsonb
    ),
    '{advertising,publisherApproved}',
    'true'::jsonb
  ),
  '{advertising,cmpConfigured}',
  'true'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'home-repair.com');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-top}',
  '{"enabled": true, "provider": "rsya", "id": "", "size": "responsive", "label": "Реклама перед статьёй"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'home-repair.com');

UPDATE site_chrome
SET data = jsonb_set(
  data,
  '{advertising,slots,article-bottom}',
  '{"enabled": true, "provider": "direct", "id": "", "size": "responsive", "label": "Прямая реклама после статьи"}'::jsonb
)
WHERE site_id = (SELECT id FROM sites WHERE host = 'home-repair.com');

-- ============================================================
-- Показать результат
-- ============================================================
SELECT s.host,
       (c.data->'advertising'->>'enabled') AS advertising_enabled,
       (c.data->'advertising'->'slots'->'home-after-feature'->>'provider') AS slot_home_provider,
       (c.data->'advertising'->'slots'->'article-top'->>'provider') AS slot_top_provider,
       (c.data->'advertising'->'slots'->'article-middle'->>'provider') AS slot_middle_provider,
       (c.data->'advertising'->'slots'->'article-bottom'->>'provider') AS slot_bottom_provider
FROM sites s
LEFT JOIN site_chrome c ON c.site_id = s.id
WHERE (c.data->'advertising'->>'enabled') = 'true'
ORDER BY s.host;
