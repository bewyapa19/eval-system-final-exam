<template>
  <CrudPage
    :title="title" :subtitle="subtitle" resource="history" :headers="headers" :filters="filters" default-sort="created_at:desc"
    :can-create="false" :can-edit="false" :can-delete="false"
  >
    <template #item.action="{ item }"><v-chip size="small" :color="ACTION[item.action]?.color" variant="tonal">{{ ACTION[item.action]?.label || item.action }}</v-chip></template>
    <template #item.value="{ item }">{{ item.score ?? (item.value_yes_no === 1 ? 'มี' : item.value_yes_no === 0 ? 'ไม่มี' : '') }}{{ item.detail || '' }}</template>
    <template #item.status="{ item }"><StatusChip v-if="item.status" :status="item.status" /></template>
    <template #item.created_at="{ item }">{{ fmtDate(item.created_at) }}</template>
  </CrudPage>
</template>
<script setup>
const props = defineProps({ title: String, subtitle: String, mode: { type: String, default: 'evaluator' } })
const lk = useLookups()
await lk.load(['periods'])
const ACTION = {
  create: { label: 'สร้างผล', color: 'info' }, update: { label: 'แก้ไขคะแนน', color: 'warning' }, submit: { label: 'ยืนยันผล', color: 'success' },
  lock: { label: 'ล็อก', color: 'error' }, unlock: { label: 'ปลดล็อก', color: 'grey' }, upload: { label: 'แนบหลักฐาน', color: 'primary' },
}
const headers = props.mode === 'evaluatee'
  ? [{ title: 'เวลา', key: 'created_at' }, { title: 'การกระทำ', key: 'action', sortable: false }, { title: 'ตัวชี้วัด', key: 'indicator_code', sortable: false },
      { title: 'ชื่อตัวชี้วัด', key: 'indicator_name', sortable: false }, { title: 'รายละเอียด', key: 'value', sortable: false }, { title: 'สถานะ', key: 'status', sortable: false }]
  : [{ title: 'เวลา', key: 'created_at' }, { title: 'การกระทำ', key: 'action' }, { title: 'ครู', key: 'evaluatee_name', sortable: false },
      { title: 'ตัวชี้วัด', key: 'indicator_code', sortable: false }, { title: 'ค่า', key: 'value', sortable: false },
      { title: 'สถานะ', key: 'status', sortable: false }, ...(props.mode === 'admin' ? [{ title: 'ผู้ทำรายการ', key: 'actor_name', sortable: false }] : [])]
const filters = [
  { key: 'period_id', label: 'รอบ', items: lk.periodItems },
  ...(props.mode !== 'evaluatee' ? [{ key: 'action', label: 'การกระทำ', items: ['create', 'update', 'submit', 'lock', 'unlock'].map((v) => ({ value: v, title: ACTION[v].label })) }] : []),
]
</script>
