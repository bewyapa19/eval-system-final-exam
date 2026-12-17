<template>
  <v-card width="420" class="pa-2" elevation="12">
    <v-card-item class="text-center">
      <v-icon size="48" color="primary">mdi-school</v-icon>
      <v-card-title class="text-h5 font-weight-bold mt-2">ระบบประเมินบุคลากร</v-card-title>
      <v-card-subtitle>เข้าสู่ระบบเพื่อใช้งาน</v-card-subtitle>
    </v-card-item>
    <v-card-text>
      <v-alert v-if="route.query.expired" type="warning" variant="tonal" density="compact" class="mb-3">เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่</v-alert>
      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3" data-testid="login-error">{{ error }}</v-alert>
      <v-form ref="formRef" v-model="valid" @submit.prevent="submit">
        <v-text-field v-model="email" label="อีเมล" type="email" prepend-inner-icon="mdi-email" :rules="[req('อีเมล'), emailRule]" autocomplete="username" name="email" />
        <v-text-field
          v-model="password" label="รหัสผ่าน" :type="show ? 'text' : 'password'" prepend-inner-icon="mdi-lock" name="password"
          :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'" :rules="[req('รหัสผ่าน')]" autocomplete="current-password" @click:append-inner="show = !show"
        />
        <v-btn type="submit" color="primary" size="large" block :loading="loading" :disabled="!valid || loading" data-testid="btn-login">เข้าสู่ระบบ</v-btn>
      </v-form>
      <div class="text-center mt-4 text-body-2">
        ยังไม่มีบัญชี? <NuxtLink to="/register" class="text-primary">สมัครสมาชิก</NuxtLink>
      </div>
      <v-expansion-panels class="mt-4" variant="accordion">
        <v-expansion-panel title="บัญชีทดลอง (รหัสผ่าน Passw0rd!)">
          <v-expansion-panel-text>
            <v-list density="compact">
              <v-list-item v-for="d in demo" :key="d.email" :title="d.email" :subtitle="d.role" @click="email = d.email; password = 'Passw0rd!'" />
            </v-list>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </v-card-text>
  </v-card>
</template>

<script setup>
definePageMeta({ layout: 'auth' })
const route = useRoute()
const api = useApi()
const auth = useAuth()
const email = ref('')
const password = ref('')
const show = ref(false)
const valid = ref(false)
const loading = ref(false)
const error = ref('')
const formRef = ref()
const req = (n) => (v) => !!v || `กรุณากรอก${n}`
const emailRule = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'รูปแบบอีเมลไม่ถูกต้อง'
const demo = [
  { email: 'admin@ccollege.ac.th', role: 'Admin' },
  { email: 'eva.it@ccollege.ac.th', role: 'Evaluator (กรรมการ)' },
  { email: 't.it01@ccollege.ac.th', role: 'Evaluatee (ครู)' },
]

async function submit() {
  if (!(await formRef.value.validate()).valid) return
  loading.value = true
  error.value = ''
  try {
    const res = await api('/auth/login', { method: 'POST', body: { email: email.value, password: password.value } })
    auth.setSession(res.token, res.user)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/'
    await navigateTo(redirect)
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>
