<template>
  <div class="site-page">
    <p v-if="page.kicker" class="site-page__kicker">{{ page.kicker }}</p>
    <h1 class="site-page__title">{{ pageTitle }}</h1>
    <p v-if="page.subtitle" class="site-page__subtitle">{{ page.subtitle }}</p>
    <p v-if="page.intro" class="site-page__intro">{{ page.intro }}</p>

    <section v-if="bio.length" class="site-page__bio">
      <p v-for="(para, index) in bio" :key="index">{{ para }}</p>
    </section>

    <section
      v-for="(section, index) in sections"
      :key="index"
      class="site-page__section"
    >
      <h2 v-if="section.heading">{{ section.heading }}</h2>
      <p v-for="(para, pIndex) in section.paragraphs || []" :key="pIndex">{{ para }}</p>
      <ul v-if="section.items && section.items.length" class="site-page__list">
        <li v-for="(item, iIndex) in section.items" :key="iIndex">
          <template v-if="typeof item === 'string'">{{ item }}</template>
          <template v-else>
            <strong v-if="item.label">{{ item.label }}</strong>
            <span v-if="item.text"> — {{ item.text }}</span>
          </template>
        </li>
      </ul>
    </section>

    <section v-if="contactRows.length" class="site-page__contacts">
      <dl>
        <template v-for="row in contactRows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </template>
      </dl>
    </section>

    <p v-if="page.updated" class="site-page__updated">Обновлено: {{ page.updated }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  page: { type: Object, required: true },
  title: { type: String, default: '' },
})

const pageTitle = computed(() => props.title || props.page.title || '')
const bio = computed(() => (Array.isArray(props.page.bio) ? props.page.bio : []))
const sections = computed(() => (Array.isArray(props.page.sections) ? props.page.sections : []))

const CONTACT_LABELS = {
  email: 'Электронная почта',
  address: 'Почтовый адрес',
  hours: 'Время ответа',
  note: 'Примечание',
  disclosure: 'Раскрытие информации',
}

const contactRows = computed(() => {
  const contacts = props.page.contacts
  if (!contacts || typeof contacts !== 'object') return []
  const rows = []
  for (const [key, value] of Object.entries(contacts)) {
    if (!value) continue
    rows.push({ label: CONTACT_LABELS[key] || key, value: String(value) })
  }
  return rows
})
</script>

<style scoped>
.site-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 48px 24px 72px;
  color: var(--ds-ink, #111827);
}

.site-page__kicker {
  margin: 0 0 12px;
  color: var(--ds-accent, #2563eb);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.site-page__title {
  margin: 0 0 16px;
  font-family: var(--ds-display, inherit);
  font-size: clamp(28px, 5vw, 44px);
  line-height: 1.12;
  letter-spacing: -0.02em;
  font-weight: 800;
}

.site-page__subtitle {
  margin: 0 0 20px;
  color: var(--ds-muted, #6b7280);
  font-size: 17px;
  line-height: 1.55;
}

.site-page__intro {
  margin: 0 0 32px;
  font-size: 18px;
  line-height: 1.65;
}

.site-page__bio p,
.site-page__section p {
  font-size: 16px;
  line-height: 1.7;
  margin: 0 0 14px;
}

.site-page__section {
  margin-top: 36px;
}

.site-page__section h2 {
  margin: 0 0 12px;
  font-size: 21px;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.site-page__list {
  margin: 0 0 14px;
  padding-left: 20px;
  font-size: 16px;
  line-height: 1.7;
}

.site-page__list li {
  margin-bottom: 6px;
}

.site-page__contacts dl {
  display: grid;
  grid-template-columns: minmax(120px, max-content) 1fr;
  gap: 8px 20px;
  margin: 0;
}

.site-page__contacts dt {
  color: var(--ds-muted, #6b7280);
  font-size: 14px;
}

.site-page__contacts dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.6;
}

.site-page__updated {
  margin-top: 40px;
  color: var(--ds-muted, #6b7280);
  font-size: 13px;
}

@media (max-width: 640px) {
  .site-page {
    padding: 32px 18px 56px;
  }
}
</style>