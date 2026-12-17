import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

// SPA (ssr: false) — build เป็นไฟล์ static แล้วให้ Nginx เสิร์ฟ, เรียก API ผ่าน /api
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  ssr: false,
  devtools: { enabled: false },
  app: {
    head: {
      title: 'ระบบประเมินบุคลากร',
      htmlAttrs: { lang: 'th' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },
  css: ['vuetify/styles', '@mdi/font/css/materialdesignicons.css', '~/assets/css/main.css'],
  build: { transpile: ['vuetify'] },
  modules: [
    '@nuxtjs/tailwindcss',
    (_options, nuxt) => {
      nuxt.hooks.hook('vite:extendConfig', (config) => {
        config.plugins!.push(vuetify({ autoImport: true }))
      })
    },
  ],
  vite: { vue: { template: { transformAssetUrls } } },
  runtimeConfig: { public: { apiBase: '/api', maxUploadMb: 10 } },
  // ตอนพัฒนา (npm run dev) ส่งต่อ /api ไปยัง backend ที่พอร์ต 7000
  nitro: { devProxy: { '/api': { target: process.env.API_PROXY || 'http://localhost:7000/api', changeOrigin: true } } },
})
