<template>
  <div class="error-page" :style="designVars">
    <div class="error-shell">
      <div class="error-badge">{{ statusLabel }}</div>
      <h1 class="error-code">{{ errorCode }}</h1>
      <p class="error-message">{{ errorMessage }}</p>
      <p class="error-hint">{{ errorHint }}</p>
      <div class="error-actions">
        <a class="error-button" :href="homeUrl">{{ ui.home }}</a>
        <a class="error-button error-button--outline" :href="catalogUrl">{{ ui.catalog }}</a>
      </div>
      <p class="error-note">{{ siteNote }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp, useCookie } from '#app'
import { useLang } from '@/composables/useLang'

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const { currentLang } = useLang()
const langCookie = useCookie('lang', { default: () => null })

// ---------- UI labels (ru / en) ----------
const UI = {
  ru: {
    home: 'На главную',
    catalog: 'Каталог статей',
    notFound: 'Страница не найдена',
    serverError: 'Ошибка сервера',
    error: 'Ошибка',
    notFoundHint: 'Запрашиваемая страница не существует или была перемещена.',
    serverErrorHint: 'Возникла внутренняя ошибка сервера. Попробуйте обновить страницу позже.',
    genericHint: 'Не удалось загрузить страницу.',
    note: 'Вернитесь на главную или выберите статью из каталога.',
  },
  en: {
    home: 'Home',
    catalog: 'Catalog',
    notFound: 'Page not found',
    serverError: 'Server error',
    error: 'Error',
    notFoundHint: 'The requested page does not exist or has been moved.',
    serverErrorHint: 'An internal server error occurred. Please try refreshing the page later.',
    genericHint: 'Unable to load the page.',
    note: 'Return to the homepage or browse articles in the catalog.',
  },
}

const lang = computed(() => {
  const c = langCookie.value
  if (c && (c === 'ru' || c === 'en')) return c
  const domain = site.value?.domain || ''
  if (domain === 'bio.localhost' || domain === 'dwsads.localhost') return 'ru'
  const zone = site.value?.zone
  if (zone === 'ru') return 'ru'
  return 'en'
})
const ui = computed(() => UI[lang.value] || UI.en)

// ---------- Error object (Nuxt 3, best-effort) ----------
const rawError = computed(() => {
  const p = nuxtApp._payload || nuxtApp.payload || {}
  return p.error || null
})

const errorCode = computed(() => {
  const e = rawError.value
  if (e && e.statusCode) return String(e.statusCode)
  return '500'
})

const isNotFound = computed(() => errorCode.value === '404')
const statusLabel = computed(() => isNotFound.value ? ui.value.notFound : ui.value.serverError)

const errorMessage = computed(() => {
  const e = rawError.value
  if (e && e.message) return String(e.message)
  return isNotFound.value ? ui.value.notFound : ui.value.serverError
})

const errorHint = computed(() => {
  if (isNotFound.value) return ui.value.notFoundHint
  return ui.value.serverErrorHint
})

// ---------- Site theming (mirrors layouts/default.vue) ----------
const siteUrl = computed(() => {
  const canonical = site.value?.canonicalUrl
  if (canonical) return canonical
  if (typeof window !== 'undefined') return window.location.origin
  return ''
})

const homeUrl = computed(() => siteUrl.value + '/')
const catalogUrl = computed(() => siteUrl.value + '/catalog')

const designVars = computed(() => {
  const tokens = site.value?.designTokens
  if (!tokens || typeof tokens !== 'object') return {}
  const vars = {}
  for (const [key, value] of Object.entries(tokens)) {
    if (typeof value !== 'string' || !value.trim()) continue
    const cssName = '--ds-' + key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    vars[cssName] = value
  }
  return vars
})

const siteNote = computed(() => {
  const brand = site.value?.brand || site.value?.title || 'Сайт'
  return lang.value === 'ru'
    ? `Материалы ${brand} проверяются редакцией перед публикацией.`
    : `${brand} materials are reviewed by the editorial team before publication.`
})
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
}
.error-shell {
  max-width: 560px;
  width: 100%;
  background: var(--ds-paper, #ffffff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: var(--ds-radius-lg, 24px);
  box-shadow: var(--ds-shadow, 0 8px 24px rgba(0,0,0,.07));
  padding: 48px 32px;
}
.error-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: var(--ds-accent-soft, #dbeafe);
  color: var(--ds-accent, #2563eb);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border-radius: 999px;
  margin-bottom: 16px;
}
.error-code {
  font-family: var(--ds-display, inherit);
  font-size: clamp(40px, 10vw, 96px);
  line-height: 1;
  margin: 0 0 12px;
  color: var(--ds-ink, #111827);
  font-weight: 800;
  letter-spacing: -0.02em;
}
.error-message {
  font-size: 20px;
  margin: 0 0 8px;
  color: var(--ds-ink, #111827);
  font-weight: 600;
}
.error-hint {
  font-size: 15px;
  color: var(--ds-muted, #6b7280);
  margin: 0 0 32px;
  line-height: 1.6;
}
.error-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 24px;
}
.error-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 22px;
  border-radius: var(--ds-radius, 12px);
  font-weight: 600;
  font-size: 15px;
  text-decoration: none;
  transition: all 0.2s;
}
.error-button {
  background: var(--ds-accent, #2563eb);
  color: #ffffff;
  border: 1px solid var(--ds-accent, #2563eb);
}
.error-button:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}
.error-button--outline {
  background: transparent;
  color: var(--ds-ink, #111827);
  border: 1px solid var(--ds-line, #e5e7eb);
}
.error-button--outline:hover {
  border-color: var(--ds-accent, #2563eb);
  color: var(--ds-accent, #2563eb);
}
.error-note {
  margin: 0;
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  line-height: 1.6;
}
@media (max-width: 640px) {
  .error-shell {
    padding: 32px 20px;
  }
  .error-code {
    font-size: clamp(32px, 12vw, 64px);
  }
}
</style>
