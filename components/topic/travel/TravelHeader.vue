<template>
  <header class="travel-header">
    <div class="travel-header__inner">
      <a class="travel-logo" href="/" :aria-label="`TRAVEL GUIDE — ${ui.home}`">
        <span>TRAVEL GUIDE</span>
        <span class="travel-logo__dot" aria-hidden="true"></span>
      </a>

      <nav class="travel-nav" :aria-label="ui.navAria">
        <a
          v-for="item in navItems"
          :key="item.id"
          class="travel-nav__link"
          :href="item.href"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="travel-tools">
        <button
          class="travel-theme"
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

      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useUi } from '@/composables/useUi'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  site: { type: Object, default: null },
})

const { ui } = useUi()
const { isDark, toggleTheme } = useTheme()


const navItems = computed(() => {
  const categories = props.site?.categories || []
  return categories.slice(0, 6).map((group) => ({
    id: group.id || group.label,
    label: group.label,
    href: '/category/' + encodeURIComponent(group.id || group.label || ''),
  }))
})

</script>

<style scoped>
.travel-header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--ds-bg);
  border-bottom: 1px solid var(--ds-line);
}

.travel-header__inner {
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

.travel-logo {
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  color: var(--ds-ink);
  font-family: "Manrope",Arial,sans-serif;
  font-size: 29px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.015em;
}

.travel-logo:hover {
  color: var(--ds-accent);
}

.travel-logo__dot {
  width: 6px;
  height: 6px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--ds-accent);
}

.travel-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.travel-nav::-webkit-scrollbar {
  display: none;
}

.travel-nav__link {
  flex: none;
  padding: 4px 0;
  border-bottom: 1px solid transparent;
  color: var(--ds-muted);
  font-family: "JetBrains Mono",monospace;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.travel-nav__link:hover {
  color: var(--ds-ink);
  border-bottom-color: var(--ds-accent);
}

.travel-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.travel-theme {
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

.travel-theme:hover {
  color: var(--ds-accent);
  border-color: var(--ds-accent);
}

.travel-theme svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}








@media (max-width: 760px) {
  .travel-header__inner { gap: 12px; padding: 0 14px; min-height: 64px; }
  .travel-logo { font-size: 19px; }
  .travel-nav { gap: 12px; }
}
</style>