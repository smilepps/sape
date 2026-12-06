<template>
  <div class="page-container">
    <h1 class="page-title">{{ ui.aboutTitle }}</h1>
    <div class="page-content">
      <p v-if="site?.description">{{ site.description }}</p>
      <p v-if="site?.tagline" class="page-muted">{{ site.tagline }}</p>

      <ul v-if="categories.length" class="about-topics">
        <li v-for="category in categories" :key="category.id || category.label">
          <a :href="`/category/${encodeURIComponent(category.id || category.label)}`">
            {{ category.label }}
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useUi } from '@/composables/useUi'

const { site, ui } = useUi()
const categories = computed(() => site.value?.categories || [])
</script>

<style scoped>
.page-muted {
  color: var(--ds-muted);
}
.about-topics {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 22px;
  padding-left: 18px;
}
.about-topics a {
  color: var(--ds-accent);
}
</style>
