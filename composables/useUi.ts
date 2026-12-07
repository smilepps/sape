import { computed } from 'vue'
import { useNuxtApp } from '#app'

/**
 * Общие подписи интерфейса. Проект работает только на русском языке:
 * понятие зон и переключения языков удалено.
 */
export const UI_LABELS: Record<string, string> = {
  navAria: 'Основная навигация',
  home: 'Главная',
  about: 'О проекте',
  author: 'Автор',
  faq: 'Вопросы',
  contacts: 'Контакты',
  privacy: 'Конфиденциальность',
  catalog: 'Каталог',
  themeToggle: 'Тема',
  support: 'Поддержка',
  aboutTitle: 'О проекте',
  authorTitle: 'Об авторе',
  authorFallback: 'Редакция проекта',
  catalogTitle: 'Все статьи',
  catalogEmpty: 'Пока нет ни одной статьи.',
  contactsTitle: 'Контакты',
  contactsText: 'Контактная информация будет добавлена.',
  faqTitle: 'Частые вопросы',
  faqText: 'Часто задаваемые вопросы будут добавлены.',
  privacyTitle: 'Конфиденциальность',
  privacyText: 'Политика конфиденциальности будет добавлена.',
  pageTitle: 'Страница',
  readMore: 'Читать статью',
  backHome: 'На главную',
  topicsTitle: 'Темы',
  featureTitle: 'Редакционный подход',
  articlesTitle: 'Свежие статьи',
  articlesWord: 'Статьи',
  howTitle: 'Как это работает',
  allArticles: 'Все статьи',
  noteTitle: 'Важно знать',
  like: 'Нравится',
  liked: 'Понравилось',
}

export function useUi() {
  const nuxtApp = useNuxtApp()
  const site = computed<any>(() => nuxtApp.$site || null)

  return { site, lang: computed(() => 'ru'), ui: computed(() => UI_LABELS) }
}