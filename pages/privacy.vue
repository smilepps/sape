<template>
  <div class="page-container">
    <h1 class="page-title">{{ ui.privacyTitle }}</h1>
    <div class="page-content">
      <p>{{ ui.privacyText }}</p>
    </div>
  </div>
</template>

<script setup>
import { useUi } from '@/composables/useUi'

const { ui } = useUi()
</script>
