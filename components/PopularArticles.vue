<template>
  <section v-if="articles.length" class="popular-section">
    <h2 class="section-title">{{ title }}</h2>
    <div class="article-grid">
      <article
        v-for="article in articles"
        :key="article.slug"
        class="article-card"
      >
        <a class="article-card-image-link" :href="`/article/${article.slug}`">
          <img
            class="article-card-image"
            :src="article.image || '/assets/hero.svg'"
            :alt="article.title"
            loading="lazy"
          />
        </a>
        <div class="article-card-body">
          <div class="article-card-meta">{{ article.categoryLabel }}</div>
          <h3 class="article-card-title">
            <a :href="`/article/${article.slug}`">{{ article.title }}</a>
          </h3>
          <p class="article-card-excerpt">{{ article.excerpt }}</p>
          <a class="article-card-read" :href="`/article/${article.slug}`">
            {{ ui.readMore }} →
          </a>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useNuxtApp, useAsyncData } from '#app'

const props = defineProps({
  limit: { type: Number, default: 5 },
  sort: { type: String, default: 'likes' },
  title: { type: String, default: 'Популярные статьи' },
})

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const { ui } = useUi()

const { data: popularData } = useAsyncData(
  `popular-${site.value?.domain || 'default'}-${props.sort}-${props.limit}`,
  async () => {
    const host = site.value?.domain || nuxtApp.$siteHost || ''
    if (import.meta.server) {
      const { getPopular } = await import('../server/utils/popular')
      return getPopular(host, { sort: props.sort, limit: props.limit })
    }
    return $fetch(`/api/popular?limit=${props.limit}&sort=${props.sort}`, {
      query: { host },
    })
  },
  { server: true },
)

const articles = computed(() => popularData.value?.articles || [])
</script>