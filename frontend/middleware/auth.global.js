// Router Guard: ยังไม่ล็อกอิน → /login, เข้าหน้าเกินสิทธิ์ → /403
const PUBLIC = ['/login', '/register']

export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuth()
  if (PUBLIC.includes(to.path)) {
    return auth.isLoggedIn.value ? navigateTo('/') : undefined
  }
  if (!auth.isLoggedIn.value) {
    return navigateTo({ path: '/login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} })
  }
  if (to.path !== '/403' && !auth.canAccess(to.path)) {
    return navigateTo({ path: '/403', query: { from: to.fullPath } })
  }
})
