# REDMY — правила развития сети сайтов (инструкция для нейросети)

Читайте этот файл целиком перед добавлением статей или сайтов. У сайтов разные тематика,
визуальная идентичность, макет, тексты и картинки: не делайте сайты клонами и не создавайте
фиктивных отзывов, источников, проверок, авторов или экспертного опыта. Короткие ответы на
типовые задачи: раздел «Рецепты» в конце.

## Запуск и адреса

```powershell
node app.js    # сайты, http://127.0.0.1:3000 (или 80 через docker compose)
```

- «Тихий дом»: `http://тихийуют-дом.рф/` (боевой Punnycode host: `xn----htbkafun0adjt5i.xn--p1ai`)
- «Понятный сигнал»: `http://web-smile.ru/`, локально — `technology.localhost`
- Состояние сервиса: `/healthz`; Sape: `/_sape/status`

Для локальной проверки без DNS передавайте заголовок `Host`:

```powershell
Invoke-WebRequest -Uri http://localhost:3000/ -Headers @{ Host = 'technology.localhost' }
```

## Структура сайта

```text
sites/<slug>/
  site.json          манифест: домен, идентичность, реклама, статьи манифеста
  favicon.svg
  assets/            logo.svg, hero.svg, иллюстрации статей (.svg/.png/.jpg/.webp)
  articles/          автономные статьи по одной на файл (объединяются при запуске)
```

Регистрация сайта — в корневом `config.json` (массив `sites`): `{"host":"домен","directory":"sites/<slug>"}`.
Для кириллических доменов host'ы можно писать и в Unicode, и в Punycode — сервер
нормализует через URL-парсер. Манифест сайта — валидный UTF-8 JSON; поля, которыми
рендерер собирает главную и статьи:

```json
{
  "domain": "example.test",
  "canonicalUrl": "https://example.test",
  "seo": {"previewRobots":"noindex,nofollow","productionRobots":"index,follow,max-image-preview:large","structuredData":true},
  "contentSettings": {"minimumSections":7,"minimumWords":550,"requireHumanReview":true,"refreshAfterDays":120},
  "advertising": {"enabled":false,"publisherApproved":false,"cmpConfigured":false,"privacyReviewed":false,
    "adsense":{"enabled":false,"publisherId":""},"rsya":{"enabled":false,"siteId":""},
    "googleAdManager":{"enabled":false,"networkCode":""},"vk":{"enabled":false,"pixelId":""},
    "adsTxtEntries":[],
    "slots":{"article-top":{"enabled":false,"provider":"","id":"","providerCode":"","label":"Рекламное место перед статьёй","size":"responsive"}}},
  "slug": "example",
  "theme": "technology",
  "title": "Своё название", "brand": "НАЗВАНИЕ ЖУРНАЛА",
  "tagline": "Короткое обещание читателю", "description": "Уникальное точное описание",
  "seoTitle": "Название — понятное описание", "seoDescription": "Точное описание для сниппетов",
  "author": "Редакция проекта",
  "logo": "/assets/logo.svg", "heroImage": "/assets/hero.svg", "heroImageAlt": "…",
  "heroKicker": "…", "heroTitle": "…", "heroText": "…", "heroButton": "Читать материалы",
  "stats": [{"value":"01","label":"осмысленная подпись"}],
  "topics": ["Подтема один","Подтема два"],
  "featureTitle": "Редакционный принцип", "featureText": "…",
  "noteTitle": "Правило редакции", "noteText": "…",
  "articles": [
    {
      "slug": "article-slug", "category": "РУБРИКА", "title": "Заголовок без кликбейта",
      "seoTitle": "Уникальный title страницы", "seoDescription": "Точный анонс",
      "excerpt": "Оригинальный анонс с пользой", "readingTime": "7 минут",
      "datePublished": "2026-11-01", "dateModified": "2026-11-20",
      "image": "/assets/article.svg", "imageAlt": "Правдивое описание",
      "faq": [{"question":"Вопрос читателя","answer":"Ответ 1–4 предложения"}],
      "commercialLink": {"url":"https://партнер/","text":"анкор"},
      "sections": [
        {"heading":"Раздел","paragraphs":["Абзац.","Ещё абзац"],"list":["Шаг","Шаг"],
         "table":{"columns":["Колонка","Колонка"],"rows":[["Значение","Значение"]]},"note":"Ограничение"}
      ]
    }
  ]
}
```

Правила манифеста: `canonicalUrl` — HTTPS-origin боевого домена; `domain` и host из
`config.json` совпадают с hostname canonical. Временный домен → `productionRobots:
"noindex,nofollow"`, Canonical остаётся пустым, sitemap для сайта закрыт.

## Служебные страницы и data-файлы

Сайт обязателен иметь живые страницы (E-E-A-T для поисковика и бирж): `/about`, `/author`,
`/contacts` (форма → `data/submissions/`), `/privacy`, `/faq`, `/search`, `/topic/<slug>`, 404.
Их тексты — редакционные заготовки app.js, переопределяются файлами `data/`:

| Файл | Формат | Кто правит |
|---|---|---|
| `data/pages.json` | `sites.<slug>.{about,author,contacts,privacy}` | панель «Страницы и FAQ» или вручную |
| `data/faq.json` | `sites.<slug>: [{question,answer}]` | панель или вручную |
| `data/keywords/<slug>.json` | `{keywords:[{query,intent,angle,cluster,words,question}]}` | пул микро-НЧ, панель отдаёт брифы |
| `data/used-keywords.json` | `{used:{<slug>:[query…]}}` | пишет редактор после публикации НЧ-статьи |
| `data/commercial-links.json` | `{links:[{site,url,text,status}]}` | пул коммерческих ссылок |
| `data/seo-plan.json` | `{tasks:[{id,site,title,status,why}]}` | чек-лист белых работ (панель показывает) |

Все файлы — валидный UTF-8 JSON; запись атомарная (temp+rename), панель проверяет
размер и расположение пути.

## Дизайн и картинки

- Новый сайт = самостоятельный стиль. Поддерживаются темы `home` (светлый интерьерный)
  и `technology` (тёмный цифровой). Для другой тематики правьте стили и шаблоны app.js:
  переименованный JSON не считается новым дизайном.
- Каждому сайту — свои `logo.svg`, `favicon.svg`, `hero.svg` и отдельная иллюстрация
  на каждую статью. Допустимые форматы: `.svg .png .jpg .webp`.
- SVG самодостаточные, с `<title>`, без внешних URL и скриптов. Уникальные SVG-иллюстрации
  создаются по сетке и палитре сайта; фото-стиль — локальный Stable Diffusion
  (см. конец файла), результат проверяется человеком, alt — честный.
- Адаптив (десктоп/планшет/телефон), контраст, семантические заголовки, видимый фокус.

## Новые статьи

Два пути, оба правильные:

1. **Через панель** (предпочтительно): «Публикация» → источник (файл/текст/URL/поиск) →
   метаданные → превью → проверка (блокирует <7 разделов, <550 слов, битую картинку,
   дубли slug) → «Подтверждаю…». Черновики живут в `data/drafts/`, после публикации
   файл статьи появляется в `sites/<slug>/articles/<slug>.json`.
2. **Файлом напрямую**: `sites/<slug>/articles/<уникальный-slug>.json` с полями статьи
   из манифеста выше. Приложение объединяет папку с манифестом при запуске; slug не
   должен повторяться.

Требования к тексту статьи:

- ≥7 содержательных разделов, ориентир 700–1000 слов, конкретная аудитория и вопрос;
- уникальный `title`, `seoTitle`, `seoDescription`, `excerpt`, `imageAlt` (не повторять
  чужие страницы), честное `readingTime`;
- `datePublished` — реальная дата публикации, `dateModified` — только после реального
  обновления; не придумывайте даты задним числом;
- FAQ-блок `faq` из 3–6 реальных вопросов читателя — он рендерится и попадает в FAQPage;
- `list`/`table`/`note` — где они помогают читателю, а не для объёма;
- `commercialLink` — максимум одна, не чаще 1 коммерческой ссылки на 3–5 информационных
  статей; rel выставляется автоматически (`sponsored nofollow`), анкоры разнообразить;
- внутренние ссылки только на близкие темы с описательными анкорам.

## Ежедневная генерация NN (2–5 статей на сайт)

Панель → «Генерация NN»: движок сам собирает бриф по трендам (RSS заголовки с
подтверждённых источников: 3DNews, Habr, РБК Вкус, The Home End, House Beautiful…),
фильтрует по релевантности тематике сайта, затем пишет черновик. Движки (ключи в `.env`,
переключение на лету, все через один ретраепайплайн — сохранение черновика, авто-рецензия
«коротко/нет списков/нет FAQ» → рерайт, фиксация пометок о неполноте):

| Движок | id | Ключ env |
|---|---|---|
| OpenRouter (дефолт, много моделей) | `openrouter` | `OPENROUTER_API_KEY` |
| OpenAI-совместимый (свой base_url) | `openai` | `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` |
| Google Gemini | `gemini` | `GEMINI_API_KEY`, `GEMINI_BASE_URL` |

После генерации обязательны: ручная вычитка фактов, иллюстрация, даты, при необходимости
перенос темы в рубрику. Черновик NN — не публикация: `requireHumanReview` в манифесте
включён, публикация без подтверждения не проходит.

Микро-НЧ статьи: панель → «Брифы микро-НЧ» (`/api/lowfreq`) выдаёт неизрасходованные
запросы из `data/keywords/<slug>.json`; после публикации статьи добавьте её запрос в
`data/used-keywords.json`, чтобы бриф не повторялся.

## SEO и устойчивая монетизация

SEO помогает поисковику понять страницы; он не обещает индексацию, позиции или доход.
Не плодите похожие страницы ради объёма и не пишите текст «под ссылочный рейтинг».

- Уникальные `seoTitle`/`seoDescription` у сайта и каждой статьи; `<h1>` отражает материал.
- JSON-LD (`WebSite`, `Organization`, `Article`, `BreadcrumbList`, `FAQPage`) генерируется
  автоматически и должен соответствовать видимому содержимому. Не придумывайте автора,
  организацию, дату, рейтинг, отзыв, цену.
- `/robots.txt`, `/sitemap.xml`, `/sitemap-images.xml`, `/rss.xml`, `/ads.txt` отдаёт
  сервер; на preview-доменах полный запрет, canonical пуст, sitemap закрыт. Не добавляйте
  `<atom:link>` в HTML — фид уже объявлен HTTP-заголовком Link.
- Ресурсные страницы служебных разделов с полезным содержимым; не индексируйте поиск
  (он уже noindex).
- Обновляйте устаревающие статьи (панель подскажет кандидатов по `refreshAfterDays`)
  и ставьте реальную `dateModified`.
- Не вставляйте купленные ссылки «на глаз» и скрытую рекламу; маркируйте коммерческое.

### Реклама: как подключается

1. Панель → «Настройки сайта»: включите нужную сеть (rsya / adsense / googleAdManager /
   vk / direct / native), заполните siteId/publisherId, включите слоты
   (article-top / article-middle / article-bottom) — код сети вставляется в `providerCode`.
2. Строки ads.txt сети — в `advertising.adsTxtEntries`.
3. Флаги честности: `enabled` (решение редакции), `publisherApproved` (сеть одобрила сайт),
   `cmpConfigured` (согласие работает), `privacyReviewed` (политику прочитал юрист).
   Пока `enabled` и все три флага не включены, блок не показывается.
4. Баннер согласия уже на сайте: cookies рекламы грузятся только после «Принять»,
   отзыв — очисткой localStorage `editorial-ad-consent`. Блок всегда с пометкой «Реклама».

Каталог площадок с условиями и рекомендациями (РСЯ, AdSense, VK, Adlook, Market Place.su,
Gnezdo, Дзен; биржи Sape, «Предложи», Miralinks, GoGetLinks, PRnews) — README.md,
раздел «Рекламные площадки и биржи».

## Панель: API (для автоматизации)

Все запросы с cookie-сессией и (для POST) правильным `Origin`. Форматы:

```text
GET  /api/state                     сайты, движки, черновики/обзоры/тексты, настройки, статистика
POST /api/generate   {provider,site,mode,idea,words,language}   → {ok,content,engine,meta,notes}
POST /api/draft/save {site,title,slug,category,seoTitle,seoDescription,excerpt,image,imageAlt,body,reviewId}
POST /api/draft/review {site,draftId}                           → {ok,issues}
POST /api/draft/update {site,draftId,title,slug,category,seoTitle,seoDescription,excerpt,image,imageAlt,body}
POST /api/publish    {site,draftId,body,metadata,confirm}       → {ok,file}
GET  /api/pages?site=               служебные страницы сайта (pages.json + заготовки)
POST /api/pages/save {site,section,document}                    → {ok}
GET  /api/settings?site=            конфигурация сайта (site.json)
POST /api/settings {site,configuration}                         → {ok}
GET  /api/monitor                   health-обход сайтов
GET  /api/sape?refresh=1            статус аккаунта Sape (read-only)
GET  /api/audit?site=               SEO-аудит + кандидаты на освежение + план
GET  /api/lowfreq?site=&limit=      брифы микро-НЧ + сколько осталось
```

## Изображения: локальный FLUX.3 Image Klein (CMP 90HX 10 ГБ + GTX 1070 8 ГБ + RAM)

Генерация изображений выполняется локально через `sd-cli.exe` (stable-diffusion.cpp, C/C++, ggml).
Модели уже скачаны в `F:\lm\flux3-cli\models\`:
- Диффузия: `diffusion_models/flux-3-image-klein-UD-Q4_K_XL.gguf` (3.66 ГБ; лучший баланс скорость/качество)
- Текстовый энкодер: `text_encoders/Qwen3-VL-4B-Instruct-Q8_0.gguf`
- VAE: `vae/ae.safetensors`

Рабочая обёртка (PowerShell, проверена):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\ml\sape\scripts\gen-image.ps1" `
  -Prompt "Editorial illustration for a technology article: ..." `
  -Output "C:\ml\sape\sites\<slug>\assets\<name>.webp"
```

Параметры: `-Steps 16` (по умолчанию), `-Seed 42` для повторяемости, `-Width/-Height 512`,
`-Fast` — только CMP 90HX для диффузии (быстрее, но GTX 1070 не участвует в диффузии).
Скрипт сам:
- ставит `GGML_CUDA_CUBLAS_COMPUTE_TYPE=f32` — без этого CMP 90HX выдаёт полностью белый кадр;
- делит слои диффузии между `cuda0` (CMP 90HX) и `cuda1` (GTX 1070), текст-энкодер отправляет на 1070;
- включает `--offload-to-cpu` — веса живут в RAM и подгружаются в VRAM по мере надобности;
- проверяет, что файл создан и не выглядит пустым (< 8 КБ).

Тайминги 512×512, 16 шагов, после прогрева кэша: ~20 с сэмплинга, ~26 с всего.
Первый запуск после перезагрузки читает ~8 ГБ моделей с HDD F: — около 3 минут.
Если нужна максимальная скорость: `-Fast` — ~12 с сэмплинга, ~18 с всего.

Для максимального качества можно скачать `flux-3-image-klein-Q8_0.gguf` (5.99 ГБ) и подставить
путь в скрипт: по VRAM помещается, но с HDD грузится дольше; для 512×512 веб-иллюстраций
разница с UD-Q4_K_XL минимальна. BF16 (11.1 ГБ) не стоит — не влезает с комфортом.

FLUX.3 иногда добавляет псевдотекст, если в промпте есть «no text / no watermark». Для чистых
иллюстраций лучше: `minimalist flat vector illustration, clean geometric shapes, simple composition, solid dark background` — без упоминания текста. Negative prompt при `--cfg-scale 1.0` не помогает (проверено).

### Совместная работа со Strata

По умолчанию Strata занимает обе видеокарты (≈16.5 ГБ VRAM) и почти не оставляет места FLUX.
Для совместной работы она запускается в режиме эластичного expert cache только на CMP 90HX:

```powershell
& "C:\Users\memor\AppData\Local\Strata\terminal\current\bin\strata.cmd" launch `
  --preset "UD-IQ4_XS-v31 128K coexist" --restart --no-tui --yes
```

Этот пресет создан из `UD-IQ4_XS-v31 128K (4)` с `--gpu 1 --set vram-elastic=true`
(`--gpu` — индекс nvidia-smi: 1 = CMP 90HX; GTX 1070 остаётся свободной).
В этом режиме Strata умеет отдавать VRAM по запросу `POST /v1/vram` и забирать её назад после генерации.
Первый запуск после смены пресета читает модель с HDD и может занять несколько минут.
Перед запуском закройте игры и другие программы, занимающие CMP: им тоже нужна VRAM.

Вернуться к прежнему режиму (оба GPU, без совместной генерации):

```powershell
& "C:\Users\memor\AppData\Local\Strata\terminal\current\bin\strata.cmd" launch `
  --preset "UD-IQ4_XS-v31 128K (4)" --restart --no-tui --yes
```

Генерация при запущенной Strata:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\ml\sape\scripts\gen-image.ps1" `
  -Prompt "..." -Output "C:\ml\sape\sites\<slug>\assets\<name>.webp" -Coexist
```

`-Coexist`:
- проверяет `GET /v1/status`; если Strata не запущена — просто работает в быстром режиме;
- просит у Strata 6144 МиБ через `POST /v1/vram` (запрос ждёт завершения текущего ответа, до 360 с);
- запускает диффузию и VAE на CMP (`cuda0`), текст-энкодер на GTX 1070 (`cuda1`),
  с `--max-vram cuda0=5,cuda1=7`;
- в `finally` возвращает `reserve_mib: null` — Strata сама восстанавливает размер кэша.

Если Strata запущена старым способом (оба GPU, layer split), её `vram.elastic=false`; скрипт
остановится с подсказкой перезапустить пресет `... coexist`. Проверить режим можно так:

```powershell
(Invoke-RestMethod http://127.0.0.1:8080/v1/status).vram.elastic   # должно быть True
```

Пока идёт картинка, ответы Strata могут быть медленнее (кэш экспертов уменьшен), но движок
не выгружается и диалог не теряется; после генерации кэш снова растёт.
Размер запроса можно изменить: `-StrataReserveMiB 6144` (по умолчанию). Если Strata не может
освободить столько VRAM, закройте другие программы на CMP.

Вручную вернуть кэш, если скрипт был убит:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8080/v1/vram `
  -ContentType application/json -Body '{"reserve_mib":null}'
```

Генератор кладёт готовый `.webp` в `sites/<slug>/assets/`. Только после ручного просмотра
добавьте картинку к статье с информативным `imageAlt`. Docker-контейнер `image-generator` удалён.

## Проверки после изменений

1. `node --check` для `app.js`, `lib/common.js`, `lib/seo.js`;
   каждый JSON проекта парсится (`node scripts/validate-content.js`).
2. Поднимите `node app.js` и проверьте оба сайта с правильным `Host`: главная, `/about`,
   `/author`, `/contacts`, `/privacy`, `/faq`, `/search?q=…`, `/topic/<slug>`, каждая статья,
   404, `/healthz`; все картинки отдают верный MIME, favicon на месте.
3. Проверьте выдачу: `robots.txt`, `sitemap.xml`, `sitemap-images.xml`, `rss.xml` (XSD-валиден),
   `ads.txt`; canonical/meta-robots соответствуют домену; JSON-LD парсится; на preview —
   `noindex` и закрытый robots.
4. Панель: вход, `/api/state`, `/api/audit`, `/api/lowfreq`, сохранение настроек;
   публикация тестовой статьи доходит до файла `sites/<slug>/articles/`.
5. Мобильный макет и иллюстрации — визуально.

## Рецепты (частые задачи)

- **Добавить статью в существующий сайт**: панель → «Публикация» (или файл в
  `sites/<slug>/articles/`), ≥7 разделов/≥550 слов, своя SVG-иллюстрация, FAQ-блок,
  при необходимости одна `commercialLink`. Проверки из раздела «Проверки».
- **Добавить микро-НЧ статью**: `/api/lowfreq?site=` → черновик по брифу → после
  публикации запрос в `data/used-keywords.json`.
- **Добавить новый сайт**: создать `sites/<slug>/` (site.json, favicon, assets, 1-2 статьи),
  добавить host в `config.json`, записать тексты в `data/pages.json` и `data/faq.json`,
  создать `data/keywords/<slug>.json`, при необходимости стиль в app.js.
- **Подключить рекламную сеть**: см. «Реклама: как подключается» + строка ads.txt +
  обновить статус задачи `ads-txt` в `data/seo-plan.json`.
- **Обновить старую статью**: правки в файл статьи, реальная `dateModified`.

## Неизменяемые принципы

1. Не переписывайте содержимое других сайтов, когда редактируете один.
2. Не удаляйте существующие посты или иллюстрации без запроса владельца.
3. Не добавляйте придуманные домены, учётные данные и секреты; `.env` не коммитится.
4. Всегда проверяйте сборку и HTTP-маршруты после изменения логики.
5. В итоге называйте только реально выполненные действия; не заявляйте о настроенных
   DNS, HTTPS, рекламе или Sape, если они не настроены.
