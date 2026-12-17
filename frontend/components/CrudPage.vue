<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold">{{ title }}</h1>
        <div v-if="subtitle" class="text-body-2 text-medium-emphasis">{{ subtitle }}</div>
      </div>
      <v-spacer />
      <slot name="toolbar" />
      <v-btn v-if="canCreate" color="primary" prepend-icon="mdi-plus" data-testid="btn-create" @click="openForm()">เพิ่ม{{ itemName }}</v-btn>
    </div>

    <v-card>
      <v-card-text class="d-flex flex-wrap ga-3 pb-0">
        <v-text-field
          v-model="search" prepend-inner-icon="mdi-magnify" label="ค้นหา" clearable hide-details
          style="min-width:240px;max-width:360px" data-testid="search"
        />
        <v-autocomplete
          v-for="f in filters" :key="f.key" v-model="filterValues[f.key]" :items="resolveItems(f)" :label="f.label"
          clearable hide-details style="min-width:200px;max-width:260px" :data-testid="`filter-${f.key}`"
        />
      </v-card-text>

      <v-data-table-server
        v-model:items-per-page="pageSize" v-model:page="page" v-model:sort-by="sortBy"
        :headers="tableHeaders" :items="items" :items-length="total" :loading="loading"
        :items-per-page-options="[5, 10, 20, 50]" item-value="id" class="mt-2" data-testid="table"
        loading-text="กำลังโหลด..." no-data-text="ไม่พบข้อมูล" must-sort
      >
        <template v-for="(_, name) in passSlots" #[name]="scope">
          <slot :name="name" v-bind="scope" />
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end ga-1">
            <slot name="row-actions" :item="item" :reload="load" />
            <v-btn v-if="canEdit" icon="mdi-pencil" size="small" variant="text" color="primary" title="แก้ไข" @click="openForm(item)" />
            <v-btn v-if="canDelete" icon="mdi-delete" size="small" variant="text" color="error" title="ลบ" @click="askDelete(item)" />
          </div>
        </template>
        <template #bottom>
          <div class="d-flex align-center px-4 pb-2 text-caption text-medium-emphasis" data-testid="meta">
            ทั้งหมด {{ total }} รายการ · หน้า {{ page }} / {{ Math.max(1, Math.ceil(total / pageSize)) }}
          </div>
          <v-data-table-footer :items-per-page-options="[5, 10, 20, 50]" />
        </template>
      </v-data-table-server>
    </v-card>

    <!-- ฟอร์มเพิ่ม/แก้ไข -->
    <v-dialog v-model="dialog" max-width="640" persistent>
      <v-card :title="editing ? `แก้ไข${itemName}` : `เพิ่ม${itemName}`">
        <v-form ref="formRef" v-model="valid" @submit.prevent="save">
          <v-card-text>
            <v-alert v-if="formError" type="error" variant="tonal" class="mb-4" closable data-testid="form-error" @click:close="formError = ''">
              {{ formError }}
            </v-alert>
            <v-row dense>
              <v-col v-for="f in visibleFields" :key="f.key" :cols="12" :md="f.cols || 12">
                <v-switch v-if="f.type === 'switch'" v-model="form[f.key]" :label="f.label" color="primary" hide-details inset />
                <v-autocomplete
                  v-else-if="['select', 'autocomplete', 'multiselect'].includes(f.type)"
                  v-model="form[f.key]" :items="resolveItems(f)" :label="label(f)" :rules="rulesFor(f)" :multiple="f.type === 'multiselect'"
                  :chips="f.type === 'multiselect'" :closable-chips="f.type === 'multiselect'" :hint="f.hint" persistent-hint :name="f.key"
                />
                <v-textarea v-else-if="f.type === 'textarea'" v-model="form[f.key]" :label="label(f)" :rules="rulesFor(f)" rows="2" auto-grow :counter="f.maxLength" :name="f.key" />
                <v-text-field
                  v-else v-model="form[f.key]" :label="label(f)" :type="inputType(f)" :rules="rulesFor(f)" :hint="f.hint" persistent-hint
                  :counter="f.maxLength" :maxlength="f.maxLength ? f.maxLength + 5 : undefined" :name="f.key" :min="f.min" :max="f.max"
                />
              </v-col>
            </v-row>
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" :disabled="saving" @click="dialog = false">ยกเลิก</v-btn>
            <v-btn type="submit" color="primary" variant="flat" :loading="saving" :disabled="!valid || saving" data-testid="btn-save">บันทึก</v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <!-- ยืนยันการลบ -->
    <v-dialog v-model="confirm.show" max-width="420">
      <v-card title="ยืนยันการลบ">
        <v-card-text>ต้องการลบ <b>{{ confirm.label }}</b> ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="confirm.show = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" :loading="confirm.loading" data-testid="btn-confirm-delete" @click="doDelete">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  itemName: { type: String, default: '' },
  resource: { type: String, required: true },
  headers: { type: Array, required: true },
  fields: { type: Array, default: () => [] },
  filters: { type: Array, default: () => [] },
  defaultSort: { type: String, default: 'id:asc' },
  canCreate: { type: Boolean, default: true },
  canEdit: { type: Boolean, default: true },
  canDelete: { type: Boolean, default: true },
  labelKey: { type: String, default: 'name_th' },
  toPayload: { type: Function, default: null },
})
const emit = defineEmits(['saved', 'loaded'])

const api = useApi()
const toast = useToast()
const route = useRoute()
const router = useRouter()
const slots = useSlots()
const passSlots = computed(() => Object.fromEntries(Object.entries(slots).filter(([k]) => k.startsWith('item.') && k !== 'item.actions')))

const hasActions = computed(() => props.canEdit || props.canDelete || slots['row-actions'])
const tableHeaders = computed(() => [...props.headers, ...(hasActions.value ? [{ title: '', key: 'actions', sortable: false, align: 'end' }] : [])])

// ---------- state ที่ผูกกับ URL query (refresh/กลับหน้าแล้วตัวกรองยังอยู่) ----------
const qv = route.query
const [sKey, sOrder] = String(qv.sort || props.defaultSort).split(':')
const search = ref(qv.q || '')
const page = ref(Number(qv.page) || 1)
const pageSize = ref(Number(qv.pageSize) || 10)
const sortBy = ref([{ key: sKey, order: sOrder || 'asc' }])
const filterValues = reactive(Object.fromEntries(props.filters.map((f) => [f.key, qv[f.key] !== undefined ? castFilter(f, qv[f.key]) : f.default ?? null])))

function castFilter(f, v) {
  const items = resolveItems(f)
  const match = items.find((i) => String(i.value ?? i) === String(v))
  if (match) return match.value ?? match
  return /^\d+$/.test(String(v)) ? Number(v) : v
}
function resolveItems(f) {
  return typeof f.items === 'function' ? f.items() : f.items || []
}

const items = ref([])
const total = ref(0)
const loading = ref(false)

const query = computed(() => {
  const q = { page: page.value, pageSize: pageSize.value }
  if (search.value) q.q = search.value
  if (sortBy.value[0]) q.sort = `${sortBy.value[0].key}:${sortBy.value[0].order}`
  for (const [k, v] of Object.entries(filterValues)) if (v !== null && v !== undefined && v !== '') q[k] = v
  return q
})

async function load() {
  loading.value = true
  try {
    const res = await api(`/${props.resource}`, { query: query.value })
    items.value = res.data
    total.value = res.meta.total
    emit('loaded', res)
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

let timer
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => { page.value = 1; sync() }, 350)
})
watch(() => ({ ...filterValues }), () => { page.value = 1; sync() }, { deep: true })
watch([page, pageSize, sortBy], () => sync(), { deep: true })

function sync() {
  router.replace({ query: Object.fromEntries(Object.entries(query.value).map(([k, v]) => [k, String(v)])) })
  load()
}
onMounted(load)

// ---------- ฟอร์ม ----------
const dialog = ref(false)
const valid = ref(false)
const saving = ref(false)
const formError = ref('')
const editing = ref(null)
const form = ref({})
const formRef = ref()
const visibleFields = computed(() => props.fields.filter((f) => (editing.value ? !f.createOnly : !f.editOnly)))

const label = (f) => `${f.label}${f.required && !(editing.value && f.type === 'password') ? ' *' : ''}`
const inputType = (f) => ({ number: 'number', date: 'date', email: 'email', password: 'password' })[f.type] || 'text'

function rulesFor(f) {
  const r = []
  const required = f.required && !(editing.value && f.type === 'password')
  if (required) r.push((v) => (v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) || `กรุณากรอก${f.label}`)
  if (f.maxLength) r.push((v) => !v || String(v).length <= f.maxLength || `ไม่เกิน ${f.maxLength} ตัวอักษร`)
  if (f.minLength) r.push((v) => !v || String(v).length >= f.minLength || `อย่างน้อย ${f.minLength} ตัวอักษร`)
  if (f.type === 'email') r.push((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'รูปแบบอีเมลไม่ถูกต้อง')
  if (f.pattern) r.push((v) => !v || f.pattern[0].test(v) || f.pattern[1])
  if (f.type === 'number') {
    r.push((v) => v === '' || v === null || v === undefined || !Number.isNaN(Number(v)) || 'ต้องเป็นตัวเลข')
    if (f.min !== undefined) r.push((v) => v === '' || v === null || Number(v) >= f.min || `ต้องไม่น้อยกว่า ${f.min}`)
    if (f.max !== undefined) r.push((v) => v === '' || v === null || Number(v) <= f.max || `ต้องไม่มากกว่า ${f.max}`)
  }
  if (f.rules) r.push(...f.rules)
  return r
}

function openForm(item = null) {
  editing.value = item
  formError.value = ''
  form.value = Object.fromEntries(props.fields.map((f) => {
    let v = item ? item[f.key] : f.default
    if (f.type === 'switch') v = item ? Boolean(item[f.key]) : f.default ?? true
    if (f.type === 'password') v = ''
    if (f.fromItem && item) v = f.fromItem(item)
    return [f.key, v ?? (f.type === 'multiselect' ? [] : null)]
  }))
  dialog.value = true
  nextTick(() => formRef.value?.resetValidation())
}

function buildPayload() {
  const out = {}
  for (const f of visibleFields.value) {
    let v = form.value[f.key]
    if (f.type === 'password' && !v) continue
    if (f.type === 'number') v = v === '' || v === null ? null : Number(v)
    if (typeof v === 'string') v = v.trim()
    if (v === '') v = null
    out[f.key] = v
  }
  return props.toPayload ? props.toPayload(out, editing.value) : out
}

async function save() {
  const { valid: ok } = await formRef.value.validate()
  if (!ok) return
  saving.value = true
  formError.value = ''
  try {
    const body = buildPayload()
    const res = editing.value
      ? await api(`/${props.resource}/${editing.value.id}`, { method: 'PUT', body })
      : await api(`/${props.resource}`, { method: 'POST', body })
    dialog.value = false
    toast.success(editing.value ? 'บันทึกการแก้ไขเรียบร้อย' : 'เพิ่มข้อมูลเรียบร้อย')
    emit('saved', res)
    await load()
  } catch (e) {
    formError.value = apiErrorMessage(e)
    toast.error(formError.value)
  } finally {
    saving.value = false
  }
}

// ---------- ลบ ----------
const confirm = reactive({ show: false, item: null, label: '', loading: false })
function askDelete(item) {
  Object.assign(confirm, { show: true, item, label: item[props.labelKey] || `#${item.id}` })
}
async function doDelete() {
  confirm.loading = true
  try {
    await api(`/${props.resource}/${confirm.item.id}`, { method: 'DELETE' })
    toast.success('ลบเรียบร้อย')
    confirm.show = false
    if (items.value.length === 1 && page.value > 1) page.value -= 1
    else await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    confirm.loading = false
  }
}

defineExpose({ reload: load, openForm })
</script>
