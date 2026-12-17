<template>
  <v-card width="480" class="pa-2" elevation="12">
    <v-card-item>
      <v-card-title class="text-h5 font-weight-bold">สมัครสมาชิก</v-card-title>
      <v-card-subtitle>บัญชีใหม่จะได้บทบาท "ครูผู้ถูกประเมิน" — Admin ปรับบทบาทได้ภายหลัง</v-card-subtitle>
    </v-card-item>
    <v-card-text>
      <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3">{{ error }}</v-alert>
      <v-form ref="formRef" v-model="valid" @submit.prevent="submit">
        <v-text-field v-model="f.name_th" label="ชื่อ-นามสกุล *" :rules="[req, (v) => (v || '').length <= 100 || 'ไม่เกิน 100 ตัวอักษร']" counter="100" name="name_th" />
        <v-text-field v-model="f.email" label="อีเมล *" type="email" :rules="[req, (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'รูปแบบอีเมลไม่ถูกต้อง']" name="email" />
        <v-autocomplete v-model="f.department_id" :items="departments" label="แผนก *" :rules="[req]" name="department_id" />
        <v-text-field
          v-model="f.password" label="รหัสผ่าน *" type="password" name="password"
          :rules="[req, (v) => (v || '').length >= 8 || 'อย่างน้อย 8 ตัวอักษร', (v) => /^(?=.*[A-Za-z])(?=.*\d)/.test(v) || 'ต้องมีตัวอักษรและตัวเลข']"
        />
        <v-text-field v-model="f.confirm" label="ยืนยันรหัสผ่าน *" type="password" :rules="[req, (v) => v === f.password || 'รหัสผ่านไม่ตรงกัน']" name="confirm" />
        <v-btn type="submit" color="primary" size="large" block :loading="loading" :disabled="!valid || loading">สมัครสมาชิก</v-btn>
      </v-form>
      <div class="text-center mt-4 text-body-2"><NuxtLink to="/login" class="text-primary">กลับไปหน้าเข้าสู่ระบบ</NuxtLink></div>
    </v-card-text>
  </v-card>
</template>

<script setup>
definePageMeta({ layout: 'auth' })
const api = useApi()
const toast = useToast()
const f = reactive({ name_th: '', email: '', department_id: null, password: '', confirm: '' })
const valid = ref(false)
const loading = ref(false)
const error = ref('')
const formRef = ref()
const departments = ref([])
const req = (v) => (v !== null && v !== '' && v !== undefined) || 'จำเป็นต้องกรอก'

onMounted(async () => {
  departments.value = (await api('/departments')).data.map((d) => ({ title: d.name_th, value: d.id }))
})

async function submit() {
  if (!(await formRef.value.validate()).valid) return
  loading.value = true
  error.value = ''
  try {
    const { confirm, ...body } = f
    await api('/auth/register', { method: 'POST', body })
    toast.success('สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ')
    await navigateTo('/login')
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>
