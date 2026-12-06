<template>
  <header class="bio-header">
    <div class="bio-header__inner">
      <a class="bio-logo" href="/" :aria-label="`BIO — ${ui.home}`">
        <span>BIO</span>
        <span class="bio-logo__dot" aria-hidden="true"></span>
      </a>

      <nav class="bio-nav" :aria-label="ui.navAria">
        <a
          v-for="item in navItems"
          :key="item.id"
          class="bio-nav__link"
          :href="item.href"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="bio-tools">
        <button
          class="bio-theme"
          type="button"
          :aria-label="ui.themeToggle"
          :title="ui.themeToggle"
          :aria-pressed="isDark"
          @click="toggleTheme"
        >
          <svg v-if="isDark" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3.6" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
          </svg>
        </button>

        <details ref="langDetails" class="bio-lang">
          <summary :aria-label="ui.langSwitcher">
            {{ currentLang.toUpperCase() }}
          </summary>
          <div class="bio-lang__menu">
            <button
              v-for="language in supportedLangs"
              :key="language.code"
              type="button"
              class="bio-lang__item"
              :class="{ 'is-current': language.code === currentLang }"
              @click="selectLang(language.code, $event)"
            >
              <span>{{ language.label }}</span>
              <span v-if="language.code === currentLang" class="bio-lang__mark" aria-hidden="true"></span>
            </button>
          </div>
        </details>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useUi } from '@/composables/useUi'
import { useLang } from '@/composables/useLang'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  site: { type: Object, default: null },
})

const { ui } = useUi()
const { currentLang, supportedLangs } = useLang()
const { isDark, toggleTheme } = useTheme()

const langDetails = ref(null)

const navItems = computed(() => {
  const categories = props.site?.categories || []
  return categories.slice(0, 6).map((group) => ({
    id: group.id || group.label,
    label: group.label,
    href: '/category/' + encodeURIComponent(group.id || group.label || ''),
  }))
})

function selectLang(code, event) {
  if (typeof document === 'undefined') return
  document.cookie = `lang=${code};path=/;max-age=31536000;SameSite=Lax`
  if (langDetails.value) langDetails.value.removeAttribute('open')
  window.location.reload()
  event?.preventDefault()
}
</script>

<style scoped>
.bio-header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--ds-bg);
  border-bottom: 1px solid var(--ds-line);
}

.bio-header__inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 30px;
  width: 100%;
  max-width: 1240px;
  min-height: 76px;
  margin: 0 auto;
  padding: 0 24px;
}

.bio-logo {
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  color: var(--ds-ink);
  font-family: var(--ds-display);
  font-size: 29px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.015em;
}

.bio-logo:hover {
  color: var(--ds-accent);
}

.bio-logo__dot {
  width: 6px;
  height: 6px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--ds-accent);
}

.bio-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.bio-nav::-webkit-scrollbar {
  display: none;
}

.bio-nav__link {
  flex: none;
  padding: 4px 0;
  border-bottom: 1px solid transparent;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.bio-nav__link:hover {
  color: var(--ds-ink);
  border-bottom-color: var(--ds-accent);
}

.bio-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bio-theme {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--ds-line);
  border-radius: 2px;
  background: transparent;
  color: var(--ds-muted);
  cursor: pointer;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.bio-theme:hover {
  color: var(--ds-accent);
  border-color: var(--ds-accent);
}

.bio-theme svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.bio-lang {
  position: relative;
}

.bio-lang summary {
  display: block;
  min-width: 42px;
  padding: 8px 9px;
  border: 1px solid var(--ds-line);
  border-radius: 2px;
  color: var(--ds-muted);
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-align: center;
  cursor: pointer;
  list-style: none;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.bio-lang summary::-webkit-details-marker {
  display: none;
}

.bio-lang summary:hover,
.bio-lang[open] summary {
  color: var(--ds-accent);
  border-color: var(--ds-accent);
}

.bio-lang__menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 70;
  width: 196px;
  max-height: 360px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid var(--ds-line);
  background: var(--ds-paper);
  box-shadow: 0 16px 36px rgba(20, 34, 27, 0.14);
}

.bio-lang__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  background: transparent;
  color: var(--ds-ink);
  font-family: var(--ds-body);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.bio-lang__item:hover {
  background: var(--ds-accent-soft);
  color: var(--ds-accent);
}

.bio-lang__item.is-current {
  color: var(--ds-accent);
}

.bio-lang__mark {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ds-accent);
}

@media (max-width: 1080px) {
  .bio-header__inner {
    grid-template-columns: auto auto;
    gap: 10px 20px;
    padding-top: 12px;
    padding-bottom: 10px;
  }

  .bio-tools {
    justify-self: end;
  }

  .bio-nav {
    grid-column: 1 / -1;
    justify-content: flex-start;
    padding-bottom: 2px;
  }
}

@media (max-width: 560px) {
  .bio-header__inner {
    min-height: 64px;
    padding-right: 18px;
    padding-left: 18px;
  }

  .bio-logo {
    font-size: 25px;
  }

  .bio-nav {
    gap: 18px;
  }
}
</style>
