<template>
  <div class="like-widget">
    <button
      class="like-btn"
      :class="{ liked: hasLiked }"
      @click="toggleLike"
      :aria-label="likedLabel"
    >
      <span class="like-icon">{{ hasLiked ? '❤️' : '🤍' }}</span>
      <span class="like-count">{{ likes }}</span>
    </button>
    <div class="tag-list" v-if="tags.length">
      <span
        v-for="tag in tags"
        :key="tag"
        class="tag-chip"
        @click="$emit('tag-click', tag)"
      >{{ tag }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import { useUi } from '@/composables/useUi'

const props = defineProps({
  slug: { type: String, required: true },
  tags: { type: Array, default: () => [] },
})
defineEmits(['tag-click'])

const nuxtApp = useNuxtApp()
const site = computed(() => nuxtApp.$site || null)
const { ui } = useUi()

const likes = ref(0)
const hasLiked = ref(false)
const likedLabel = computed(() => hasLiked.value ? (ui.value?.liked || 'Liked') : (ui.value?.like || 'Like'))

function getLikedKey() {
  return `liked_${site.value?.domain || 'default'}_${props.slug}`
}

onMounted(async () => {
  hasLiked.value = localStorage.getItem(getLikedKey()) === 'true'
  try {
    const res = await $fetch('/api/likes', { query: { slug: props.slug } })
    likes.value = res.likes || 0
  } catch {}
})

async function toggleLike() {
  const action = hasLiked.value ? 'unlike' : 'like'
  try {
    const res = await $fetch('/api/likes', { method: 'POST', body: { slug: props.slug, action } })
    likes.value = res.likes || 0
    hasLiked.value = !hasLiked.value
    localStorage.setItem(getLikedKey(), String(hasLiked.value))
  } catch {}
}
</script>

<style scoped>
.like-widget {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 24px 28px;
  flex-wrap: wrap;
}
.like-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--ds-paper, #fff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: var(--ds-radius, 8px);
  cursor: pointer;
  font-size: 14px;
  color: var(--ds-ink, #111827);
  transition: all 0.2s;
}
.like-btn:hover {
  border-color: var(--ds-accent, #42b883);
  transform: scale(1.03);
}
.like-btn.liked {
  background: var(--ds-accent-soft, #dcfce7);
  border-color: var(--ds-accent, #42b883);
}
.like-icon {
  font-size: 18px;
}
.like-count {
  font-weight: 600;
}
.tag-list {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.tag-chip {
  display: inline-block;
  padding: 4px 12px;
  background: var(--ds-accent-soft, #dcfce7);
  color: var(--ds-accent, #42b883);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}
.tag-chip:hover {
  background: var(--ds-accent, #42b883);
  color: #fff;
}
</style>