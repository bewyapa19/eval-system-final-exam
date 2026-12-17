<template>
  <div>
    <v-card class="mb-4" color="primary" variant="flat">
      <v-card-text class="d-flex flex-wrap align-center ga-4 text-white">
        <v-avatar color="white" size="56"><v-icon color="primary" size="32">mdi-account</v-icon></v-avatar>
        <div>
          <div class="text-h6">สวัสดี {{ user?.name_th }}</div>
          <div data-testid="home-role">
            บทบาท/สิทธิ์: <b>{{ ROLE_LABEL[role] }}</b> ({{ role }})
            <span v-if="summary?.period"> · รอบปัจจุบัน: {{ summary.period.name_th }}</span>
          </div>
        </div>
        <v-spacer />
        <v-btn variant="outlined" color="white" to="/reports/normalized" prepend-icon="mdi-chart-bar">รายงาน /60</v-btn>
        <v-btn variant="outlined" color="white" to="/system/health" prepend-icon="mdi-heart-pulse">System Health</v-btn>
      </v-card-text>
    </v-card>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <!-- ===== Admin ===== -->
    <template v-if="role === 'admin' && summary">
      <v-row>
        <v-col v-for="c in adminCards" :key="c.key" cols="12" sm="6" md="4" lg="2">
          <v-card :to="c.to" hover>
            <v-card-text>
              <v-icon :color="c.color" size="28">{{ c.icon }}</v-icon>
              <div class="text-h4 font-weight-bold mt-2" :data-testid="`count-${c.key}`">{{ summary.counts[c.key] }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ c.label }}</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
      <v-card class="mt-4" title="ความคืบหน้าการประเมินรายแผนก">
        <v-data-table :headers="progressHeaders" :items="progress" density="comfortable" hide-default-footer>
          <template #item.percent="{ item }">
            <div class="d-flex align-center ga-2" style="min-width:180px">
              <v-progress-linear :model-value="item.percent" color="success" height="8" rounded />
              <span class="text-no-wrap">{{ item.percent }}%</span>
            </div>
          </template>
        </v-data-table>
      </v-card>
    </template>

    <!-- ===== Evaluator ===== -->
    <template v-if="role === 'evaluator' && summary">
      <v-row>
        <v-col v-for="c in evaluatorCards" :key="c.key" cols="6" md="3">
          <v-card><v-card-text>
            <div class="text-h4 font-weight-bold" :class="`text-${c.color}`">{{ summary.counts[c.key] }}</div>
            <div class="text-body-2">{{ c.label }}</div>
          </v-card-text></v-card>
        </v-col>
      </v-row>
      <v-card class="mt-4">
        <v-card-title class="d-flex align-center">
          รายการมอบหมายที่ต้องประเมิน <v-spacer /><v-btn variant="text" color="primary" to="/evaluator/assignments">ดูทั้งหมด</v-btn>
        </v-card-title>
        <v-data-table :headers="asgHeaders" :items="assignments" density="comfortable" items-per-page="5" data-testid="my-assignments">
          <template #item.evaluation_status="{ item }"><StatusChip :status="item.evaluation_status" /></template>
          <template #item.progress_percent="{ item }">{{ item.submitted_count }}/{{ item.indicator_count }} ({{ item.progress_percent }}%)</template>
          <template #item.go="{ item }"><v-btn size="small" color="primary" variant="tonal" :to="`/evaluator/assignments/${item.id}`">ประเมิน</v-btn></template>
        </v-data-table>
      </v-card>
    </template>

    <!-- ===== Evaluatee ===== -->
    <template v-if="role === 'evaluatee' && summary">
      <v-row>
        <v-col cols="6" md="3"><v-card><v-card-text><div class="text-h4 font-weight-bold">{{ summary.counts.indicators }}</div>ตัวชี้วัดทั้งหมด</v-card-text></v-card></v-col>
        <v-col cols="6" md="3"><v-card><v-card-text><div class="text-h4 font-weight-bold text-info">{{ summary.counts.evidence_uploaded }}</div>หลักฐานที่อัปโหลด</v-card-text></v-card></v-col>
        <v-col cols="6" md="3"><v-card><v-card-text><div class="text-h4 font-weight-bold text-success">{{ summary.counts.results_submitted }}</div>ผลที่ยืนยันแล้ว</v-card-text></v-card></v-col>
        <v-col cols="6" md="3"><v-card><v-card-text><div class="text-h4 font-weight-bold text-warning">{{ summary.counts.results_draft }}</div>ผลฉบับร่าง</v-card-text></v-card></v-col>
      </v-row>
      <v-card class="mt-4" data-testid="my-evaluation">
        <v-card-title class="d-flex align-center">
          งานประเมินของฉัน + สถานะการแนบหลักฐาน <v-spacer />
          <v-btn variant="tonal" color="primary" to="/me/evidence" prepend-icon="mdi-upload">อัปโหลดหลักฐาน</v-btn>
        </v-card-title>
        <v-data-table :headers="meHeaders" :items="myRows" density="comfortable" items-per-page="10">
          <template #item.evidence="{ item }">
            <v-chip :color="item.evidence ? 'success' : 'grey'" size="small" variant="tonal">{{ item.evidence ? `แนบแล้ว ${item.evidence} ไฟล์` : 'ยังไม่แนบ' }}</v-chip>
          </template>
          <template #item.status="{ item }"><StatusChip v-if="item.status" :status="item.status" /><span v-else class="text-medium-emphasis">ยังไม่ประเมิน</span></template>
        </v-data-table>
      </v-card>
    </template>
  </div>
</template>

<script setup>
definePageMeta({ title: 'หน้าหลัก' })
const api = useApi()
const { user, role } = useAuth()
const summary = ref(null)
const progress = ref([])
const assignments = ref([])
const myRows = ref([])
const loading = ref(true)

const adminCards = [
  { key: 'users', label: 'ผู้ใช้', icon: 'mdi-account-multiple', color: 'primary', to: '/admin/users' },
  { key: 'topics', label: 'หัวข้อ', icon: 'mdi-format-list-group', color: 'indigo', to: '/admin/topics' },
  { key: 'indicators', label: 'ตัวชี้วัด', icon: 'mdi-target', color: 'teal', to: '/admin/indicators' },
  { key: 'periods', label: 'รอบการประเมิน', icon: 'mdi-calendar-range', color: 'orange', to: '/admin/periods' },
  { key: 'assignments', label: 'การมอบหมาย', icon: 'mdi-account-switch', color: 'deep-purple', to: '/admin/assignments' },
  { key: 'results_submitted', label: 'ผลที่ยืนยันแล้ว', icon: 'mdi-clipboard-check', color: 'success', to: '/admin/results' },
]
const evaluatorCards = [
  { key: 'assignments', label: 'งานที่ได้รับมอบหมาย', color: 'primary' },
  { key: 'draft', label: 'ผลฉบับร่าง (draft)', color: 'warning' },
  { key: 'submitted', label: 'ยืนยันแล้ว (submitted)', color: 'success' },
  { key: 'locked', label: 'ล็อกแล้ว (locked)', color: 'error' },
]
const progressHeaders = [
  { title: 'แผนก', key: 'department' }, { title: 'งานมอบหมาย', key: 'assignments' },
  { title: 'ยืนยันแล้ว', key: 'submitted' }, { title: 'ทั้งหมด', key: 'total' }, { title: '%', key: 'percent' },
]
const asgHeaders = [
  { title: 'ครูผู้ถูกประเมิน', key: 'evaluatee_name' }, { title: 'แผนก', key: 'department_name' }, { title: 'รอบ', key: 'period_code' },
  { title: 'ความคืบหน้า', key: 'progress_percent' }, { title: 'สถานะ', key: 'evaluation_status' }, { title: '', key: 'go', sortable: false },
]
const meHeaders = [
  { title: 'หัวข้อ', key: 'topic_code' }, { title: 'ตัวชี้วัด', key: 'name' }, { title: 'หลักฐาน', key: 'evidence' }, { title: 'สถานะผล', key: 'status' },
]

onMounted(async () => {
  try {
    summary.value = await api('/dashboard/summary')
    if (role.value === 'admin') progress.value = (await api('/reports/progress')).data
    if (role.value === 'evaluator') assignments.value = (await api('/assignments', { query: { pageSize: 50, status: 'active' } })).data
    if (role.value === 'evaluatee') {
      const [ind, ev, res] = await Promise.all([
        api('/indicators', { query: { pageSize: 100, active: 1 } }),
        api('/evidence', { query: { pageSize: 100 } }),
        api('/results', { query: { pageSize: 100 } }),
      ])
      myRows.value = ind.data.map((i) => ({
        topic_code: i.topic_code, name: `${i.code} ${i.name_th}`,
        evidence: ev.data.filter((e) => e.indicator_id === i.id).length,
        status: res.data.find((r) => r.indicator_id === i.id)?.status,
      }))
    }
  } finally {
    loading.value = false
  }
})
</script>
