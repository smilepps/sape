<template>
  <section class="tags-section" v-if="tags.length">
    <h2>{{ title }}</h2>
    <div class="tags-cloud">
      <a
        v-for="t in tags"
        :key="t.tag"
        :href="`/category/${encodeURIComponent(t.tag)}`"
        class="tag-pill"
        :style="{ fontSize: tagSize(t.count) + 'px' }"
      >{{ t.tag }} <span class="tag-count">{{ t.count }}</span></a>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { useFetch, useRoute } from '#app'

const props = defineProps({
  title: { type: String, default: 'Популярные теги' },
})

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

const tags = ref(popularData.value?.tags || [])

function tagSize(count) {
  if (count >= 5) return 16
  if (count >= 3) return 14
  return 12
}
</script>

<style scoped>
.tags-section {
  max-width: 1120px;
  margin: 0 auto;
  padding: 32px 20px;
}
.tags-section h2 {
  font-family: var(--ds-display, 'Fraunces', Georgia, serif);
  font-size: clamp(24px, 3vw, 34px);
  margin: 0 0 20px;
  color: var(--ds-ink, #111827);
}
.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: var(--ds-accent-soft, #dcfce7);
  color: var(--ds-accent, #42b883);
  border-radius: 999px;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.2s;
}
.tag-pill:hover {
  background: var(--ds-accent, #42b883);
  color: #fff;
  transform: translateY(-1px);
}
.tag-count {
  font-size: 0.75em;
  opacity: 0.7;
  font-weight: 600;
}
</style>