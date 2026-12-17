<template>
  <CrudPage
    title="ตัวชี้วัด (Indicators)" subtitle="ตัวชี้วัดต่อหัวข้อ ชนิด score_1_4 / yes_no และชนิดหลักฐานที่ต้องแนบ" item-name="ตัวชี้วัด"
    resource="indicators" :headers="headers" :fields="fields" :filters="filters" default-sort="id:asc"
  >
    <template #item.type="{ item }"><v-chip size="small" :color="item.type === 'yes_no' ? 'info' : 'primary'" variant="tonal">{{ TYPES[item.type] }}</v-chip></template>
    <template #item.evidence_types="{ item }">
      <span class="text-caption">{{ item.evidence_types.map((e) => e.code).join(', ') || '-' }}</span>
    </template>
    <template #item.active="{ item }"><StatusChip :status="item.active ? 'active' : 'disabled'" /></template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Indicators' })
const lk = useLookups()
await lk.load(['topics', 'evidenceTypes'])
const TYPES = { score_1_4: 'คะแนน 1–4', yes_no: 'มี/ไม่มี' }
const typeItems = Object.entries(TYPES).map(([value, title]) => ({ value, title }))
const headers = [
  { title: 'รหัส', key: 'code' }, { title: 'ชื่อตัวชี้วัด', key: 'name_th' }, { title: 'หัวข้อ', key: 'topic_code' },
  { title: 'ชนิด', key: 'type' }, { title: 'น้ำหนัก', key: 'weight' }, { title: 'หลักฐาน', key: 'evidence_types', sortable: false },
  { title: 'สถานะ', key: 'active', sortable: false },
]
const filters = [
  { key: 'topic_id', label: 'หัวข้อ', items: lk.topicItems },
  { key: 'type', label: 'ชนิด', items: typeItems },
]
const fields = [
  { key: 'topic_id', label: 'หัวข้อ', type: 'select', items: lk.topicItems, required: true },
  { key: 'code', label: 'รหัสตัวชี้วัด', required: true, maxLength: 40, pattern: [/^[A-Za-z0-9._-]+$/, 'ใช้ได้เฉพาะ A-Z 0-9 . _ -'], cols: 6 },
  { key: 'type', label: 'ชนิด', type: 'select', items: typeItems, required: true, default: 'score_1_4', cols: 6 },
  { key: 'name_th', label: 'ชื่อตัวชี้วัด', required: true, maxLength: 255 },
  { key: 'description', label: 'คำอธิบาย', type: 'textarea', maxLength: 2000 },
  { key: 'weight', label: 'น้ำหนัก', type: 'number', min: 0, max: 100, default: 1, cols: 4 },
  { key: 'min_score', label: 'คะแนนต่ำสุด', type: 'number', min: 0, max: 10, default: 1, cols: 4 },
  { key: 'max_score', label: 'คะแนนสูงสุด', type: 'number', min: 1, max: 10, default: 4, cols: 4,
    rules: [] },
  { key: 'evidence_type_ids', label: 'ชนิดหลักฐาน (indicator_evidence)', type: 'multiselect', items: lk.evidenceTypeItems,
    fromItem: (i) => i.evidence_types.map((e) => e.id) },
  { key: 'active', label: 'เปิดใช้งาน', type: 'switch' },
]
</script>
