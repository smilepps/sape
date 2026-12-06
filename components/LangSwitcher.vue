<template>
  <select class="lang-switch" :aria-label="ariaLabel" @change="onChange">
    <option
      v-for="lang in supportedLangs"
      :key="lang.code"
      :value="lang.code"
      :selected="lang.code === currentLang"
    >
      {{ lang.label }}
    </option>
  </select>
</template>

<script setup>
import { useLang } from '@/composables/useLang'

const props = defineProps({
  currentLang: { type: String, default: 'en' },
  ariaLabel: { type: String, default: 'Язык / Language' },
})

const { supportedLangs } = useLang()

const onChange = (event) => {
  const lang = event.target.value
  document.cookie = `lang=${lang};path=/;max-age=31536000;SameSite=Lax`

  if (props.currentLang !== lang) {
    window.location.reload()
  }
}
</script>

<style scoped>
.lang-switch {
  appearance: none;
  background: var(--ds-bg, #ffffff);
  border: 1px solid var(--ds-line, #e5e7eb);
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 13px;
  color: var(--ds-ink, #111827);
  cursor: pointer;
}
.lang-switch:focus {
  outline: 2px solid var(--ds-accent, #8b5cf6);
  outline-offset: 2px;
}
</style>
