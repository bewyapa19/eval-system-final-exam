<template>
  <CrudPage
    title="หัวข้อการประเมิน (Topics)" subtitle="หัวข้อ A5-1..A5-4 น้ำหนักรวม 60 คะแนน (15/21/15/9)" item-name="หัวข้อ" resource="topics"
    :headers="headers" :fields="fields" :filters="filters" default-sort="code:asc" label-key="title_th" @loaded="onLoaded"
  >
    <template #toolbar><v-chip :color="sum === 60 ? 'success' : 'warning'" variant="tonal">น้ำหนักรวม (หน้านี้): {{ sum }}</v-chip></template>
    <template #item.active="{ item }"><StatusChip :status="item.active ? 'active' : 'disabled'" /></template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Topics' })
const sum = ref(0)
const onLoaded = (res) => { sum.value = res.data.filter((t) => t.active).reduce((s, t) => s + Number(t.weight), 0) }
const headers = [
  { title: 'รหัส', key: 'code' }, { title: 'ชื่อหัวข้อ', key: 'title_th' }, { title: 'น้ำหนัก', key: 'weight' },
  { title: 'จำนวนตัวชี้วัด', key: 'indicator_count', sortable: false }, { title: 'สถานะ', key: 'active', sortable: false },
]
const filters = [{ key: 'active', label: 'สถานะ', items: [{ title: 'ใช้งาน', value: 1 }, { title: 'ปิดใช้งาน', value: 0 }] }]
const fields = [
  { key: 'code', label: 'รหัส (เช่น A5-1)', required: true, maxLength: 30, pattern: [/^[A-Za-z0-9._-]+$/, 'ใช้ได้เฉพาะ A-Z 0-9 . _ -'], cols: 6 },
  { key: 'weight', label: 'น้ำหนัก (คะแนน)', type: 'number', required: true, min: 0, max: 100, cols: 6 },
  { key: 'title_th', label: 'ชื่อหัวข้อ', required: true, maxLength: 255 },
  { key: 'description', label: 'คำอธิบาย', type: 'textarea', maxLength: 2000 },
  { key: 'active', label: 'เปิดใช้งาน', type: 'switch' },
]
</script>
