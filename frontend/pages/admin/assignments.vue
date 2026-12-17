<template>
  <CrudPage
    title="การมอบหมาย (Assignments)" subtitle="มอบหมายกรรมการ ↔ ครู ตามรอบ/แผนก (ห้ามซ้ำ: รอบ+กรรมการ+ครู)" item-name="การมอบหมาย"
    resource="assignments" :headers="headers" :fields="fields" :filters="filters" default-sort="id:asc" label-key="evaluatee_name"
  >
    <template #item.status="{ item }"><StatusChip :status="item.status" /></template>
    <template #item.evaluation_status="{ item }"><StatusChip :status="item.evaluation_status" /></template>
    <template #item.progress_percent="{ item }">
      <div style="min-width:110px">
        <v-progress-linear :model-value="item.progress_percent" color="success" height="6" rounded />
        <span class="text-caption">{{ item.submitted_count }}/{{ item.indicator_count }}</span>
      </div>
    </template>
  </CrudPage>
</template>

<script setup>
definePageMeta({ title: 'Assignments' })
const lk = useLookups()
await lk.load(['departments', 'periods', 'evaluators', 'evaluatees'])
const headers = [
  { title: '#', key: 'id' }, { title: 'รอบ', key: 'period_code' }, { title: 'กรรมการ', key: 'evaluator_name' },
  { title: 'ครูผู้ถูกประเมิน', key: 'evaluatee_name' }, { title: 'แผนก', key: 'department_name' },
  { title: 'ความคืบหน้า', key: 'progress_percent', sortable: false }, { title: 'ผลประเมิน', key: 'evaluation_status', sortable: false },
  { title: 'การมอบหมาย', key: 'status' },
]
const filters = [
  { key: 'period_id', label: 'รอบ', items: lk.periodItems },
  { key: 'department_id', label: 'แผนก', items: lk.departmentItems },
  { key: 'status', label: 'สถานะ', items: statusItems(['active', 'cancelled']) },
]
const fields = [
  { key: 'period_id', label: 'รอบการประเมิน', type: 'select', items: lk.periodItems, required: true, default: lk.activePeriod.value?.id },
  { key: 'evaluator_id', label: 'กรรมการ (Evaluator)', type: 'autocomplete', items: lk.evaluatorItems, required: true },
  { key: 'evaluatee_id', label: 'ครูผู้ถูกประเมิน (Evaluatee)', type: 'autocomplete', items: lk.evaluateeItems, required: true },
  { key: 'dept_id', label: 'แผนก (ว่าง = ใช้แผนกของครู)', type: 'select', items: lk.departmentItems },
  { key: 'status', label: 'สถานะ', type: 'select', items: statusItems(['active', 'cancelled']), default: 'active' },
]
</script>
