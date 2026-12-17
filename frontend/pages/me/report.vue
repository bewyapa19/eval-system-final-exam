<template>
  <div>
    <div class="d-flex align-center mb-4 no-print">
      <h1 class="text-h5 font-weight-bold">รายงานผลการประเมินส่วนบุคคล</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-printer" @click="print">พิมพ์ / บันทึก PDF</v-btn>
    </div>
    <v-card class="pa-6" v-if="row">
      <div class="text-center mb-4">
        <div class="text-h6 font-weight-bold">แบบรายงานผลการประเมินบุคลากร</div>
        <div>{{ period?.name_th }}</div>
      </div>
      <p><b>ชื่อ:</b> {{ row.evaluatee_name }} &nbsp; <b>แผนก:</b> {{ row.department_name }}</p>
      <v-table class="my-4" density="compact">
        <thead><tr><th>หัวข้อ</th><th>ชื่อหัวข้อ</th><th class="text-right">คะแนนเต็ม</th><th class="text-right">คะแนนที่ได้</th></tr></thead>
        <tbody>
          <tr v-for="t in topics" :key="t.code"><td>{{ t.code }}</td><td>{{ t.title_th }}</td><td class="text-right">{{ t.weight }}</td><td class="text-right">{{ row[t.code] }}</td></tr>
          <tr class="font-weight-bold"><td colspan="2">รวม</td><td class="text-right">{{ row.max_total }}</td><td class="text-right">{{ row.total }}</td></tr>
        </tbody>
      </v-table>
      <div class="text-subtitle-2 mb-2">รายละเอียดรายตัวชี้วัด</div>
      <v-table density="compact">
        <thead><tr><th>รหัส</th><th>ตัวชี้วัด</th><th>ผล</th><th>สถานะ</th></tr></thead>
        <tbody>
          <tr v-for="r in details" :key="r.id"><td>{{ r.code }}</td><td>{{ r.name_th }}</td><td>{{ r.text }}</td><td>{{ r.status || '-' }}</td></tr>
        </tbody>
      </v-table>
      <div class="text-caption mt-4">วิธีคำนวณ: คะแนน 1–4 → r=(score−1)/3, มี/ไม่มี → 1/0; คะแนนหัวข้อ = น้ำหนัก × ค่าเฉลี่ยถ่วงน้ำหนัก r · พิมพ์เมื่อ {{ new Date().toLocaleString('th-TH') }}</div>
    </v-card>
  </div>
</template>

<script setup>
definePageMeta({ title: 'Personal Report' })
const api = useApi()
const row = ref(null)
const topics = ref([])
const details = ref([])
const period = ref(null)
const print = () => window.print()
onMounted(async () => {
  const [rep, top, ind, res, per] = await Promise.all([
    api('/reports/normalized'), api('/topics', { query: { pageSize: 100, sort: 'code:asc', active: 1 } }),
    api('/indicators', { query: { pageSize: 100, active: 1 } }), api('/results', { query: { pageSize: 100 } }),
    api('/periods', { query: { status: 'active', pageSize: 1, sort: 'start_date:desc' } }),
  ])
  row.value = rep.data[0] || null
  topics.value = top.data
  period.value = per.data[0]
  details.value = ind.data.map((i) => {
    const r = res.data.find((x) => x.indicator_id === i.id)
    const text = !r ? '-' : i.type === 'yes_no' ? (r.value_yes_no ? 'มี' : 'ไม่มี') : `${r.score}/4`
    return { id: i.id, code: i.code, name_th: i.name_th, text, status: r?.status }
  })
})
</script>
