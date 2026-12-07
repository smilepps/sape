# REDMY — правила развития сети сайтов (инструкция для нейросети/контент-менеджера)

Читайте этот файл целиком перед добавлением статей или сайтов. У сайтов разные тематика,
визуальная идентичность, макет, тексты и картинки: не делайте сайты клонами и не создавайте
фиктивных отзывов, источников, проверок, авторов или экспертного опыта. Контент — только на
русском. Короткие ответы на типовые задачи: раздел «Рецепты» в конце.

## Архитектура и запуск

Стек: **Nuxt 3 (SSR) + PostgreSQL**, запуск через Docker Compose из `C:\ml\sape`:

```powershell
docker compose up -d    # контейнеры: sape-nuxt-1 (3000), sape-caddy-1 (80/443), sape-postgres
```

- `sape-caddy-1` — реверс-прокси: per-domain vhost'ы из `Caddyfile` проксируют на nuxt
  с заголовком `Host` (header_up Host), поэтому сервер видит реальный домен.
- `sape-postgres` — внутри сети `sape-postgres:5432`, на хосте `127.0.0.1:5433`;
  БД `sape`, пользователь `sape`.
- Репозиторий смонтирован в контейнер как volumes (dev-режим с HMR); правки кода
  подхватываются без пересборки.

Сайтов в репозитории может быть несколько на разных портах/доменах — всё определяется
Host-заголовком запроса, см. раздел «Runtime из базы данных».

## Runtime полностью из базы данных

Конфигурация сайта и весь контент живут в PostgreSQL; файловых манифестов контента нет.

- `site_registry(id, domain, host, topic)` — реестр хостов. Сервер определяет сайт по
  Host-заголовку: `plugins/site.server.ts` → `server/utils/site-db.ts`
  (`loadSiteForHostDb`, кэш карточки сайта 60 секунд). Домены нормализуются
  (Unicode/Punycode); `<topic>.localhost` матчится по topic-кандидату.
- `sites(id, host)` — сайты. `site_chrome(site_id, data jsonb)` — **источник истины** для
  конфигурации сайта: бренд, темы, дизайн-токены, реклама, категории, страницы.
  Fallback — `components/topic/<topic>/site.json`.
- Контент: `articles` + `article_publications(site_id, article_id, slug)` +
  `article_translations(article_id, title, …)` (без поля lang — только русский) +
  `article_sections` / `article_paragraphs` / `article_section_items` + `article_faqs` +
  `article_tags` + `article_images` / `article_links` / `article_sources`.
  Служебное: `article_stats`, `site_pages(site_id, page_key, data jsonb)`, `site_faq`,
  `site_keywords`, `authors`, `topics`.
- Таблиц `site_i18n` и поля `default_lang` больше нет — «зоны/языки» удалены, все сайты
  только на русском (migration1.sql).
- Запросы к БД идут через LEFT JOIN и `json_agg` — минимум запросов на страницу.
- Миграции: `db/migration1.sql` (ru-контент, удаление i18n, индексы), `db/migration2.sql`.
  Ключевые уникальные индексы: `uq_article_publications_site_slug`,
  `uq_article_stats_site_slug`, `uq_article_translations_article`, `uq_site_pages_site_key`.

Локальная проверка без DNS — с заголовком `Host`:

```powershell
Invoke-WebRequest -Uri http://localhost:3000/ -Headers @{ Host = 'bio.localhost' }
```

## Структура кода

- `app.vue` резолвит дизайн сайта через `import.meta.glob`: `components/topic/<topic>/Layout.vue`
  (topic берётся из `$siteTopic || $site?.topic`). Правило: **один каталог = один сайт-дизайн**.
  Каждый topic-каталог содержит `Layout.vue`, `<Topic>Header.vue`, `<Topic>Footer.vue`,
  `styles.css`, опционально `<Topic>Home.vue` и `site.json`. Идентичные по коду, но разные
  по scope сайты (например bio и bio-localhost) — отдельные каталоги.
- `pages/index.vue` резолвит per-topic главную (`<Topic>Home.vue`) через glob; fallback —
  общий шаблон.
- Страницы: `index`, `article/[slug]`, `category/[slug]`, `catalog`, `about`, `author`,
  `contacts`, `privacy`, `faq` — все рендерят данные из `site.pages[page_key]`; если
  страницы нет в `site_pages` — 404. Плюс `p/[key]` — произвольные страницы из `site_pages`
  (например `/p/pravila`, `/p/reklama`, `/p/master`, `/p/otsenka`).
- `components/SitePage.vue` — универсальный рендерер страниц (title/kicker/intro/bio/
  sections/contacts/updated).
- Футеры всех сайтов строят ссылки из `site.pages` + дополнительные страницы (showInFooter).
- `composables/useUi.ts` — плоский русский UI-объект (~30 ключей), lang всегда `ru`.
- i18n (`@nuxtjs/i18n`) удалён из проекта; LangSwitcher, useLang, useI18n, lib/, data/,
  styles/ — тоже удалены.

## Хосты (рабочие)

| Домен | topic |
|---|---|
| avto-blog.ru | avto |
| bio.com | bio |
| bio.localhost | bio-localhost |
| building-supplies.com | stroy |
| cloud-hosting.com | hosting |
| dwsads.localhost | diy |
| home-repair.com | remont |
| nedvizhimost-gid.ru | real-estate |
| travel-guide.com | travel |
| web-smile.ru | tech |
| xn----htbkafun0adjt5i.xn--p1ai («Тихий дом») | interior |

В таблице `sites` есть строки-остатки (13/14 и т.п., например stroyio.ru) — не использовать
как рабочие сайты. Новый сайт: запись в `site_registry` + `sites` + `site_chrome`, контент
в `article_publications`.

## Дизайн и картинки

- У каждого сайта **уникальная главная**: 9 разных Home (журнал, каталог, тёмный
  терминал-дашборд, крафт-журнал, туториал-таймлайн, элегантные листинги, имиджевый
  журнал, security-блог, минималистичное портфолио), разные шрифты, стили, состав блоков
  и позиции рекламных блоков `SapeBlock` (позиции вида `<topic>-home-*`, уникальны для
  каждого сайта).
- Дизайн `bio` не трогать — он владельцу нравится.
- Все сайты мобильно-адаптивны (проверка от 390px); глобальный box-sizing reset —
  `assets/css/main.css`.
- Изображения/фон — сгенерированные, разные по количеству и стилю у каждого сайта.
  Допустимые форматы: `.svg .png .jpg .webp`. SVG самодостаточные, с `<title>`, без
  внешних URL и скриптов. Альт — честное описание картинки.

### Генерация изображений: локальный FLUX.3 Image Klein

Генерация выполняется локально через `sd-cli.exe` (stable-diffusion.cpp) на CMP 90HX +
GTX 1070; модели в `E:\lm\flux3-cli\models\` (диффузия Q8_0 либо fallback UD-Q4_K_XL,
энкодер Qwen3-VL-4B Q8_0, VAE `ae.safetensors`). Обёртка:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\ml\sape\scripts\gen-image.ps1" `
  -Prompt "Editorial illustration for an article: ..." `
  -Output "C:\ml\sape\public\<name>.webp" -NoSvgFallback -CompressionQuality 100
```

Параметры: `-Steps 16`, `-Seed`, `-Width/-Height`, `-Fast` (только CMP). Скрипт сам
выставляет `GGML_CUDA_CUBLAS_COMPUTE_TYPE=f32`, делит слои между cuda0/cuda1, включает
`--offload-to-cpu` и проверяет, что результат не пустой. Тайминг 512×512/16 шагов:
~26 с всего (~18 с с `-Fast`); первый запуск после перезагрузки читает модели ~3 минуты.
FLUX иногда добавляет псевдотекст: для чистых иллюстраций используйте формулировки
`minimalist flat vector illustration, clean geometric shapes, solid background` без
упоминания текста.

Совместная работа со Strata: по умолчанию она занимает обе видеокарты; для генерации
её перезапускают пресетом `UD-IQ4_XS-v31 128K coexist` (`--gpu 1 --set vram-elastic=true`,
только CMP). Генерация с `-Coexist` запрашивает у Strata 6144 МиБ VRAM через
`POST /v1/vram` и возвращает обратно в `finally`. Проверка режима:
`(Invoke-RestMethod http://127.0.0.1:8080/v1/status).vram.elastic` → `True`.
Вручную вернуть кэш Strata: `POST http://127.0.0.1:8080/v1/vram {"reserve_mib":null}`.

Готовый файл — после ручного просмотра привязать к статье (таблица `article_images`,
информативный alt).

## Наборы страниц по сайтам

Страницы хранятся в `site_pages` (`page_key` + data jsonb); наборы различаются по сайтам:

1. avto — about / author / contacts / privacy
2. bio.com — about / faq / contacts / privacy
3. bio.localhost — about / author / contacts / privacy
4. stroy — базовые + pravila
5. hosting — базовые + reklama
6. diy — базовые + master
7. remont — about / faq / contacts / privacy
9. real-estate — базовые + otsenka
14. travel — полный набор
16. tech и 17. interior — 4 базовые + faq

Новую страницу сайта добавляйте строкой в `site_pages` и ссылкой с showInFooter;
уникальный `page_key` в рамках сайта (`uq_site_pages_site_key`).

## Новые статьи

Публикация статьи — только через БД:

1. Заполнить `articles` + `article_translations` (title, seoTitle, seoDescription,
   excerpt, imageAlt, даты), `article_sections` → `article_paragraphs` /
   `article_section_items`, `article_faqs`, `article_tags`, `article_images`,
   `article_links`, `article_sources`, `article_stats`.
2. Опубликовать строкой в `article_publications(site_id, article_id, slug)`. Slug
   уникален в рамках сайта (`uq_article_publications_site_slug`) — повторный slug
   невозможен на уровне БД.

Требования к тексту статьи:

- ≥7 содержательных разделов, ориентир 700–1000 слов, конкретная аудитория и вопрос;
- уникальные `title`, `seoTitle`, `seoDescription`, `excerpt`, `imageAlt` (SEO-поля —
  в `article_translations`), честное `readingTime`;
- `datePublished` — реальная дата публикации, `dateModified` — только после реального
  обновления; не придумывайте даты задним числом;
- FAQ-блок из 3–6 реальных вопросов читателя;
- `list`/`table`/`note` — где они помогают читателю, а не для объёма;
- коммерческие ссылки — максимум одна на 3–5 информационных статей, rel
  `sponsored nofollow`, анкоры разнообразить;
- внутренние ссылки только на близкие темы с описательными анкорам;
- не выдуманных авторов, отзывов и экспертизы; без партнёрских программ.

## Монетизация

Биржа ссылок SAPE (`SapeBlock`, `/api/ads`) + контекстная реклама. Позиции рекламных
блоков уникальны для каждого сайта (`<topic>-home-*` в chrome). Правила работы с
рекламодателями оформляйте страницами типа `reklama` / `pravila` в `site_pages`,
не скрытой рекламой; маркируйте коммерческое.

## SEO

- SEO помогает поисковику понять страницы; он не обещает индексацию, позиции или доход.
  Не плодите похожие страницы ради объёма и не пишите текст «под ссылочный рейтинг».
- Уникальные `seoTitle`/`seoDescription` у сайта (chrome) и каждой статьи.
- Обновляйте устаревающие статьи (`article_stats`, `site_keywords`) и ставьте реальную
  `dateModified`.
- Не вставляйте купленные ссылки «на глаз».

## Проверки после изменений

1. `docker compose ps` — контейнеры healthy; `docker compose logs nuxt` без ошибок.
2. Откройте каждый рабочий сайт с правильным `Host`: главная, статьи, страницы из
   набора сайта, `/p/<key>`, 404 для отсутствующих страниц; картинки отдают верный MIME.
3. Проверьте выдачу: canonical/meta-robots соответствуют домену; на preview-доменах —
   `noindex`.
4. Мобильный макет (390px) и иллюстрации — визуально.

## Рецепты (частые задачи)

- **Добавить статью в существующий сайт**: запись в `articles` + `article_translations` +
  секции + FAQ → `article_publications` с уникальным в рамках сайта slug; иллюстрация в
  `article_images`; проверки из раздела «Проверки».
- **Добавить страницу сайту**: строка в `site_pages` (`page_key`, data) + ссылка в футере
  (showInFooter); страница автоматически станет доступна по `/p/<key>` или известному
  маршруту.
- **Добавить новый сайт**: каталог `components/topic/<topic>/` (Layout, Header, Footer,
  styles.css, свой Home, site.json) по правилу «один каталог = один дизайн» → строки в
  `site_registry` + `sites` + `site_chrome` → страницы в `site_pages` → 1–2 статьи.
- **Обновить старую статью**: правки в таблицы контента, реальная `dateModified`.
- **Не менять дизайн bio** и не клонировать чужие главные.

## Неизменяемые принципы

1. Не переписывайте содержимое других сайтов, когда редактируете один.
2. Не удаляйте существующие статьи или иллюстрации без запроса владельца.
3. Не добавляйте придуманные домены, учётные данные и секреты; `.env` не коммитится.
4. Всегда проверяйте контейнеры и HTTP-маршруты после изменения логики.
5. В итоге называйте только реально выполненные действия; не заявляйте о настроенных
   DNS, HTTPS, рекламе или Sape, если они не настроены.