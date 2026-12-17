<template>
  <CrudPage
    title="ผลการประเมิน (Overview)" subtitle="สรุปผลทุกบุคคล/แผนก — ส่งออก CSV ได้" item-name="ผล" resource="results"
    :headers="headers" :filters="filters" default-sort="id:asc" :can-create="false" :can-edit="false" :can-delete="false"
  >
    <template #toolbar>
      <v-btn color="success" variant="tonal" prepend-icon="mdi-file-excel" :loading="exporting" @click="exportCsv">Export CSV</v-btn>
    </template>
    <template #item.value="{ item }">
      <span v-if="item.indicator_type === 'yes_no'">{{ item.value_yes_no === 1 ? 'มี' : item.value_yes_no === 0 ? 'ไม่มี' : '-' }}</span>
      <span v-else>{{ item.score ?? '-' }}</span>
    </template>
    <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Results' })
const lk = useLookups()
const api = useApi()
const route = useRoute()
const toast = useToast()
await lk.load(['departments', 'periods'])
const headers = [
  { title: '#', key: 'id' }, { title: 'ครู', key: 'evaluatee_name' }, { title: 'แผนก', key: 'department_name', sortable: false },
  { title: 'ตัวชี้วัด', key: 'indicator_code' }, { title: 'ค่า', key: 'value', sortable: false }, { title: 'หลักฐาน', key: 'evidence_count', sortable: false },
  { title: 'กรรมการ', key: 'evaluator_name', sortable: false }, { title: 'สถานะ', key: 'status' },
]
const filters = [
  { key: 'period_id', label: 'รอบ', items: lk.periodItems },
  { key: 'department_id', label: 'แผนก', items: lk.departmentItems },
  { key: 'status', label: 'สถานะ', items: statusItems(['draft', 'submitted', 'locked']) },
]
const exporting = ref(false)
async function exportCsv() {
  exporting.value = true
  try {
    const { period_id, department_id, status } = route.query
    const blob = await api('/results/export.csv', { query: { period_id, department_id, status }, responseType: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'evaluation_results.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    exporting.value = false
  }
}
</script>
