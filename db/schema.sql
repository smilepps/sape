-- ============================================================================
-- SAPE: нормализованная схема PostgreSQL (вариант Б)
-- Статьи связаны с темами (topics), публикации — с сайтами (article_publications).
-- Все таблицы и столбцы снабжены комментариями на русском языке.
-- ============================================================================

-- Функция проверки текста на CJK-символы (китайский/японский/корейский).
-- Возвращает TRUE, если строка содержит иероглифы/кандзи/хангыль/полноширинные знаки.
CREATE OR REPLACE FUNCTION no_cjk(s text) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT s IS NOT NULL AND s ~ '[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef\uac00-\ud7a3]';
$$;
COMMENT ON FUNCTION no_cjk(text) IS 'Проверка строки на CJK-символы: TRUE — содержит иероглифы, кандзи, хангыль или полноширинные знаки';

-- ----------------------------------------------------------------------------
-- Сайты сети (17 строк: домены-каталоги content/sites)
-- ----------------------------------------------------------------------------
CREATE TABLE sites (
  id           SERIAL PRIMARY KEY,                -- Идентификатор сайта
  host         VARCHAR(100) NOT NULL UNIQUE,    -- Доменное имя сайта (совпадает с именем каталога)
  default_lang VARCHAR(5)   NOT NULL,            -- Язык по умолчанию: ru для .ru/.xn--p1ai/bio.localhost/dwsads.localhost, иначе en
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now() -- Время создания записи
);
COMMENT ON TABLE  sites IS 'Сайты сети (17 доменов), контент-хрома остаётся в site.json на файловой системе';
COMMENT ON COLUMN sites.id IS 'Идентификатор сайта';
COMMENT ON COLUMN sites.host IS 'Доменное имя сайта (совпадает с именем каталога в content/sites)';
COMMENT ON COLUMN sites.default_lang IS 'Язык по умолчанию: ru для русскоязычных хостов, иначе en';
COMMENT ON COLUMN sites.created_at IS 'Время создания записи';

-- ----------------------------------------------------------------------------
-- Реестр сайтов/тематик: единственный источник domain -> topic
-- ----------------------------------------------------------------------------
CREATE TABLE site_registry (
  id         SERIAL PRIMARY KEY,                         -- Идентификатор записи
  domain     VARCHAR(255) NULL UNIQUE,                   -- Домен; NULL — сайт без домена
  topic      VARCHAR(100) NOT NULL,                      -- Тематика components/topic/<topic> (одна тема — несколько доменов)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),         -- Время создания записи
  CHECK (domain IS NULL OR domain <> '')                  -- Пустой домен хранить как NULL
);
COMMENT ON TABLE site_registry IS 'Реестр сайтов: domain -> topic; domain=NULL — сайт без домена на <topic>.localhost';
COMMENT ON COLUMN site_registry.domain IS 'Домен сайта без протокола/порта; NULL — сайт без домена';
COMMENT ON COLUMN site_registry.topic IS 'Тематика components/topic/<topic>; одна тема может иметь несколько доменов';
COMMENT ON COLUMN site_registry.created_at IS 'Время создания записи';

-- ----------------------------------------------------------------------------
-- Темы (slug-реестр; ярлыки тем хранятся на уровне переводов статей)
-- ----------------------------------------------------------------------------
CREATE TABLE topics (
  id         SERIAL PRIMARY KEY,                 -- Идентификатор темы
  slug       VARCHAR(100) NOT NULL UNIQUE,      -- Слаг темы (например, bioetika)
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now() -- Время создания записи
);
COMMENT ON TABLE  topics IS 'Реестр тем (slug); ярлыки тем локализованы на уровне переводов статей';
COMMENT ON COLUMN topics.id IS 'Идентификатор темы';
COMMENT ON COLUMN topics.slug IS 'Слаг темы (например, bioetika)';
COMMENT ON COLUMN topics.created_at IS 'Время создания записи';

-- ----------------------------------------------------------------------------
-- Связь сайтов и тем (многие-ко-многим): объединение тем опубликованных статей
-- ----------------------------------------------------------------------------
CREATE TABLE site_topics (
  site_id  INTEGER NOT NULL REFERENCES sites(id)  ON DELETE CASCADE, -- Ссылка на сайт
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE, -- Ссылка на тему
  PRIMARY KEY (site_id, topic_id)                                     -- Уникальность пары сайт-тема
);
COMMENT ON TABLE  site_topics IS 'Связь сайтов и тем (многие-ко-многим) — объединение тем опубликованных на сайте статей';
COMMENT ON COLUMN site_topics.site_id IS 'Ссылка на сайт';
COMMENT ON COLUMN site_topics.topic_id IS 'Ссылка на тему';

-- ----------------------------------------------------------------------------
-- Авторы (дедупликация по кортежу имя-роль-био; все поля nullable)
-- ----------------------------------------------------------------------------
CREATE TABLE authors (
  id   SERIAL PRIMARY KEY,                          -- Идентификатор автора
  name VARCHAR(100),                                -- Имя автора (может отсутствовать)
  role VARCHAR(100),                                -- Роль/должность автора (может отсутствовать)
  bio  VARCHAR(500),                                -- Биография автора (может отсутствовать)
  UNIQUE (name, role, bio)                          -- Защита от дублей при вставке
);
COMMENT ON TABLE  authors IS 'Авторы статей, дедуплицированные по кортежу имя-роль-био';
COMMENT ON COLUMN authors.id IS 'Идентификатор автора';
COMMENT ON COLUMN authors.name IS 'Имя автора (может отсутствовать)';
COMMENT ON COLUMN authors.role IS 'Роль или должность автора (может отсутствовать)';
COMMENT ON COLUMN authors.bio IS 'Биография автора (может отсутствовать)';

-- ----------------------------------------------------------------------------
-- Статьи (каноническая запись; переводы — в article_translations)
-- ----------------------------------------------------------------------------
CREATE TABLE articles (
  id            SERIAL PRIMARY KEY,                 -- Идентификатор статьи
  topic_id      INTEGER REFERENCES topics(id) ON DELETE SET NULL, -- Тема статьи (NULL у review-статьи)
  author_id     INTEGER REFERENCES authors(id) ON DELETE SET NULL, -- Автор статьи (NULL при пустом объекте автора)
  type          VARCHAR(10),                        -- Тип статьи: guide или review (NULL допускается)
  category      VARCHAR(50),                        -- Слаг категории (может отсутствовать у review)
  category_label VARCHAR(60),                       -- Канонический ярлык категории
  topic_label   VARCHAR(100),                       -- Канонический ярлык темы
  grp           VARCHAR(50),                        -- Группа статьи (legacy-поле group)
  hidden        BOOLEAN NOT NULL DEFAULT false,     -- Признак скрытия статьи в каталогах
  image_url     VARCHAR(500),                       -- Канонический URL обложки
  image_alt     VARCHAR(150),                       -- Канониальный alt обложки
  published_at  DATE,                               -- Дата публикации (может отсутствовать у review)
  modified_at   DATE,                               -- Дата изменения (может отсутствовать)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(), -- Время создания записи
  CONSTRAINT articles_type_check CHECK (type IS NULL OR type IN ('guide', 'review')) -- Допустимые типы статей
);
COMMENT ON TABLE  articles IS 'Статьи: каноническая запись, переводы хранятся в article_translations';
COMMENT ON COLUMN articles.id IS 'Идентификатор статьи';
COMMENT ON COLUMN articles.topic_id IS 'Тема статьи (NULL у review-статьи без темы)';
COMMENT ON COLUMN articles.author_id IS 'Автор статьи (NULL при пустом объекте автора)';
COMMENT ON COLUMN articles.type IS 'Тип статьи: guide или review (NULL допускается)';
COMMENT ON COLUMN articles.category IS 'Слаг категории (может отсутствовать у review-статьи)';
COMMENT ON COLUMN articles.category_label IS 'Канонический ярлык категории';
COMMENT ON COLUMN articles.topic_label IS 'Канонический ярлык темы';
COMMENT ON COLUMN articles.grp IS 'Группа статьи (legacy-поле group)';
COMMENT ON COLUMN articles.hidden IS 'Признак скрытия статьи в каталогах';
COMMENT ON COLUMN articles.image_url IS 'Канонический URL обложки статьи';
COMMENT ON COLUMN articles.image_alt IS 'Канониальный alt-текст обложки';
COMMENT ON COLUMN articles.published_at IS 'Дата публикации (NULL у review-статьи)';
COMMENT ON COLUMN articles.modified_at IS 'Дата последнего изменения (NULL допускается)';
COMMENT ON COLUMN articles.created_at IS 'Время создания записи';

-- ----------------------------------------------------------------------------
-- Переводы статей (по одному на язык; канонический ru/en без CJK)
-- ----------------------------------------------------------------------------
CREATE TABLE article_translations (
  id              SERIAL PRIMARY KEY,                          -- Идентификатор перевода
  article_id      INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  lang            VARCHAR(5) NOT NULL,                         -- Код языка (16 поддерживаемых)
  title           VARCHAR(150) NOT NULL,                       -- Заголовок статьи
  seo_title       VARCHAR(150),                                -- SEO-заголовок
  seo_description VARCHAR(300),                                -- SEO-описание
  excerpt         VARCHAR(300),                                -- Краткое описание (анонс)
  image_url       VARCHAR(500),                                -- Переопределение URL обложки (NULL — брать канонический)
  image_alt       VARCHAR(150),                                -- Переопределение alt обложки
  category        VARCHAR(50),                                 -- Переопределение слага категории (review: longevity)
  category_label  VARCHAR(60),                                 -- Локализованный ярлык категории
  topic_label     VARCHAR(100),                                -- Локализованный ярлык темы
  UNIQUE (article_id, lang),                                   -- Один перевод на язык
  CONSTRAINT article_translations_lang_check CHECK (lang IN ('bn','cs','de','en','es','fa','fr','it','ja','ko','pl','pt','ru','uk','zh-hk','zh')), -- Поддерживаемые языки
  CONSTRAINT article_translations_no_cjk CHECK (               -- Канонические ru/en тексты не содержат CJK
    lang NOT IN ('ru','en') OR (
      NOT no_cjk(title) AND NOT no_cjk(seo_title) AND NOT no_cjk(seo_description)
      AND NOT no_cjk(excerpt) AND NOT no_cjk(image_alt)
      AND NOT no_cjk(category_label) AND NOT no_cjk(topic_label)
    )
  )
);
COMMENT ON TABLE  article_translations IS 'Переводы статей по языкам; канонические тексты ru/en не должны содержать CJK';
COMMENT ON COLUMN article_translations.id IS 'Идентификатор перевода';
COMMENT ON COLUMN article_translations.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_translations.lang IS 'Код языка перевода (16 поддерживаемых языков)';
COMMENT ON COLUMN article_translations.title IS 'Заголовок статьи на языке перевода';
COMMENT ON COLUMN article_translations.seo_title IS 'SEO-заголовок на языке перевода';
COMMENT ON COLUMN article_translations.seo_description IS 'SEO-описание на языке перевода';
COMMENT ON COLUMN article_translations.excerpt IS 'Краткое описание (анонс) на языке перевода';
COMMENT ON COLUMN article_translations.image_url IS 'Переопределение URL обложки (NULL — использовать канонический)';
COMMENT ON COLUMN article_translations.image_alt IS 'Переопределение alt-текста обложки';
COMMENT ON COLUMN article_translations.category IS 'Переопределение слага категории (у review — longevity в 18 записях)';
COMMENT ON COLUMN article_translations.category_label IS 'Локализованный ярлык категории';
COMMENT ON COLUMN article_translations.topic_label IS 'Локализованный ярлык темы';

-- ----------------------------------------------------------------------------
-- Разделы статей (lang: канонический язык базы или язык перевода)
-- ----------------------------------------------------------------------------
CREATE TABLE article_sections (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор раздела
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  lang       VARCHAR(5) NOT NULL,                         -- Язык раздела (канонический или перевод)
  position   INTEGER NOT NULL,                            -- Порядковый номер раздела
  heading    VARCHAR(200),                                -- Заголовок раздела (может отсутствовать)
  note       VARCHAR(1000),                               -- Примечание к разделу (может отсутствовать)
  CONSTRAINT article_sections_no_cjk CHECK (              -- Разделы ru/en не содержат CJK
    lang NOT IN ('ru','en') OR (NOT no_cjk(heading) AND NOT no_cjk(note))
  )
);
COMMENT ON TABLE  article_sections IS 'Разделы статей; язык канонический (база) или перевод';
COMMENT ON COLUMN article_sections.id IS 'Идентификатор раздела';
COMMENT ON COLUMN article_sections.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_sections.lang IS 'Язык раздела: канонический язык базы или язык перевода';
COMMENT ON COLUMN article_sections.position IS 'Порядковый номер раздела в статье';
COMMENT ON COLUMN article_sections.heading IS 'Заголовок раздела (может отсутствовать)';
COMMENT ON COLUMN article_sections.note IS 'Примечание к разделу (может отсутствовать)';

-- ----------------------------------------------------------------------------
-- Абзацы разделов
-- ----------------------------------------------------------------------------
CREATE TABLE article_paragraphs (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор абзаца
  section_id INTEGER NOT NULL REFERENCES article_sections(id) ON DELETE CASCADE, -- Ссылка на раздел
  position   INTEGER NOT NULL,                            -- Порядковый номер абзаца
  text       VARCHAR(2000) NOT NULL                       -- Текст абзаца
);
COMMENT ON TABLE  article_paragraphs IS 'Абзацы разделов статей';
COMMENT ON COLUMN article_paragraphs.id IS 'Идентификатор абзаца';
COMMENT ON COLUMN article_paragraphs.section_id IS 'Ссылка на раздел статьи';
COMMENT ON COLUMN article_paragraphs.position IS 'Порядковый номер абзаца в разделе';
COMMENT ON COLUMN article_paragraphs.text IS 'Текст абзаца';

-- ----------------------------------------------------------------------------
-- Элементы списков разделов
-- ----------------------------------------------------------------------------
CREATE TABLE article_section_items (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор элемента списка
  section_id INTEGER NOT NULL REFERENCES article_sections(id) ON DELETE CASCADE, -- Ссылка на раздел
  position   INTEGER NOT NULL,                            -- Порядковый номер элемента
  text       VARCHAR(2000) NOT NULL                       -- Текст элемента списка
);
COMMENT ON TABLE  article_section_items IS 'Элементы списков разделов статей';
COMMENT ON COLUMN article_section_items.id IS 'Идентификатор элемента списка';
COMMENT ON COLUMN article_section_items.section_id IS 'Ссылка на раздел статьи';
COMMENT ON COLUMN article_section_items.position IS 'Порядковый номер элемента в списке';
COMMENT ON COLUMN article_section_items.text IS 'Текст элемента списка';

-- ----------------------------------------------------------------------------
-- Вопросы и ответы FAQ (lang: канонический язык базы или язык перевода)
-- ----------------------------------------------------------------------------
CREATE TABLE article_faqs (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор записи FAQ
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  lang       VARCHAR(5) NOT NULL,                         -- Язык записи FAQ
  position   INTEGER NOT NULL,                            -- Порядковый номер записи
  question   VARCHAR(200) NOT NULL,                       -- Вопрос
  answer     VARCHAR(1000) NOT NULL,                      -- Ответ
  CONSTRAINT article_faqs_no_cjk CHECK (                  -- FAQ ru/en не содержат CJK
    lang NOT IN ('ru','en') OR (NOT no_cjk(question) AND NOT no_cjk(answer))
  )
);
COMMENT ON TABLE  article_faqs IS 'Вопросы и ответы FAQ статей; язык канонический или перевод';
COMMENT ON COLUMN article_faqs.id IS 'Идентификатор записи FAQ';
COMMENT ON COLUMN article_faqs.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_faqs.lang IS 'Язык записи FAQ: канонический язык базы или язык перевода';
COMMENT ON COLUMN article_faqs.position IS 'Порядковый номер записи FAQ';
COMMENT ON COLUMN article_faqs.question IS 'Вопрос FAQ';
COMMENT ON COLUMN article_faqs.answer IS 'Ответ на вопрос FAQ';

-- ----------------------------------------------------------------------------
-- Внутренние изображения тела статьи (article-level)
-- ----------------------------------------------------------------------------
CREATE TABLE article_images (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор изображения
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  position   INTEGER NOT NULL,                            -- Порядковый номер изображения
  url        VARCHAR(500) NOT NULL,                       -- URL изображения
  alt        VARCHAR(150)                                 -- Alt-текст изображения
);
COMMENT ON TABLE  article_images IS 'Внутренние изображения тела статьи (вставляются после 2-го и 4-го разделов)';
COMMENT ON COLUMN article_images.id IS 'Идентификатор изображения';
COMMENT ON COLUMN article_images.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_images.position IS 'Порядковый номер изображения';
COMMENT ON COLUMN article_images.url IS 'URL изображения';
COMMENT ON COLUMN article_images.alt IS 'Alt-текст изображения';

-- ----------------------------------------------------------------------------
-- Источники статей (url обязателен; title — единое название)
-- ----------------------------------------------------------------------------
CREATE TABLE article_sources (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор источника
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  position   INTEGER NOT NULL,                            -- Порядковый номер источника
  url        VARCHAR(500) NOT NULL,                       -- URL источника (все источники — валидные http(s) URL)
  title      VARCHAR(150)                                 -- Название источника (name/ title объединены)
);
COMMENT ON TABLE  article_sources IS 'Источники статей: все строковые источники — валидные URL';
COMMENT ON COLUMN article_sources.id IS 'Идентификатор источника';
COMMENT ON COLUMN article_sources.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_sources.position IS 'Порядковый номер источника';
COMMENT ON COLUMN article_sources.url IS 'URL источника (обязателен)';
COMMENT ON COLUMN article_sources.title IS 'Название источника (поля name и title объединены)';

-- ----------------------------------------------------------------------------
-- Внутренние ссылки статей (только данные, не рендерятся)
-- ----------------------------------------------------------------------------
CREATE TABLE article_links (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор ссылки
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  position   INTEGER NOT NULL,                            -- Порядковый номер ссылки
  href       VARCHAR(255) NOT NULL,                       -- Адрес внутренней ссылки
  anchor     VARCHAR(100),                                -- Текст-якорь (anchor или title)
  title      VARCHAR(100)                                 -- Название ссылки (может отсутствовать)
);
COMMENT ON TABLE  article_links IS 'Внутренние ссылки статей (хранятся как данные, не рендерятся)';
COMMENT ON COLUMN article_links.id IS 'Идентификатор ссылки';
COMMENT ON COLUMN article_links.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_links.position IS 'Порядковый номер ссылки';
COMMENT ON COLUMN article_links.href IS 'Адрес внутренней ссылки';
COMMENT ON COLUMN article_links.anchor IS 'Текст-якорь ссылки (anchor или title)';
COMMENT ON COLUMN article_links.title IS 'Название ссылки (может отсутствовать)';

-- ----------------------------------------------------------------------------
-- Теги статей
-- ----------------------------------------------------------------------------
CREATE TABLE article_tags (
  id         SERIAL PRIMARY KEY,                          -- Идентификатор тега
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  position   INTEGER NOT NULL,                            -- Порядковый номер тега
  tag        VARCHAR(50) NOT NULL                         -- Текст тега
);
COMMENT ON TABLE  article_tags IS 'Теги статей';
COMMENT ON COLUMN article_tags.id IS 'Идентификатор тега';
COMMENT ON COLUMN article_tags.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_tags.position IS 'Порядковый номер тега';
COMMENT ON COLUMN article_tags.tag IS 'Текст тега';

-- ----------------------------------------------------------------------------
-- Публикации статей на сайтах (site_id + slug уникальны)
-- ----------------------------------------------------------------------------
CREATE TABLE article_publications (
  site_id    INTEGER NOT NULL REFERENCES sites(id)    ON DELETE CASCADE, -- Ссылка на сайт
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE, -- Ссылка на статью
  slug       VARCHAR(100) NOT NULL,                       -- Слаг статьи на этом сайте
  PRIMARY KEY (site_id, slug)                             -- Уникальность слага в пределах сайта
);
COMMENT ON TABLE  article_publications IS 'Публикации статей на сайтах: слаг уникален в пределах сайта';
COMMENT ON COLUMN article_publications.site_id IS 'Ссылка на сайт';
COMMENT ON COLUMN article_publications.article_id IS 'Ссылка на статью';
COMMENT ON COLUMN article_publications.slug IS 'Слаг статьи на этом сайте';

-- ----------------------------------------------------------------------------
-- Индексы для типовых выборок
-- ----------------------------------------------------------------------------
CREATE INDEX idx_article_translations_article ON article_translations(article_id);
CREATE INDEX idx_article_sections_article     ON article_sections(article_id, lang, position);
CREATE INDEX idx_article_paragraphs_section   ON article_paragraphs(section_id, position);
CREATE INDEX idx_article_items_section        ON article_section_items(section_id, position);
CREATE INDEX idx_article_faqs_article         ON article_faqs(article_id, lang, position);
CREATE INDEX idx_article_images_article       ON article_images(article_id, position);
CREATE INDEX idx_article_sources_article      ON article_sources(article_id, position);
CREATE INDEX idx_article_links_article        ON article_links(article_id, position);
CREATE INDEX idx_article_tags_article         ON article_tags(article_id, position);
CREATE INDEX idx_publications_article         ON article_publications(article_id);
CREATE INDEX idx_articles_topic               ON articles(topic_id);
CREATE INDEX idx_site_topics_topic            ON site_topics(topic_id);

-- ----------------------------------------------------------------------------
-- Хрома сайта (site.json) и per-lang overlays (i18n БЕЗ articles)
-- ----------------------------------------------------------------------------
CREATE TABLE site_chrome (
  site_id INTEGER PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE, -- Ссылка на сайт
  data    JSONB NOT NULL                                              -- Каноническая хрома site.json
);
COMMENT ON TABLE  site_chrome IS 'Хрома сайта (site.json): дизайн, тексты, группы, навигация, sape, advertising и прочее';
COMMENT ON COLUMN site_chrome.site_id IS 'Ссылка на сайт';
COMMENT ON COLUMN site_chrome.data IS 'Каноническая хрома site.json (JSONB)';

CREATE TABLE site_i18n (
  site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,    -- Ссылка на сайт
  lang    VARCHAR(5) NOT NULL,                                        -- Код языка
  data    JSONB NOT NULL,                                             -- overlay: site/categories/groups/navSections/lang/common/ui (без articles)
  PRIMARY KEY (site_id, lang)                                         -- Один словарь на язык
);
COMMENT ON TABLE  site_i18n IS 'Языковые overlays хромы: site-переопределения, categories/groups/navSections по индексу, common/ui; articles хранятся в article_translations';
COMMENT ON COLUMN site_i18n.site_id IS 'Ссылка на сайт';
COMMENT ON COLUMN site_i18n.lang IS 'Код языка словаря';
COMMENT ON COLUMN site_i18n.data IS 'overlay-словарь без ключа articles (JSONB)';