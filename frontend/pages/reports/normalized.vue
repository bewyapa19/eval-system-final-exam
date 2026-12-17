<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold">รายงานคะแนน Normalized /60</h1>
        <div class="text-body-2 text-medium-emphasis">A5-1 (15) · A5-2 (21) · A5-3 (15) · A5-4 (9) — นับเฉพาะผลที่ยืนยันแล้ว</div>
      </div>
      <v-spacer />
      <v-btn variant="tonal" prepend-icon="mdi-printer" class="no-print" @click="print">พิมพ์</v-btn>
    </div>
    <v-card>
      <v-card-text class="d-flex flex-wrap ga-3 no-print">
        <v-select v-model="periodId" :items="lk.periodItems()" label="รอบการประเมิน" hide-details style="max-width:320px" data-testid="report-period" />
        <v-select v-if="role !== 'evaluatee'" v-model="deptId" :items="lk.departmentItems()" label="แผนก" clearable hide-details style="max-width:280px" data-testid="report-dept" />
        <v-switch v-model="includeDraft" label="รวมผลฉบับร่าง" color="warning" hide-details inset />
      </v-card-text>
      <v-data-table :headers="headers" :items="rows" :loading="loading" items-per-page="25" data-testid="report-table">
        <template v-for="t in topicCodes" #[`item.${t}`]="{ item }" :key="t">{{ item[t].toFixed(2) }}</template>
        <template #item.total="{ item }"><b :class="item.total >= 36 ? 'text-success' : 'text-error'">{{ item.total.toFixed(2) }}</b></template>
        <template #item.progress="{ item }">{{ item.indicators_evaluated }}/{{ item.indicators_total }}</template>
      </v-data-table>
      <v-card-text class="text-caption">สูตร: {{ formula }}</v-card-text>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ title: 'Normalized /60' })
const api = useApi()
const route = useRoute()
const router = useRouter()
const { role } = useAuth()
const toast = useToast()
const lk = useLookups()
await lk.load(['periods', 'departments'])
const periodId = ref(Number(route.query.period_id) || lk.activePeriod.value?.id)
const deptId = ref(route.query.department_id ? Number(route.query.department_id) : null)
const includeDraft = ref(route.query.include_draft === '1')
const rows = ref([])
const formula = ref('')
const loading = ref(false)
const topicCodes = ['A5-1', 'A5-2', 'A5-3', 'A5-4']
const headers = [
  { title: 'ครู', key: 'evaluatee_name' }, { title: 'แผนก', key: 'department_name' },
  ...topicCodes.map((t) => ({ title: t, key: t, align: 'end' })), { title: 'รวม /60', key: 'total', align: 'end' }, { title: 'ประเมินแล้ว', key: 'progress', sortable: false },
]
const print = () => window.print()
async function load() {
  loading.value = true
  const query = { period_id: periodId.value, ...(deptId.value && { department_id: deptId.value }), ...(includeDraft.value && { include_draft: 1 }) }
  router.replace({ query })
  try {
    const res = await api('/reports/normalized', { query })
    rows.value = res.data
    formula.value = res.formula
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}
watch([periodId, deptId, includeDraft], load)
onMounted(load)
</script>
