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
    allowedHosts: [
      'xn---24-5cdkt0dfvpe9b.xn--p1ai',
      'авто-центр24.рф',
      'localhost',
      '127.0.0.1',
      '0.0.0.0',
    ],
    host: false,
  },

  compatibilityDate: '2026-12-02',
})
