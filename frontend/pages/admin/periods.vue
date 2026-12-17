<template>
  <CrudPage
    ref="crud" title="รอบการประเมิน (Periods)" subtitle="ปิดรอบ = ล็อกผลทั้งหมดของรอบ (locked)" item-name="รอบ" resource="periods"
    :headers="headers" :fields="fields" :filters="filters" default-sort="start_date:desc"
  >
    <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
    <template #row-actions="{ item, reload }">
      <v-btn v-if="item.status === 'active'" size="small" variant="tonal" color="error" prepend-icon="mdi-lock" @click="act(item, 'close', reload)">ปิดรอบ</v-btn>
      <v-btn v-else size="small" variant="tonal" color="success" prepend-icon="mdi-lock-open" @click="act(item, 'reopen', reload)">เปิดรอบ</v-btn>
    </template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Periods' })
const api = useApi()
const toast = useToast()
const headers = [
  { title: 'รหัส', key: 'code' }, { title: 'ชื่อรอบ', key: 'name_th' }, { title: 'ปี พ.ศ.', key: 'buddhist_year' },
  { title: 'เริ่ม', key: 'start_date' }, { title: 'สิ้นสุด', key: 'end_date' }, { title: 'สถานะ', key: 'status' },
]
const filters = [{ key: 'status', label: 'สถานะ', items: statusItems(['active', 'closed']) }]
const fields = [
  { key: 'code', label: 'รหัสรอบ', required: true, maxLength: 30, pattern: [/^[A-Za-z0-9._-]+$/, 'ใช้ได้เฉพาะ A-Z 0-9 . _ -'], cols: 6 },
  { key: 'buddhist_year', label: 'ปี พ.ศ.', type: 'number', required: true, min: 2500, max: 2700, cols: 6 },
  { key: 'name_th', label: 'ชื่อรอบ', required: true, maxLength: 255 },
  { key: 'start_date', label: 'วันเริ่ม', type: 'date', required: true, cols: 6 },
  { key: 'end_date', label: 'วันสิ้นสุด', type: 'date', required: true, cols: 6 },
]

async function act(item, action, reload) {
  try {
    const res = await api(`/periods/${item.id}/${action}`, { method: 'PATCH' })
    toast.success(action === 'close' ? `ปิดรอบแล้ว ล็อกผล ${res.locked_results} รายการ` : 'เปิดรอบอีกครั้งแล้ว')
    reload()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}
</script>
