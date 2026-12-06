<template>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <div class="footer-brand">
        <img class="footer-logo" :src="site?.logo || '/assets/logo.svg'" :alt="site?.brand" />
        <div class="footer-text">{{ site?.tagline }}</div>
      </div>

      <nav class="footer-nav">
        <a
          v-for="link in footerLinks"
          :key="link.id"
          :href="link.href"
          class="footer-link"
        >
          {{ link.label }}
        </a>
      </nav>

      <p class="footer-copy">
        {{ site?.brand }} &copy; {{ new Date().getFullYear() }}.
        {{ site?.footerNote || '' }}
      </p>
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

const footerLinks = computed(() => {
  const categories = props.site?.categories || []
  const staticLinks = [
    { id: 'about', label: ui.value.about, href: '/about' },
    { id: 'author', label: ui.value.author, href: '/author' },
    { id: 'faq', label: ui.value.faq, href: '/faq' },
    { id: 'contacts', label: ui.value.contacts, href: '/contacts' },
    { id: 'privacy', label: ui.value.privacy, href: '/privacy' },
    { id: 'catalog', label: ui.value.catalog, href: '/catalog' },
  ]

  return [
    ...categories.map((g) => ({
      id: g.id || g.label,
      label: g.label,
      href: '/category/' + encodeURIComponent(g.id || g.label || ''),
    })),
    ...staticLinks,
  ]
})
</script>

<style scoped>
.site-footer {
  border-top: 1px solid var(--ds-line, #e5e7eb);
  background: var(--ds-bg, #ffffff);
  margin-top: auto;
}
.footer-inner {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 40px 20px;
  max-width: 1200px;
  margin: 0 auto;
}
@media (min-width: 768px) {
  .footer-inner {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 40px 20px;
  }
}
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.footer-logo {
  height: 28px;
  width: auto;
}
.footer-text {
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
}
.footer-nav {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}
.footer-link {
  text-decoration: none;
  color: var(--ds-ink, #111827);
  font-size: 14px;
}
.footer-link:hover {
  color: var(--ds-accent, #8b5cf6);
  text-decoration: underline;
}
.footer-copy {
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  margin: 0;
}
</style>
