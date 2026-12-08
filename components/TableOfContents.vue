<template>
  <section v-if="tocItems.length" class="toc-section">
    <div class="toc-wrapper">
      <h2 class="toc-title">{{ title }}</h2>
      <nav class="toc-nav">
        <ul class="toc-list">
          <li
            v-for="(item, idx) in tocItems"
            :key="idx"
            class="toc-item"
          >
            <a
              :href="`#${item.id}`"
              :class="{ active: activeItem === item.id }"
              @click.prevent="scrollTo(item.id)"
            >
              {{ item.text }}
            </a>
          </li>
        </ul>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const props = defineProps({
  sections: { type: Array, default: () => [] },
  title: { type: String, default: 'Содержание' },
})

const tocItems = computed(() => {
  return props.sections
    .filter((s) => s.heading)
    .map((s, idx) => ({
      id: `h-${idx}`,
      text: s.heading,
    }))
})

const activeItem = ref('')

function scrollTo(id) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeItem.value = id
  }
}

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeItem.value = entry.target.id
        }
      })
    },
    { threshold: 0.3, rootMargin: '-20% 0% -60% 0%' }
  )

  tocItems.value.forEach((item) => {
    const el = document.getElementById(item.id)
    if (el) observer.observe(el)
  })
})
</script>