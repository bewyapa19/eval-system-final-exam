<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">อัปโหลดหลักฐาน (Evidence)</h1>
    <div class="text-body-2 text-medium-emphasis mb-4">แนบไฟล์ตามตัวชี้วัด — รองรับ PDF, PNG, JPG, DOCX, XLSX, PPTX ขนาดไม่เกิน 10 MB</div>
    <v-alert v-if="missing.length" type="warning" variant="tonal" class="mb-4" data-testid="missing-evidence">
      ตัวชี้วัดแบบ "มี/ไม่มี" ที่ยังไม่มีหลักฐาน {{ missing.length }} รายการ — กรรมการจะยืนยันผล "มี" ไม่ได้จนกว่าจะแนบไฟล์: {{ missing.map((m) => m.code).join(', ') }}
    </v-alert>
    <v-card>
      <v-data-table :headers="headers" :items="items" :loading="loading" items-per-page="20">
        <template #item.type="{ item }"><v-chip size="small" variant="tonal" :color="item.type === 'yes_no' ? 'info' : 'primary'">{{ item.type === 'yes_no' ? 'มี/ไม่มี' : 'คะแนน 1–4' }}</v-chip></template>
        <template #item.evidence_types="{ item }"><span class="text-caption">{{ item.evidence_types.map((e) => e.name_th.replace('หลักฐาน: ', '')).join(', ') }}</span></template>
        <template #item.files="{ item }">
          <EvidenceUpload :indicator="item" :files="files.filter((f) => f.indicator_id === item.id)" :disabled="locked(item)" @changed="loadFiles" />
        </template>
        <template #item.status="{ item }"><StatusChip v-if="statusOf(item)" :status="statusOf(item)" /><span v-else class="text-medium-emphasis">-</span></template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ title: 'Upload Evidence' })
const api = useApi()
const loading = ref(true)
const items = ref([])
const files = ref([])
const results = ref([])
const headers = [
  { title: 'หัวข้อ', key: 'topic_code' }, { title: 'รหัส', key: 'code' }, { title: 'ตัวชี้วัด', key: 'name_th' }, { title: 'ชนิด', key: 'type' },
  { title: 'หลักฐานที่ต้องแนบ', key: 'evidence_types', sortable: false }, { title: 'ไฟล์', key: 'files', sortable: false }, { title: 'สถานะผล', key: 'status', sortable: false },
]
const statusOf = (i) => results.value.find((r) => r.indicator_id === i.id)?.status
const locked = (i) => ['locked'].includes(statusOf(i))
const missing = computed(() => items.value.filter((i) => i.type === 'yes_no' && !files.value.some((f) => f.indicator_id === i.id)))
async function loadFiles() { files.value = (await api('/evidence', { query: { pageSize: 100 } })).data }
onMounted(async () => {
  try {
    const [ind, res] = await Promise.all([api('/indicators', { query: { pageSize: 100, active: 1 } }), api('/results', { query: { pageSize: 100 } })])
    items.value = ind.data
    results.value = res.data
    await loadFiles()
  } finally {
    loading.value = false
  }
})
</script>
