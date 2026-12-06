<template>
  <header class="site-header">
    <div class="shell header-inner">
      <a class="logo-link" href="/" :aria-label="`${site?.brand || 'BIO'} — ${ui.home}`">
        <span class="logo">{{ site?.brand || 'BIO' }}</span>
      </a>

      <nav class="main-nav" :aria-label="ui.navAria">
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          class="nav-link"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="header-actions">
        <!-- Theme toggle switch — vuejs.org vt-switch style -->
        <button
          ref="themeBtnRef"
          class="theme-toggle switch"
          type="button"
          role="switch"
          :aria-checked="isDark"
          aria-label="Toggle dark mode"
          @click="toggleTheme"
        >
          <span class="switch-check">
            <span class="switch-icon">
              <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 24 24" class="switch-appearance-sun">
                <path d="M12,18c-3.3,0-6-2.7-6-6s2.7-6,6-6s6,2.7,6,6S15.3,18,12,18zM12,8c-2.2,0-4,1.8-4,4c0,2.2,1.8,4,4,4c2.2,0,4-1.8,4-4C16,9.8,14.2,8,12,8z"></path>
                <path d="M12,4c-0.6,0-1-0.4-1-1V1c0-0.6,0.4-1,1-1s1,0.4,1,1v2C13,3.6,12.6,4,12,4z"></path>
                <path d="M12,24c-0.6,0-1-0.4-1-1v-2c0-0.6,0.4-1,1-1s1,0.4,1,1v2C13,23.6,12.6,24,12,24z"></path>
                <path d="M5.6,6.6c-0.3,0-0.5-0.1-0.7-0.3L3.5,4.9c-0.4-0.4-0.4-1,0-1.4s1-0.4,1.4,0l1.4,1.4c0.4,0.4,0.4,1,0,1.4C6.2,6.5,5.9,6.6,5.6,6.6z"></path>
                <path d="M19.8,20.8c-0.3,0-0.5-0.1-0.7-0.3l-1.4-1.4c-0.4-0.4-0.4-1,0-1.4s1-0.4,1.4,0l1.4,1.4c0.4,0.4,0.4,1,0,1.4C20.3,20.7,20,20.8,19.8,20.8z"></path>
                <path d="M3,13H1c-0.6,0-1-0.4-1-1s0.4-1,1-1h2c0.6,0,1,0.4,1,1S3.6,13,3,13z"></path>
                <path d="M23,13h-2c-0.6,0-1-0.4-1-1s0.4-1,1-1h2c0.6,0,1,0.4,1,1S23.6,13,23,13z"></path>
                <path d="M4.2,20.8c-0.3,0-0.5-0.1-0.7-0.3c-0.4-0.4-0.4-1,0-1.4l1.4-1.4c0.4-0.4,1-0.4,1.4,0s0.4,1,0,1.4l-1.4,1.4C4.7,20.7,4.5,20.8,4.2,20.8z"></path>
                <path d="M18.4,6.6c-0.3,0-0.5-0.1-0.7-0.3c-0.4-0.4-0.4-1,0-1.4l1.4-1.4c0.4-0.4,1-0.4,1.4,0s0.4,1,0,1.4l-1.4,1.4C18.9,6.5,18.6,6.6,18.4,6.6z"></path>
              </svg>
              <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 24 24" class="switch-appearance-moon">
                <path d="M12.1,22c-0.3,0-0.6,0-0.9,0c-5.5-0.5-9.5-5.4-9-10.9c0.4-4.8,4.2-8.6,9-9c0.4,0,0.8,0.2,1,0.5c0.2,0.3,0.2,0.8-0.1,1.1c-2,2.7-1.4,6.4,1.3,8.4c2.1,1.6,5,1.6,7.1,0c0.3-0.2,0.7-0.3,1.1-0.1c0.3,0.2,0.5,0.6,0.5,1c-0.2,2.7-1.5,5.1-3.6,6.8C16.6,21.2,14.4,22,12.1,22zM9.3,4.4c-2.9,1-5,3.6-5.2,6.8c-0.4,4.4,2.8,8.3,7.2,8.7c2.1,0.2,4.2-0.4,5.8-1.8c1.1-0.9,1.9-2.1,2.4-3.4c-2.5,0.9-5.3,0.5-7.5-1.1C9.2,11.4,8.1,7.7,9.3,4.4z"></path>
              </svg>
            </span>
          </span>
        </button>

        <!-- Language switcher button with dropdown (skipped for technology site) -->
        <button
          v-if="!isTechnologySite"
          ref="langBtnRef"
          class="lang-switch-btn"
          type="button"
          :aria-label="ui.langSwitcher || 'Язык / Language'"
          @click="toggleLangMenu"
        >
          <span class="lang-current">{{ currentLang.toUpperCase() }}</span>
          <span class="lang-arrow">▾</span>
        </button>
        <div
          v-if="!isTechnologySite && langMenuOpen"
          ref="langMenuRef"
          class="lang-menu flyout"
        >
          <button
            v-for="lang in supportedLangs"
            :key="lang.code"
            class="lang-menu-item"
            :class="{ active: lang.code === currentLang }"
            @click="selectLang(lang.code)"
          >
            <span class="lang-item-label">{{ lang.label }}</span>
            <span v-if="lang.code === currentLang" class="lang-item-check">✓</span>
          </button>
        </div>

        <!-- Support button with flyout -->
        <button
          ref="supportBtnRef"
          class="support-btn"
          type="button"
          aria-label="Support"
          @click="toggleSupportMenu"
        >
          {{ ui.support || 'Support' }}
        </button>
        <div
          ref="supportMenuRef"
          v-if="supportMenuOpen"
          class="support-menu flyout"
        >
          <a href="/about" class="flyout-item">{{ ui.aboutTitle }}</a>
          <a href="/contacts" class="flyout-item">{{ ui.contactsTitle }}</a>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useUi } from '@/composables/useUi'
import { useLang } from '@/composables/useLang'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  site: { type: Object, default: null },
  dark: { type: Boolean, default: false },
  currentLang: { type: String, default: 'en' },
})

const { ui } = useUi()
const { supportedLangs } = useLang()
const { isDark, toggleTheme } = useTheme()

const localDark = computed(() => isDark.value)
const isTechnologySite = computed(() => {
  const slug = props.site?.slug || ''
  const domain = props.site?.domain || ''
  const zone = props.site?.zone || ''
  const russianOnly = domain.endsWith('.ru') || domain.endsWith('.xn--p1ai') || zone === 'ru'
  return slug === 'technology' || domain === 'web-smile.ru' || russianOnly
})

const langMenuOpen = ref(false)
const supportMenuOpen = ref(false)

const langBtnRef = ref(null)
const langMenuRef = ref(null)
const supportBtnRef = ref(null)
const supportMenuRef = ref(null)
const themeBtnRef = ref(null)

const navItems = computed(() => {
  const categories = props.site?.categories || []
  return categories.slice(0, 7).map((g) => ({
    id: g.id || g.label,
    label: g.label,
    href: '/category/' + encodeURIComponent(g.id || g.label || ''),
  }))
})

const toggleLangMenu = () => {
  langMenuOpen.value = !langMenuOpen.value
  if (langMenuOpen.value) supportMenuOpen.value = false
}

const closeLangMenu = () => { langMenuOpen.value = false }

const selectLang = (lang) => {
  document.cookie = `lang=${lang};path=/;max-age=31536000;SameSite=Lax`
  window.location.reload()
}

const toggleSupportMenu = () => {
  supportMenuOpen.value = !supportMenuOpen.value
  if (supportMenuOpen.value) langMenuOpen.value = false
}

const closeSupportMenu = () => { supportMenuOpen.value = false }

const handleClickOutside = (event) => {
  if (
    langMenuOpen.value &&
    langMenuRef.value &&
    !langMenuRef.value.contains(event.target) &&
    langBtnRef.value &&
    !langBtnRef.value.contains(event.target)
  ) {
    langMenuOpen.value = false
  }
  if (
    supportMenuOpen.value &&
    supportMenuRef.value &&
    !supportMenuRef.value.contains(event.target) &&
    supportBtnRef.value &&
    !supportBtnRef.value.contains(event.target)
  ) {
    supportMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})
onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside)
})
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid var(--ds-line, #e5e7eb);
  background: var(--ds-bg, #ffffff);
  color: var(--ds-ink, #111827);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.logo-link {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  color: var(--ds-ink, #111827);
  font-family: var(--ds-display, 'Fraunces', Georgia, serif);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.logo-link:hover {
  color: var(--ds-accent, #42b883);
}

.main-nav {
  display: none;
  gap: 24px;
  align-items: center;
}

.nav-link {
  text-decoration: none;
  color: var(--ds-ink, #111827);
  font-weight: 500;
  font-size: 14px;
  font-family: var(--ds-body, 'Inter', Arial, sans-serif);
}

.nav-link:hover {
  color: var(--ds-accent, #42b883);
}

@media (min-width: 768px) {
  .main-nav {
    display: flex;
  }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
}

/* Theme toggle switch — vuejs.org vt-switch style */
.theme-toggle.switch {
  position: relative;
  display: block;
  width: 40px;
  height: 22px;
  padding: 0;
  background: var(--ds-line, #e5e7eb);
  border: 0.666667px solid var(--ds-line, rgba(84, 84, 84, 0.65));
  border-radius: 11px;
  cursor: pointer;
  transition: border-color 0.25s, background-color 0.25s;
}

.theme-toggle.switch:hover {
  border-color: var(--ds-accent, #42b883);
}

.theme-toggle.switch:focus {
  outline: 2px solid var(--ds-accent, #42b883);
  outline-offset: 2px;
}

body.dark .theme-toggle.switch {
  background: rgb(47, 47, 47);
  border-color: rgba(84, 84, 84, 0.65);
}

.switch-check {
  display: block;
  position: absolute;
  top: 1px;
  left: 1px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ds-bg, #ffffff);
  transition: background-color 0.25s, transform 0.25s;
}

body.dark .switch-check {
  background: rgb(26, 26, 26);
  transform: translateX(18px);
}

.switch-icon {
  display: block;
  position: relative;
  width: 18px;
  height: 18px;
  border-radius: 50%;
}

.switch-appearance-sun {
  display: block;
  position: absolute;
  top: 3px;
  left: 3px;
  width: 12px;
  height: 12px;
  opacity: 1;
  fill: var(--ds-ink, #111827);
  transition: opacity 0.25s;
}

body.dark .switch-appearance-sun {
  opacity: 0;
}

.switch-appearance-moon {
  display: block;
  position: absolute;
  top: 3px;
  left: 3px;
  width: 12px;
  height: 12px;
  opacity: 0;
  fill: #ffffff;
  transition: opacity 0.25s;
}

body.dark .switch-appearance-moon {
  opacity: 1;
}

/* Language switcher button */
.lang-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: var(--ds-bg, #ffffff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 6px;
  color: var(--ds-ink, #111827);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
}

.lang-switch-btn:hover {
  border-color: var(--ds-accent, #42b883);
}

.lang-switch-btn:focus {
  outline: 2px solid var(--ds-accent, #42b883);
  outline-offset: 2px;
}

.lang-current {
  font-variant: small-caps;
}

.lang-arrow {
  font-size: 10px;
  line-height: 1;
}

/* Support button */
.support-btn {
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  background: var(--ds-bg, #ffffff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 6px;
  color: var(--ds-ink, #111827);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
}

.support-btn:hover {
  border-color: var(--ds-accent, #42b883);
}

.support-btn:focus {
  outline: 2px solid var(--ds-accent, #42b883);
  outline-offset: 2px;
}

/* Flyout menus */
.flyout {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 160px;
  background: var(--ds-bg, #ffffff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 8px;
  box-shadow: var(--ds-shadow-lg, 0 10px 15px rgba(0, 0, 0, 0.08));
  padding: 8px 0;
  z-index: 100;
  animation: flyoutFade 0.15s ease;
}

@keyframes flyoutFade {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.lang-menu {
  min-width: 200px;
}

.support-menu {
  min-width: 150px;
}

.lang-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 16px;
  background: none;
  border: none;
  color: var(--ds-ink, #111827);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
}

.lang-menu-item:hover {
  background: var(--ds-accent-soft, #dcfce7);
  color: var(--ds-accent, #42b883);
}

.lang-menu-item.active {
  color: var(--ds-accent, #42b883);
  font-weight: 600;
}

.lang-item-check {
  font-size: 11px;
}

.flyout-item {
  display: block;
  padding: 8px 16px;
  color: var(--ds-ink, #111827);
  text-decoration: none;
  font-size: 13px;
}

.flyout-item:hover {
  background: var(--ds-accent-soft, #dcfce7);
  color: var(--ds-accent, #42b883);
}
</style>
