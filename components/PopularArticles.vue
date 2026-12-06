<template>
  <section class="popular-section" v-if="articles.length">
    <div class="popular-header">
      <h2>{{ title }}</h2>
      <div class="popular-tabs">
        <button
          class="popular-tab"
          :class="{ active: sortBy === 'likes' }"
          @click="sortBy = 'likes'; fetchPopular()"
        >{{ likesLabel }}</button>
        <button
          class="popular-tab"
          :class="{ active: sortBy === 'views' }"
          @click="sortBy = 'views'; fetchPopular()"
        >{{ viewsLabel }}</button>
      </div>
    </div>
    <div class="popular-grid">
      <a
        v-for="(a, i) in articles"
        :key="a.slug"
        :href="`/article/${a.slug}`"
        class="popular-card"
      >
        <span class="popular-rank">{{ i + 1 }}</span>
        <div class="popular-body">
          <span class="popular-category">{{ a.categoryLabel }}</span>
          <h3>{{ a.title }}</h3>
          <div class="popular-stats">
            <span v-if="sortBy === 'likes'">❤️ {{ a.likes }}</span>
            <span v-else>👁 {{ a.views }}</span>
          </div>
        </div>
      </a>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { useFetch, useRoute } from '#app'
import { useUi } from '@/composables/useUi'

const { ui } = useUi()
const sortBy = ref('likes')

// The layout renders this block on every SSR page, but it only belongs to the
// homepage. Skip the API call elsewhere (and reuse the same payload key as
// PopularTags so the data is fetched once).
const route = useRoute()
const isHome = route.path === '/'

const { data: popularData } = isHome
  ? await useFetch('/api/popular', {
      key: 'popular-likes',
      query: { sort: 'likes', limit: 10 },
      server: true,
      lazy: false,
    })
  : { data: ref(null) }

const articles = ref(popularData.value?.articles || [])
const tags = ref(popularData.value?.tags || [])

const title = ref('Популярные статьи')
const likesLabel = ref('Самые лайкнутые')
const viewsLabel = ref('Самые просматриваемые')

async function fetchPopular() {
  const res = await $fetch('/api/popular', { query: { sort: sortBy.value, limit: 10 } })
  articles.value = res.articles || []
}
</script>

<style scoped>
.popular-section {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 20px;
}
.popular-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
  flex-wrap: wrap;
  gap: 12px;
}
.popular-header h2 {
  font-family: var(--ds-display, 'Fraunces', Georgia, serif);
  font-size: clamp(24px, 3vw, 34px);
  margin: 0;
  color: var(--ds-ink, #111827);
}
.popular-tabs {
  display: flex;
  gap: 8px;
}
.popular-tab {
  padding: 6px 14px;
  background: var(--ds-paper, #fff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: var(--ds-radius, 8px);
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
}
.popular-tab:hover {
  border-color: var(--ds-accent, #42b883);
}
.popular-tab.active {
  background: var(--ds-accent, #42b883);
  color: #fff;
  border-color: var(--ds-accent, #42b883);
}
.popular-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.popular-card {
  display: flex;
  gap: 14px;
  padding: 18px;
  background: var(--ds-paper, #fff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: var(--ds-radius, 8px);
  text-decoration: none;
  color: var(--ds-ink, #111827);
  transition: all 0.2s;
}
.popular-card:hover {
  border-color: var(--ds-accent, #42b883);
  transform: translateY(-2px);
  box-shadow: var(--ds-shadow, 0 4px 6px rgba(0,0,0,.05));
}
.popular-rank {
  font-size: 24px;
  font-weight: 700;
  color: var(--ds-accent, #42b883);
  line-height: 1;
  min-width: 28px;
}
.popular-body {
  flex: 1;
}
.popular-category {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ds-accent, #42b883);
  font-weight: 600;
}
.popular-card h3 {
  font-size: 15px;
  margin: 6px 0;
  line-height: 1.4;
  color: var(--ds-ink, #111827);
}
.popular-stats {
  font-size: 13px;
  color: var(--ds-muted, #6b7280);
}
</style>