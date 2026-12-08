<template>
  <section v-if="related.length" class="related-section">
    <h2 class="related-title">{{ sectionTitle }}</h2>
    <div class="related-grid">
      <a
        v-for="rel in related"
        :key="rel.slug"
        :href="`/article/${rel.slug}`"
        class="related-card"
      >
        <div class="related-info">
          <span class="related-category">{{ rel.categoryLabel }}</span>
          <h3 class="related-title">{{ rel.title }}</h3>
        </div>
      </a>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp } from '#app'

const props = defineProps({
  article: { type: Object, required: true },
})

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)

const related = computed(() => {
  const art = props.article
  if (!art) return []
  const translations = site.value?.articleTranslations || {}
  const allSlugs = Object.keys(translations).filter((s) => s !== props.article.slug)
  // Prefer same category, then fill with others
  const sameCat = allSlugs.filter((s) => translations[s]?.category === art.category)
  const others = allSlugs.filter((s) => translations[s]?.category !== art.category)
  const ordered = [...sameCat, ...others].slice(0, 3)
  return ordered.map((s) => ({
    slug: s,
    title: translations[s]?.title || s,
    categoryLabel: translations[s]?.categoryLabel || '',
  }))
})

const sectionTitle = computed(() => {
  return props.article?.categoryLabel ? 'Читайте также' : 'Похожие статьи'
})
</script>