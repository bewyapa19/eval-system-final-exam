// โหลดข้อมูลสำหรับ dropdown (แผนก, รอบ, หัวข้อ, ผู้ใช้ตามบทบาท) — แคชไว้ระหว่างใช้งาน
export function useLookups() {
  const api = useApi()
  const data = useState('lookups', () => ({ departments: [], periods: [], topics: [], evidenceTypes: [], evaluators: [], evaluatees: [], indicators: [] }))

  const opts = (rows, title = 'name_th') => rows.map((r) => ({ title: typeof title === 'function' ? title(r) : r[title], value: r.id }))

  async function load(keys) {
    const { role } = useAuth()
    const tasks = {
      departments: () => api('/departments').then((r) => r.data),
      periods: () => api('/periods', { query: { pageSize: 100, sort: 'start_date:desc' } }).then((r) => r.data),
      topics: () => api('/topics', { query: { pageSize: 100, sort: 'code:asc' } }).then((r) => r.data),
      indicators: () => api('/indicators', { query: { pageSize: 100, sort: 'id:asc' } }).then((r) => r.data),
      evidenceTypes: () => api('/evidence-types').then((r) => r.data),
      evaluators: () => (role.value === 'admin' ? api('/users', { query: { role: 'evaluator', pageSize: 100, sort: 'name_th:asc' } }).then((r) => r.data) : []),
      evaluatees: () => (role.value === 'admin' ? api('/users', { query: { role: 'evaluatee', pageSize: 100, sort: 'name_th:asc' } }).then((r) => r.data) : []),
    }
    await Promise.all(keys.map(async (k) => { data.value[k] = await tasks[k]() }))
  }

  // รอบปัจจุบัน = รอบ active ที่มีการมอบหมายแล้ว (ถ้าไม่มี ใช้รอบ active ล่าสุด)
  const activePeriod = computed(() => data.value.periods.find((p) => p.status === 'active' && Number(p.assignment_count) > 0)
    || data.value.periods.find((p) => p.status === 'active') || data.value.periods[0])

  return {
    data,
    load,
    activePeriod,
    departmentItems: () => opts(data.value.departments),
    periodItems: () => opts(data.value.periods, (p) => `${p.code} — ${p.name_th}`),
    topicItems: () => opts(data.value.topics, (t) => `${t.code} ${t.title_th}`),
    evidenceTypeItems: () => opts(data.value.evidenceTypes),
    evaluatorItems: () => opts(data.value.evaluators, (u) => `${u.name_th} (${u.email})`),
    evaluateeItems: () => opts(data.value.evaluatees, (u) => `${u.name_th} (${u.email})`),
  }
}
