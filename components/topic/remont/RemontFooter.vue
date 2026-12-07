<template>
  <footer class="remont-footer">
    <div class="remont-footer__top">
      <div class="remont-footer__brand">
        <a class="remont-footer__logo" href="/" :aria-label="`HOME REPAIR — ${ui.home}`">
          HOME REPAIR<span aria-hidden="true">.</span>
        </a>
        <p class="remont-footer__tagline">{{ site?.tagline }}</p>
        <p class="remont-footer__note">
          {{ site?.description }}
        </p>
      </div>

      <div class="remont-footer__nav">
        <div class="remont-footer__group">
          <span class="remont-footer__label">{{ ui.topicsTitle }}</span>
          <a
            v-for="group in categoryLinks"
            :key="group.id"
            class="remont-footer__link"
            :href="group.href"
          >
            {{ group.label }}
          </a>
        </div>

        <div class="remont-footer__group">
          <span class="remont-footer__label">{{ ui.about }}</span>
          <a
            v-for="link in journalLinks"
            :key="link.id"
            class="remont-footer__link"
            :href="link.href"
          >
            {{ link.label }}
          </a>
        </div>
      </div>
    </div>

    <div class="remont-footer__bottom">
      <span>HOME REPAIR &copy; {{ year }}</span>
      <span class="remont-footer__colophon">{{ site?.category }}</span>
      <a class="remont-footer__toplink" href="#main">↑</a>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue'
import { useUi } from '@/composables/useUi'

const props = defineProps({
  site: { type: Object, default: null },
})

const { ui } = useUi()
const year = new Date().getFullYear()

const categoryLinks = computed(() => {
  return (props.site?.categories || []).map((group) => ({
    id: group.id || group.label,
    label: group.label,
    href: '/category/' + encodeURIComponent(group.id || group.label || ''),
  }))
})

const PAGE_LINK_LABELS = {
  about: 'О проекте',
  author: 'Автор',
  faq: 'Вопросы',
  contacts: 'Контакты',
  privacy: 'Конфиденциальность',
}

const journalLinks = computed(() => {
  const pages = (props.site && props.site.pages) || {}
  const links = []
  for (const key of Object.keys(PAGE_LINK_LABELS)) {
    if (!pages[key]) continue
    links.push({ id: key, label: pages[key].navLabel || PAGE_LINK_LABELS[key], href: '/' + key })
  }
  for (const [key, data] of Object.entries(pages)) {
    if (PAGE_LINK_LABELS[key] || !data || typeof data !== 'object') continue
    if (data.showInFooter === false) continue
    links.push({ id: key, label: data.navLabel || data.title || key, href: '/p/' + encodeURIComponent(key) })
  }
  links.push({ id: 'catalog', label: 'Каталог статей', href: '/catalog' })
  return links
})
</script>

<style scoped>
.remont-footer {
  margin-top: auto;
  background: var(--ds-ink);
  color: var(--ds-paper);
}

.remont-footer__top {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.5fr);
  gap: 48px clamp(48px, 8vw, 140px);
  max-width: 1240px;
  margin: 0 auto;
  padding: 64px 24px 52px;
}

.remont-footer__logo {
  display: inline-block;
  color: var(--ds-accentSoft);
  font-family: "Manrope",Arial,sans-serif;
  font-size: 34px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.02em;
  text-decoration: none;
}

.remont-footer__logo span {
  color: var(--ds-accent);
}

.remont-footer__logo:hover {
  color: var(--ds-accent);
}

.remont-footer__tagline {
  max-width: 32ch;
  margin: 20px 0 14px;
  color: var(--ds-muted);
  font-size: 15px;
  line-height: 1.55;
}

.remont-footer__note {
  max-width: 42ch;
  margin: 0;
  color: var(--ds-muted);
  font-size: 12.5px;
  line-height: 1.6;
  opacity: 0.8;
}

.remont-footer__nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px 48px;
}

.remont-footer__group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 11px;
}

.remont-footer__label {
  margin-bottom: 5px;
  color: var(--ds-accent);
  font-family: "JetBrains Mono",monospace;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.remont-footer__link {
  color: var(--ds-paper);
  font-family: "DM Sans",Arial,sans-serif;
  font-size: 13.5px;
  line-height: 1.35;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  opacity: 0.9;
}

.remont-footer__link:hover {
  color: var(--ds-accentSoft);
  border-bottom-color: var(--ds-accent);
}

.remont-footer__bottom {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 1240px;
  margin: 0 auto;
  padding: 20px 24px 26px;
  border-top: 1px solid rgba(255,255,255,0.12);
  color: var(--ds-muted);
  font-family: "JetBrains Mono",monospace;
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.remont-footer__colophon {
  margin-left: auto;
}

.remont-footer__toplink {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid rgba(255,255,255,0.24);
  border-radius: 2px;
  color: var(--ds-muted);
  text-decoration: none;
}

.remont-footer__toplink:hover {
  color: var(--ds-accentSoft);
  border-color: var(--ds-accent);
}

@media (max-width: 900px) {
  .remont-footer__top {
    grid-template-columns: 1fr;
    gap: 42px;
    padding-top: 48px;
  }
}

@media (max-width: 560px) {
  .remont-footer__top {
    padding-right: 18px;
    padding-left: 18px;
  }

  .remont-footer__nav {
    grid-template-columns: 1fr;
    gap: 30px;
  }

  .remont-footer__bottom {
    flex-wrap: wrap;
    gap: 10px 16px;
    padding-right: 18px;
    padding-left: 18px;
  }

  .remont-footer__colophon {
    margin-left: 0;
  }

  .remont-footer__toplink {
    margin-left: auto;
  }
}
</style>