// เก็บ token/ผู้ใช้ใน localStorage → Refresh หน้าแล้วยังล็อกอินอยู่ (Deep-link ใช้ได้)
const KEY = 'eval_auth'

export const ROLE_LABEL = { admin: 'ผู้ดูแลระบบ', evaluator: 'กรรมการประเมิน', evaluatee: 'ครูผู้ถูกประเมิน' }

/** สิทธิ์เข้าหน้าตาม prefix (Router Guard ใช้ตารางนี้) */
export const ROUTE_ROLES = [
  { prefix: '/admin', roles: ['admin'] },
  { prefix: '/evaluator', roles: ['evaluator'] },
  { prefix: '/me', roles: ['evaluatee'] },
  { prefix: '/reports', roles: ['admin', 'evaluator', 'evaluatee'] },
  { prefix: '/system', roles: ['admin', 'evaluator', 'evaluatee'] },
]

function load() {
  if (import.meta.server) return { token: null, user: null }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!raw?.token) return { token: null, user: null }
    // ตรวจวันหมดอายุของ JWT ฝั่ง client — หมดแล้วถือว่าออกจากระบบ
    const payload = JSON.parse(atob(raw.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.exp * 1000 < Date.now()) return { token: null, user: null }
    return raw
  } catch {
    return { token: null, user: null }
  }
}

export function useAuth() {
  const state = useState('auth', load)

  const setSession = (token, user) => {
    state.value = { token, user }
    localStorage.setItem(KEY, JSON.stringify(state.value))
  }
  const logout = () => {
    state.value = { token: null, user: null }
    localStorage.removeItem(KEY)
  }
  const canAccess = (path) => {
    const rule = ROUTE_ROLES.find((r) => path === r.prefix || path.startsWith(`${r.prefix}/`))
    return !rule || rule.roles.includes(state.value.user?.role)
  }

  return {
    state,
    token: computed(() => state.value.token),
    user: computed(() => state.value.user),
    role: computed(() => state.value.user?.role),
    isLoggedIn: computed(() => Boolean(state.value.token)),
    setSession,
    logout,
    canAccess,
  }
}
