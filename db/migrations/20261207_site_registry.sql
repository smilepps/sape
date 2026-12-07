CREATE TABLE IF NOT EXISTS site_registry (
  id         SERIAL PRIMARY KEY,
  domain     VARCHAR(255) NULL UNIQUE,
  topic      VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (domain IS NULL OR domain <> '')
);

COMMENT ON TABLE site_registry IS 'Реестр сайтов: domain=topic; domain=NULL — сайт без домена на <topic>.localhost';
COMMENT ON COLUMN site_registry.domain IS 'Домен сайта без протокола/порта; NULL — сайт без домена';
COMMENT ON COLUMN site_registry.topic IS 'Уникальная тематика; per-topic файлы в components/topic/<topic>';
COMMENT ON COLUMN site_registry.created_at IS 'Время создания записи';
