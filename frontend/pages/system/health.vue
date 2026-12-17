<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5 font-weight-bold">สถานะระบบ (System Health)</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-refresh" :loading="loading" @click="check">ตรวจ 6 ครั้ง</v-btn>
    </div>
    <div class="text-body-2 text-medium-emphasis mb-4">เรียก <code>/api/system/health</code> ซ้ำหลายครั้งเพื่อดูว่า Nginx กระจายโหลดไปยัง API หลาย instance (ดูคอลัมน์ instance)</div>
    <v-card>
      <v-data-table :headers="headers" :items="checks" hide-default-footer data-testid="health-table">
        <template #item.status="{ item }"><v-chip :color="item.status === 'ok' ? 'success' : 'error'" size="small">{{ item.status }}</v-chip></template>
      </v-data-table>
      <v-card-text>Instance ที่ตอบ: <v-chip v-for="i in instances" :key="i" class="mr-1" size="small" color="primary" variant="tonal">{{ i }}</v-chip></v-card-text>
    </v-card>
  </div>
</template>
<script setup>
definePageMeta({ title: 'System Health' })
const api = useApi()
const checks = ref([])
const loading = ref(false)
const headers = [
  { title: '#', key: 'n' }, { title: 'status', key: 'status' }, { title: 'db', key: 'db' }, { title: 'instance', key: 'instance' },
  { title: 'db latency (ms)', key: 'db_latency_ms' }, { title: 'uptime (s)', key: 'uptime_s' }, { title: 'time', key: 'time' },
]
const instances = computed(() => [...new Set(checks.value.map((c) => c.instance))])
async function check() {
  loading.value = true
  const out = []
  for (let n = 1; n <= 6; n++) {
    try { out.push({ n, ...(await api('/system/health')) }) } catch (e) { out.push({ n, status: 'error', db: '-', instance: apiErrorMessage(e) }) }
  }
  checks.value = out
  loading.value = false
}
onMounted(check)
</script>
