-- Подключаем дополнительные домены к существующим темам.
-- Одна тема может иметь несколько доменов, поэтому убираем UNIQUE по topic.

ALTER TABLE site_registry DROP CONSTRAINT IF EXISTS site_registry_topic_key;

INSERT INTO site_registry (domain, topic) VALUES
  ('stroyio.ru', 'stroy'),
  ('xn---24-5cdkt0dfvpe9b.xn--p1ai', 'avto')
ON CONFLICT (domain) DO UPDATE SET topic = EXCLUDED.topic;

COMMENT ON COLUMN site_registry.topic IS 'Тематика components/topic/<topic>; одна тема может иметь несколько доменов';
