<template>
  <footer class="bio-footer">
    <div class="bio-footer__top">
      <div class="bio-footer__brand">
        <a class="bio-footer__logo" href="/" :aria-label="`BIO — ${ui.home}`">
          BIO<span aria-hidden="true">.</span>
        </a>
        <p class="bio-footer__tagline">{{ site?.tagline }}</p>
        <p class="bio-footer__note">
          {{ site?.description }}
        </p>
      </div>

      <div class="bio-footer__nav">
        <div class="bio-footer__group">
          <span class="bio-footer__label">{{ ui.topicsTitle }}</span>
          <a
            v-for="group in categoryLinks"
            :key="group.id"
            class="bio-footer__link"
            :href="group.href"
          >
            {{ group.label }}
          </a>
        </div>

        <div class="bio-footer__group">
          <span class="bio-footer__label">{{ ui.about }}</span>
          <a
            v-for="link in journalLinks"
            :key="link.id"
            class="bio-footer__link"
            :href="link.href"
          >
            {{ link.label }}
          </a>
        </div>
      </div>
    </div>

    <div class="bio-footer__bottom">
      <span>BIO &copy; {{ year }}</span>
      <span class="bio-footer__colophon">Biology · Biotechnology · Longevity</span>
      <a class="bio-footer__toplink" href="#main">↑</a>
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
.bio-footer {
  margin-top: auto;
  background: #14221b;
  color: #e9e2d0;
}

.bio-footer__top {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.5fr);
  gap: 48px clamp(48px, 8vw, 140px);
  max-width: 1240px;
  margin: 0 auto;
  padding: 64px 24px 52px;
}

.bio-footer__logo {
  display: inline-block;
  color: #f4eedf;
  font-family: var(--ds-display);
  font-size: 34px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.02em;
  text-decoration: none;
}

.bio-footer__logo span {
  color: #d97a55;
}

.bio-footer__logo:hover {
  color: #d97a55;
}

.bio-footer__tagline {
  max-width: 32ch;
  margin: 20px 0 14px;
  color: #b9c3b7;
  font-size: 15px;
  line-height: 1.55;
}

.bio-footer__note {
  max-width: 42ch;
  margin: 0;
  color: #7f8f82;
  font-size: 12.5px;
  line-height: 1.6;
}

.bio-footer__nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px 48px;
}

.bio-footer__group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 11px;
}

.bio-footer__label {
  margin-bottom: 5px;
  color: #d97a55;
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.bio-footer__link {
  color: #e9e2d0;
  font-family: var(--ds-body);
  font-size: 13.5px;
  line-height: 1.35;
  text-decoration: none;
  border-bottom: 1px solid transparent;
}

.bio-footer__link:hover {
  color: #f4b096;
  border-bottom-color: rgba(244, 176, 150, 0.55);
}

.bio-footer__bottom {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 1240px;
  margin: 0 auto;
  padding: 20px 24px 26px;
  border-top: 1px solid rgba(233, 226, 208, 0.16);
  color: #839286;
  font-family: var(--ds-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.bio-footer__colophon {
  margin-left: auto;
}

.bio-footer__toplink {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid rgba(233, 226, 208, 0.24);
  border-radius: 2px;
  color: #b9c3b7;
  text-decoration: none;
}

.bio-footer__toplink:hover {
  color: #f4b096;
  border-color: #d97a55;
}

@media (max-width: 900px) {
  .bio-footer__top {
    grid-template-columns: 1fr;
    gap: 42px;
    padding-top: 48px;
  }
}

@media (max-width: 560px) {
  .bio-footer__top {
    padding-right: 18px;
    padding-left: 18px;
  }

  .bio-footer__nav {
    grid-template-columns: 1fr;
    gap: 30px;
  }

  .bio-footer__bottom {
    flex-wrap: wrap;
    gap: 10px 16px;
    padding-right: 18px;
    padding-left: 18px;
  }

  .bio-footer__colophon {
    margin-left: 0;
  }

  .bio-footer__toplink {
    margin-left: auto;
  }
}
</style>
