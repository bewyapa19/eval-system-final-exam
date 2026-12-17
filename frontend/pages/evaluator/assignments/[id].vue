<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/evaluator/assignments" class="mb-2 no-print">กลับ</v-btn>
    <v-progress-linear v-if="loading" indeterminate color="primary" />

    <template v-if="asg">
      <v-card class="mb-4">
        <v-card-text class="d-flex flex-wrap align-center ga-4">
          <div>
            <div class="text-h6">{{ asg.evaluatee_name }}</div>
            <div class="text-body-2 text-medium-emphasis">{{ asg.department_name }} · {{ asg.period_name }} · กรรมการ: {{ asg.evaluator_name }}</div>
          </div>
          <v-spacer />
          <div class="text-center">
            <div class="text-h5 font-weight-bold text-primary" data-testid="live-total">{{ preview.total }}</div>
            <div class="text-caption">คะแนนประมาณการ /60</div>
          </div>
          <StatusChip :status="asg.evaluation_status" data-testid="asg-status" />
        </v-card-text>
        <v-alert v-if="readOnly" type="info" variant="tonal" class="mx-4 mb-4" density="compact">
          {{ asg.period_status !== 'active' ? 'รอบการประเมินปิดแล้ว — ผลถูกล็อก ดูได้อย่างเดียว' : 'การมอบหมายถูกยกเลิก — ดูได้อย่างเดียว' }}
        </v-alert>
      </v-card>

      <v-alert v-if="blockers.length" type="warning" variant="tonal" class="mb-4" data-testid="evidence-warning">
        ตัวชี้วัดต่อไปนี้ตอบ "มี" แต่ยังไม่มีไฟล์หลักฐาน — ต้องแนบก่อนยืนยันผล: <b>{{ blockers.map((b) => b.code).join(', ') }}</b>
      </v-alert>

      <v-form ref="formRef" v-model="valid">
        <v-card v-for="t in topics" :key="t.id" class="mb-4">
          <v-card-title class="d-flex align-center text-subtitle-1 font-weight-bold">
            {{ t.code }} {{ t.title_th }}
            <v-spacer />
            <v-chip size="small" variant="tonal" color="primary">{{ preview[t.code] ?? 0 }} / {{ t.weight }}</v-chip>
          </v-card-title>
          <v-table density="comfortable">
            <thead>
              <tr><th style="width:28%">ตัวชี้วัด</th><th style="width:20%">คะแนน/ผล</th><th>หมายเหตุ</th><th style="width:110px">หลักฐาน</th><th style="width:170px">สถานะ</th></tr>
            </thead>
            <tbody>
              <tr v-for="ind in t.indicators" :key="ind.id" :data-testid="`row-${ind.code}`">
                <td>
                  <div class="font-weight-medium">{{ ind.code }}</div>
                  <div class="text-caption">{{ ind.name_th }}</div>
                </td>
                <td class="py-2">
                  <v-text-field
                    v-if="ind.type === 'score_1_4'" v-model="rows[ind.id].score" type="number" :min="ind.min_score" :max="ind.max_score"
                    :label="`${ind.min_score}–${ind.max_score}`" density="compact" hide-details="auto" :disabled="!editable(ind)"
                    :rules="[scoreRule(ind)]" :name="`score-${ind.code}`" @update:model-value="dirty(ind)"
                  />
                  <v-select
                    v-else v-model="rows[ind.id].value_yes_no" :items="YESNO" label="มี/ไม่มี" density="compact" hide-details="auto"
                    :disabled="!editable(ind)" :rules="[yesNoRule]" :name="`yn-${ind.code}`" @update:model-value="dirty(ind)"
                  />
                </td>
                <td class="py-2">
                  <v-text-field v-model="rows[ind.id].notes" density="compact" hide-details="auto" placeholder="หมายเหตุ" :disabled="!editable(ind)"
                    :rules="[(v) => !v || v.length <= 500 || 'ไม่เกิน 500 ตัวอักษร']" @update:model-value="dirty(ind)" />
                </td>
                <td>
                  <EvidenceUpload :indicator="ind" :files="filesOf(ind)" :evaluatee-id="asg.evaluatee_id" :period-id="asg.period_id" :disabled="!editable(ind)" @changed="loadEvidence" />
                </td>
                <td>
                  <StatusChip v-if="rows[ind.id].status" :status="rows[ind.id].status" />
                  <v-chip v-else size="small" variant="outlined">ยังไม่กรอก</v-chip>
                  <v-icon v-if="rows[ind.id].dirty" color="warning" size="small" class="ml-1" title="ยังไม่บันทึก">mdi-circle-medium</v-icon>
                </td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
      </v-form>

      <v-card v-if="!readOnly" class="position-sticky no-print" style="bottom:12px;z-index:2" elevation="6">
        <v-card-text class="d-flex flex-wrap align-center ga-3">
          <span class="text-body-2">กรอกแล้ว {{ filledCount }}/{{ indicators.length }} · ยังไม่บันทึก {{ dirtyCount }} รายการ</span>
          <v-spacer />
          <v-btn variant="tonal" color="primary" prepend-icon="mdi-content-save" :loading="busy === 'save'" :disabled="!!busy || !valid || !dirtyCount" data-testid="btn-save-draft" @click="saveAll()">
            บันทึกร่าง
          </v-btn>
          <v-btn color="success" variant="flat" prepend-icon="mdi-check-all" :loading="busy === 'submit'" :disabled="!!busy || !valid || !submittableCount" data-testid="btn-submit" @click="submitAll">
            ยืนยันผล ({{ submittableCount }})
          </v-btn>
        </v-card-text>
      </v-card>
    </template>
  </div>
</template>

<script setup>
definePageMeta({ title: 'กรอกผลการประเมิน' })
const route = useRoute()
const api = useApi()
const toast = useToast()
const YESNO = [{ title: 'มี (1)', value: 1 }, { title: 'ไม่มี (0)', value: 0 }]

const loading = ref(true)
const busy = ref('')
const valid = ref(true)
const formRef = ref()
const asg = ref(null)
const indicators = ref([])
const topicsRaw = ref([])
const evidence = ref([])
const rows = reactive({})

const readOnly = computed(() => asg.value && (asg.value.period_status !== 'active' || asg.value.status !== 'active'))
const topics = computed(() => topicsRaw.value.map((t) => ({ ...t, indicators: indicators.value.filter((i) => i.topic_id === t.id) })).filter((t) => t.indicators.length))
const editable = (ind) => !readOnly.value && rows[ind.id]?.status !== 'locked'
const filesOf = (ind) => evidence.value.filter((e) => e.indicator_id === ind.id)

const scoreRule = (ind) => (v) => {
  if (v === '' || v === null || v === undefined) return true
  const n = Number(v)
  return (Number.isInteger(n) && n >= ind.min_score && n <= ind.max_score) || `ต้องเป็นจำนวนเต็ม ${ind.min_score}–${ind.max_score}`
}
const yesNoRule = (v) => v === null || v === undefined || [0, 1].includes(v) || 'เลือก มี หรือ ไม่มี'
const hasValue = (ind) => (ind.type === 'yes_no' ? [0, 1].includes(rows[ind.id].value_yes_no) : rows[ind.id].score !== '' && rows[ind.id].score !== null && rows[ind.id].score !== undefined)
const dirty = (ind) => { rows[ind.id].dirty = true }
const dirtyCount = computed(() => indicators.value.filter((i) => rows[i.id]?.dirty && hasValue(i)).length)
const filledCount = computed(() => indicators.value.filter((i) => rows[i.id] && hasValue(i)).length)
const blockers = computed(() => indicators.value.filter((i) => i.type === 'yes_no' && rows[i.id]?.value_yes_no === 1 && !filesOf(i).length && rows[i.id].status !== 'locked'))
const submittableCount = computed(() => indicators.value.filter((i) => rows[i.id] && hasValue(i) && rows[i.id].status !== 'submitted' && rows[i.id].status !== 'locked').length + 0)

// คะแนนประมาณการแบบสด (สูตรเดียวกับ API: r=(score-1)/3, yes_no=0/1)
const preview = computed(() => {
  const out = { total: 0 }
  for (const t of topics.value) {
    const wSum = t.indicators.reduce((s, i) => s + Number(i.weight), 0)
    const acc = t.indicators.reduce((s, i) => {
      const row = rows[i.id]
      if (!row || !hasValue(i)) return s
      const r = i.type === 'yes_no' ? Number(row.value_yes_no) : Math.min(1, Math.max(0, (Number(row.score) - i.min_score) / (i.max_score - i.min_score)))
      return s + Number(i.weight) * (Number.isFinite(r) ? r : 0)
    }, 0)
    const sc = wSum ? (Number(t.weight) * acc) / wSum : 0
    out[t.code] = Math.round(sc * 100) / 100
    out.total += sc
  }
  out.total = Math.round(out.total * 100) / 100
  return out
})

async function loadEvidence() {
  evidence.value = (await api('/evidence', { query: { evaluatee_id: asg.value.evaluatee_id, period_id: asg.value.period_id, pageSize: 100 } })).data
}
async function loadAll() {
  loading.value = true
  try {
    const id = route.params.id
    const [a, ind, top, res] = await Promise.all([
      api(`/assignments/${id}`),
      api('/indicators', { query: { pageSize: 100, active: 1, sort: 'id:asc' } }),
      api('/topics', { query: { pageSize: 100, active: 1, sort: 'code:asc' } }),
      api('/results', { query: { assignment_id: id, pageSize: 100 } }),
    ])
    asg.value = a
    indicators.value = ind.data
    topicsRaw.value = top.data
    for (const i of ind.data) {
      const r = res.data.find((x) => x.indicator_id === i.id)
      rows[i.id] = { id: r?.id, score: r?.score ?? null, value_yes_no: r?.value_yes_no ?? null, notes: r?.notes ?? '', status: r?.status ?? null, dirty: false }
    }
    await loadEvidence()
  } catch (e) {
    toast.error(apiErrorMessage(e))
    if (e?.response?.status === 403) navigateTo({ path: '/403', query: { from: route.fullPath } })
  } finally {
    loading.value = false
  }
}

async function saveRow(ind) {
  const row = rows[ind.id]
  const body = { assignment_id: asg.value.id, indicator_id: ind.id, notes: row.notes || null }
  if (ind.type === 'yes_no') body.value_yes_no = row.value_yes_no
  else body.score = Number(row.score)
  const saved = await api('/results', { method: 'POST', body })
  Object.assign(row, { id: saved.id, status: saved.status, dirty: false })
}

async function saveAll(quiet = false) {
  if (!(await formRef.value.validate()).valid) return false
  busy.value = busy.value || 'save'
  const targets = indicators.value.filter((i) => rows[i.id].dirty && hasValue(i))
  const errors = []
  for (const ind of targets) {
    try { await saveRow(ind) } catch (e) { errors.push(`${ind.code}: ${apiErrorMessage(e)}`) }
  }
  if (busy.value === 'save') busy.value = ''
  if (errors.length) { toast.error(errors.join(' | ')); return false }
  if (!quiet) toast.success(`บันทึกร่าง ${targets.length} รายการเรียบร้อย`)
  await refreshAsg()
  return true
}

async function submitAll() {
  busy.value = 'submit'
  try {
    if (!(await saveAll(true))) return
    const targets = indicators.value.filter((i) => rows[i.id].id && hasValue(i) && rows[i.id].status === 'draft')
    const errors = []
    for (const ind of targets) {
      try {
        const r = await api(`/results/${rows[ind.id].id}`, { method: 'PATCH', body: { status: 'submitted' } })
        rows[ind.id].status = r.status
      } catch (e) {
        errors.push(`${ind.code}: ${apiErrorMessage(e)}`)
      }
    }
    if (errors.length) toast.error(`ยืนยันไม่สำเร็จ ${errors.length} รายการ — ${errors.join(' | ')}`)
    else toast.success(`ยืนยันผล ${targets.length} รายการเรียบร้อย`)
    await refreshAsg()
  } finally {
    busy.value = ''
  }
}
async function refreshAsg() { asg.value = await api(`/assignments/${asg.value.id}`) }

onMounted(loadAll)
onBeforeRouteLeave(() => (dirtyCount.value ? window.confirm('มีข้อมูลที่ยังไม่บันทึก ต้องการออกจากหน้านี้หรือไม่?') : true))
</script>
