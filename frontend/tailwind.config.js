/** Tailwind ใช้คู่กับ Vuetify — ปิด preflight เพื่อไม่ให้ทับสไตล์ของ Vuetify */
module.exports = {
  content: ['./components/**/*.vue', './layouts/**/*.vue', './pages/**/*.vue', './app.vue'],
  corePlugins: { preflight: false },
  theme: { extend: {} },
}
