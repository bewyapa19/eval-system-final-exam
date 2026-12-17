import { createVuetify } from 'vuetify'

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    theme: {
      defaultTheme: 'light',
      themes: {
        light: { colors: { primary: '#1e5aa8', secondary: '#5c6b7a', success: '#2e7d32', warning: '#ed8b00', error: '#c62828', info: '#0277bd' } },
      },
    },
    defaults: {
      VTextField: { variant: 'outlined', density: 'comfortable' },
      VSelect: { variant: 'outlined', density: 'comfortable' },
      VAutocomplete: { variant: 'outlined', density: 'comfortable' },
      VTextarea: { variant: 'outlined', density: 'comfortable' },
      VFileInput: { variant: 'outlined', density: 'comfortable' },
      VCard: { rounded: 'lg' },
      VBtn: { rounded: 'lg' },
    },
  })
  nuxtApp.vueApp.use(vuetify)
})
