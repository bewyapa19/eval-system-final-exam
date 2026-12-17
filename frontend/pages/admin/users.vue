<template>
  <CrudPage
    title="จัดการผู้ใช้ (Users)" subtitle="ค้นหา/กรอง ตั้งบทบาท และผูกแผนก" item-name="ผู้ใช้" resource="users"
    :headers="headers" :fields="fields" :filters="filters" default-sort="id:asc"
  >
    <template #item.role="{ item }"><v-chip size="small" :color="roleColor[item.role]" variant="tonal">{{ ROLE_LABEL[item.role] }}</v-chip></template>
    <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Users' })
const lk = useLookups()
await lk.load(['departments'])
const roleColor = { admin: 'deep-purple', evaluator: 'primary', evaluatee: 'teal' }
const roles = Object.entries(ROLE_LABEL).map(([value, title]) => ({ value, title }))
const headers = [
  { title: '#', key: 'id' }, { title: 'ชื่อ', key: 'name_th' }, { title: 'อีเมล', key: 'email' },
  { title: 'บทบาท', key: 'role' }, { title: 'แผนก', key: 'department_name' }, { title: 'สถานะ', key: 'status' },
]
const filters = [
  { key: 'role', label: 'บทบาท', items: roles },
  { key: 'department_id', label: 'แผนก', items: lk.departmentItems },
  { key: 'status', label: 'สถานะ', items: statusItems(['active', 'disabled']) },
]
const fields = [
  { key: 'name_th', label: 'ชื่อ-นามสกุล', required: true, maxLength: 100, minLength: 2 },
  { key: 'email', label: 'อีเมล', type: 'email', required: true, maxLength: 255 },
  { key: 'password', label: 'รหัสผ่าน (เว้นว่างถ้าไม่เปลี่ยน)', type: 'password', required: true, minLength: 8, maxLength: 72,
    pattern: [/^(?=.*[A-Za-z])(?=.*\d)/, 'ต้องมีตัวอักษรและตัวเลข'] },
  { key: 'role', label: 'บทบาท', type: 'select', items: roles, required: true, default: 'evaluatee', cols: 6 },
  { key: 'status', label: 'สถานะ', type: 'select', items: statusItems(['active', 'disabled']), default: 'active', cols: 6 },
  { key: 'department_id', label: 'แผนก', type: 'select', items: lk.departmentItems },
]
</script>
