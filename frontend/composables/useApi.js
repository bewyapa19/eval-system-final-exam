/** แปลง error จาก API เป็นข้อความภาษาไทยที่อ่านง่าย */
export function apiErrorMessage(err) {
  const status = err?.response?.status ?? err?.statusCode
  const body = err?.data || err?.response?._data
  if (body?.message) return body.message
  if (status === 413) return 'ไฟล์มีขนาดเกินกำหนด'
  if (status === 415) return 'ชนิดไฟล์ไม่รองรับ'
  if (status === 403) return 'คุณไม่มีสิทธิ์ทำรายการนี้'
  if (!status) return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่'
  return `เกิดข้อผิดพลาด (${status})`
}

/** $fetch ที่แนบ token อัตโนมัติ — ถ้าได้ 401 จะออกจากระบบและพาไปหน้า Login */
export function useApi() {
  const { public: cfg } = useRuntimeConfig()
  const auth = useAuth()
  const route = useRoute()

  return $fetch.create({
    baseURL: cfg.apiBase,
    onRequest({ options }) {
      if (auth.token.value) {
        const headers = new Headers(options.headers)
        headers.set('Authorization', `Bearer ${auth.token.value}`)
        options.headers = headers
      }
    },
    async onResponseError({ response }) {
      if (response.status === 401 && auth.isLoggedIn.value) {
        auth.logout()
        await navigateTo({ path: '/login', query: { redirect: route.fullPath, expired: 1 } })
      }
    },
  })
}
