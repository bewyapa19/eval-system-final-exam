<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">ผลการประเมินของฉัน</h1>
    <div class="text-body-2 text-medium-emphasis mb-4">หัวข้อ/ตัวชี้วัด สถานะผล (draft/submitted/locked) และคะแนนที่ได้รับ</div>
    <v-row class="mb-2">
      <v-col v-for="t in topicScores" :key="t.code" cols="6" md="2">
        <v-card><v-card-text class="text-center"><div class="text-caption">{{ t.code }}</div><div class="text-h6 font-weight-bold">{{ t.value }}</div><div class="text-caption">/ {{ t.weight }}</div></v-card-text></v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card color="primary"><v-card-text class="text-center text-white"><div>คะแนนรวม (เฉพาะผลที่ยืนยันแล้ว)</div><div class="text-h4 font-weight-bold" data-testid="my-total">{{ report?.total ?? 0 }} / 60</div></v-card-text></v-card>
      </v-col>
    </v-row>
    <v-card>
      <v-card-text class="d-flex flex-wrap ga-3 pb-0">
        <v-select v-model="status" :items="[{ title: 'ทั้งหมด', value: null }, ...statusItems(['draft', 'submitted', 'locked'])]" label="กรองสถานะ" hide-details style="max-width:260px" />
        <v-btn variant="tonal" color="primary" to="/me/evidence" prepend-icon="mdi-upload">อัปโหลดหลักฐาน</v-btn>
      </v-card-text>
      <v-data-table :headers="headers" :items="filtered" :loading="loading" items-per-page="20" group-by-disabled>
        <template #item.value="{ item }">
          <span v-if="!item.status" class="text-medium-emphasis">-</span>
          <span v-else-if="item.type === 'yes_no'">{{ item.value_yes_no ? 'มี' : 'ไม่มี' }}</span>
          <span v-else>{{ item.score }} / 4</span>
        </template>
        <template #item.evidence="{ item }"><v-chip size="small" :color="item.evidence ? 'success' : 'grey'" variant="tonal">{{ item.evidence }} ไฟล์</v-chip></template>
        <template #item.status="{ item }"><StatusChip v-if="item.status" :status="item.status" /><span v-else class="text-medium-emphasis">ยังไม่ประเมิน</span></template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ title: 'My Evaluation' })
const api = useApi()
const loading = ref(true)
const rowsData = ref([])
const report = ref(null)
const topics = ref([])
const status = ref(null)
const headers = [
  { title: 'หัวข้อ', key: 'topic_code' }, { title: 'รหัส', key: 'code' }, { title: 'ตัวชี้วัด', key: 'name_th' }, { title: 'ผล', key: 'value', sortable: false },
  { title: 'หลักฐาน', key: 'evidence' }, { title: 'หมายเหตุกรรมการ', key: 'notes', sortable: false }, { title: 'สถานะ', key: 'status' },
]
const filtered = computed(() => (status.value ? rowsData.value.filter((r) => r.status === status.value) : rowsData.value))
const topicScores = computed(() => topics.value.map((t) => ({ code: t.code, weight: t.weight, value: report.value?.[t.code] ?? 0 })))

onMounted(async () => {
  try {
    const [ind, res, ev, rep, top] = await Promise.all([
      api('/indicators', { query: { pageSize: 100, active: 1 } }), api('/results', { query: { pageSize: 100 } }),
      api('/evidence', { query: { pageSize: 100 } }), api('/reports/normalized'), api('/topics', { query: { pageSize: 100, sort: 'code:asc' } }),
    ])
    topics.value = top.data
    report.value = rep.data[0]
    rowsData.value = ind.data.map((i) => {
      const r = res.data.find((x) => x.indicator_id === i.id) || {}
      return { ...i, score: r.score, value_yes_no: r.value_yes_no, notes: r.notes, status: r.status, evidence: ev.data.filter((e) => e.indicator_id === i.id).length }
    })
  } finally {
    loading.value = false
  }
})
</script>
