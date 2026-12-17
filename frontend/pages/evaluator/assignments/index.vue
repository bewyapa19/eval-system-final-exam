<template>
  <CrudPage
    title="งานที่ต้องประเมิน (My Assignments)" subtitle="เลือกครูเพื่อกรอกคะแนนตามตัวชี้วัด" resource="assignments" :headers="headers" :filters="filters"
    default-sort="id:asc" :can-create="false" :can-edit="false" :can-delete="false"
  >
    <template #item.evaluation_status="{ item }"><StatusChip :status="item.evaluation_status" /></template>
    <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
    <template #item.progress_percent="{ item }">
      <div style="min-width:120px">
        <v-progress-linear :model-value="item.progress_percent" color="success" height="6" rounded />
        <span class="text-caption">{{ item.submitted_count }}/{{ item.indicator_count }} ยืนยันแล้ว · ร่าง {{ item.draft_count }}</span>
      </div>
    </template>
    <template #row-actions="{ item }">
      <v-btn size="small" color="primary" variant="flat" :to="`/evaluator/assignments/${item.id}`" prepend-icon="mdi-pencil-box" :data-testid="`go-${item.id}`">ประเมิน</v-btn>
    </template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'My Assignments' })
const lk = useLookups()
await lk.load(['departments', 'periods'])
const headers = [
  { title: '#', key: 'id' }, { title: 'ครูผู้ถูกประเมิน', key: 'evaluatee_name' }, { title: 'แผนก', key: 'department_name' },
  { title: 'รอบ', key: 'period_code' }, { title: 'ความคืบหน้า', key: 'progress_percent', sortable: false },
  { title: 'สถานะผล', key: 'evaluation_status', sortable: false }, { title: 'การมอบหมาย', key: 'status' },
]
const filters = [
  { key: 'period_id', label: 'รอบ', items: lk.periodItems },
  { key: 'department_id', label: 'แผนก', items: lk.departmentItems },
  { key: 'status', label: 'สถานะการมอบหมาย', items: statusItems(['active', 'cancelled']) },
]
</script>
