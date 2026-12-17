<template>
  <v-dialog v-model="open" max-width="560">
    <template #activator="{ props: a }">
      <v-btn v-bind="a" size="small" variant="tonal" :color="files.length ? 'success' : 'grey'" prepend-icon="mdi-paperclip" :disabled="disabled && !files.length" :data-testid="`evidence-${indicator.id}`">
        {{ files.length }} ไฟล์
      </v-btn>
    </template>
    <v-card :title="`หลักฐาน: ${indicator.code} ${indicator.name_th}`">
      <v-card-text>
        <v-list v-if="files.length" density="compact" class="mb-3" data-testid="file-list">
          <v-list-item v-for="f in files" :key="f.id" :title="f.file_name" :subtitle="`${fmtSize(f.size_bytes)} · ${f.uploaded_by_name} · ${fmtDate(f.created_at)}`" prepend-icon="mdi-file-document">
            <template #append>
              <v-btn icon="mdi-download" size="small" variant="text" @click="download(f)" />
              <v-btn v-if="!disabled" icon="mdi-delete" size="small" variant="text" color="error" @click="remove(f)" />
            </template>
          </v-list-item>
        </v-list>
        <div v-else class="text-medium-emphasis mb-3">ยังไม่มีไฟล์หลักฐาน</div>
        <template v-if="!disabled">
          <v-file-input
            v-model="file" :accept="ACCEPT" label="เลือกไฟล์ (PDF/PNG/JPG/DOCX/XLSX/PPTX ≤ 10MB)" prepend-icon="mdi-upload"
            :rules="[fileRule]" show-size :error-messages="fileError" data-testid="file-input" @update:model-value="fileError = ''"
          />
          <v-alert v-if="ruleMessage" type="warning" variant="tonal" density="compact" data-testid="file-blocked">{{ ruleMessage }} — ไฟล์นี้จะไม่ถูกส่งไปยังเซิร์ฟเวอร์</v-alert>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="open = false">ปิด</v-btn>
        <v-btn v-if="!disabled" color="primary" variant="flat" :loading="uploading" :disabled="!picked || ruleMessage !== '' || uploading" data-testid="btn-upload" @click="upload">อัปโหลด</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
const props = defineProps({
  indicator: { type: Object, required: true },
  files: { type: Array, default: () => [] },
  evaluateeId: { type: Number, default: null },
  periodId: { type: Number, default: null },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['changed'])
const api = useApi()
const toast = useToast()
const { public: cfg } = useRuntimeConfig()
const open = ref(false)
const file = ref(null)
const fileError = ref('')
const uploading = ref(false)
const picked = computed(() => (Array.isArray(file.value) ? file.value[0] : file.value))
const fileRule = (v) => { const f = Array.isArray(v) ? v[0] : v; return !f || checkFile(f, cfg.maxUploadMb) }
const ruleMessage = computed(() => { const r = picked.value ? checkFile(picked.value, cfg.maxUploadMb) : true; return r === true ? '' : r })

async function upload() {
  if (ruleMessage.value) return // บล็อกฝั่ง client: ไม่ส่งต่อไป API
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', picked.value)
    fd.append('indicator_id', props.indicator.id)
    if (props.periodId) fd.append('period_id', props.periodId)
    if (props.evaluateeId) fd.append('evaluatee_id', props.evaluateeId)
    await api('/evidence', { method: 'POST', body: fd })
    toast.success('อัปโหลดหลักฐานเรียบร้อย')
    file.value = null
    emit('changed')
  } catch (e) {
    fileError.value = apiErrorMessage(e)
    toast.error(fileError.value)
  } finally {
    uploading.value = false
  }
}
async function download(f) {
  try {
    const blob = await api(`/evidence/${f.id}/download`, { responseType: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = f.file_name
    a.click()
    URL.revokeObjectURL(a.href)
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}
async function remove(f) {
  if (!window.confirm(`ลบไฟล์ ${f.file_name} ?`)) return
  try {
    await api(`/evidence/${f.id}`, { method: 'DELETE' })
    toast.success('ลบไฟล์แล้ว')
    emit('changed')
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}
</script>
