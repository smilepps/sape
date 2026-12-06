import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  devtools: { enabled: false },

  css: ['@/assets/css/main.css'],

  runtimeConfig: {
    public: {
      apiBase: '',
    },
  },

  nitro: {
    devProxy: {
      '/api/sape': {
        target: 'http://php-fpm:9000',
        changeOrigin: true,
      },
    },
    allowedHosts: true,
  },

  compatibilityDate: '2026-12-02',
})
