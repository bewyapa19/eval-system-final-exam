<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">ความคืบหน้าการประเมิน (Progress)</h1>
    <div class="text-body-2 text-medium-emphasis mb-4">% = ผลที่ยืนยันแล้ว ÷ (งานที่มอบหมาย × ตัวชี้วัด) × 100</div>
    <v-card>
      <v-card-text><v-select v-model="periodId" :items="lk.periodItems()" label="รอบการประเมิน" hide-details style="max-width:320px" /></v-card-text>
      <v-data-table :headers="headers" :items="rows" :loading="loading" hide-default-footer data-testid="progress-table">
        <template #item.percent="{ item }">
          <div class="d-flex align-center ga-2" style="min-width:220px">
            <v-progress-linear :model-value="item.percent" :color="item.percent >= 100 ? 'success' : 'primary'" height="10" rounded />
            <span class="text-no-wrap">{{ item.percent.toFixed(2) }}%</span>
          </div>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ title: 'Progress' })
const api = useApi()
const route = useRoute()
const router = useRouter()
const lk = useLookups()
await lk.load(['periods'])
const periodId = ref(Number(route.query.period_id) || lk.activePeriod.value?.id)
const rows = ref([])
const loading = ref(false)
const headers = [
  { title: 'แผนก', key: 'department' }, { title: 'งานมอบหมาย', key: 'assignments', align: 'end' },
  { title: 'ยืนยันแล้ว (submitted)', key: 'submitted', align: 'end' }, { title: 'ทั้งหมด (total)', key: 'total', align: 'end' }, { title: 'ร้อยละ', key: 'percent' },
]
async function load() {
  loading.value = true
  router.replace({ query: { period_id: periodId.value } })
  try { rows.value = (await api('/reports/progress', { query: { period_id: periodId.value } })).data } finally { loading.value = false }
}
watch(periodId, load)
onMounted(load)
</script>
