<template>
  <header class="interior-header">
    <div class="interior-header__inner">
      <a class="interior-logo" href="/" :aria-label="`ТИХИЙ ДОМ — ${ui.home}`">
        <span>ТИХИЙ ДОМ</span>
        <span class="interior-logo__dot" aria-hidden="true"></span>
      </a>

      <nav class="interior-nav" :aria-label="ui.navAria">
        <a
          v-for="item in navItems"
          :key="item.id"
          class="interior-nav__link"
          :href="item.href"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="interior-tools">
        <button
          class="interior-theme"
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
.interior-header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--ds-bg);
  border-bottom: 1px solid var(--ds-line);
}

.interior-header__inner {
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

.interior-logo {
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  color: var(--ds-ink);
  font-family: "DM Serif Display",Georgia,serif;
  font-size: 29px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.015em;
}

.interior-logo:hover {
  color: var(--ds-accent);
}

.interior-logo__dot {
  width: 6px;
  height: 6px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--ds-accent);
}

.interior-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.interior-nav::-webkit-scrollbar {
  display: none;
}

.interior-nav__link {
  flex: none;
  padding: 4px 0;
  border-bottom: 1px solid transparent;
  color: var(--ds-muted);
  font-family: "DM Mono",monospace;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.interior-nav__link:hover {
  color: var(--ds-ink);
  border-bottom-color: var(--ds-accent);
}

.interior-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.interior-theme {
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

.interior-theme:hover {
  color: var(--ds-accent);
  border-color: var(--ds-accent);
}

.interior-theme svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}








@media (max-width: 760px) {
  .interior-header__inner { gap: 12px; padding: 0 14px; min-height: 64px; }
  .interior-logo { font-size: 19px; }
  .interior-nav { gap: 12px; }
}
</style>