<template>
  <div class="page-container">
    <h1 class="page-title">{{ ui.authorTitle }}</h1>
    <div class="page-content">
      <p class="author-name">{{ site?.author?.name || site?.brand || ui.authorFallback }}</p>
      <p class="author-role">{{ site?.author?.role || ui.authorFallback }}</p>
      <p v-if="site?.description" class="author-bio">{{ site.description }}</p>
    </div>
  </div>
</template>

<script setup>
import { useUi } from '@/composables/useUi'

const { site, ui } = useUi()
</script>

<style scoped>
.author-name {
  font-weight: 600;
  font-size: 18px;
  margin-bottom: 4px;
}
.author-role {
  color: var(--ds-accent);
  margin-top: 0;
}
.author-bio {
  color: var(--ds-muted);
}
</style>
