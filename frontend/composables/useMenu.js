// เมนูแตกต่างตามบทบาท
const MENUS = {
  admin: [
    { title: 'หน้าหลัก', icon: 'mdi-view-dashboard', to: '/' },
    { header: 'จัดการข้อมูล' },
    { title: 'ผู้ใช้ (Users)', icon: 'mdi-account-multiple', to: '/admin/users' },
    { title: 'หัวข้อการประเมิน', icon: 'mdi-format-list-group', to: '/admin/topics' },
    { title: 'ตัวชี้วัด', icon: 'mdi-target', to: '/admin/indicators' },
    { title: 'รอบการประเมิน', icon: 'mdi-calendar-range', to: '/admin/periods' },
    { title: 'การมอบหมาย', icon: 'mdi-account-switch', to: '/admin/assignments' },
    { title: 'ผลการประเมิน', icon: 'mdi-clipboard-check', to: '/admin/results' },
    { header: 'รายงาน' },
    { title: 'คะแนน Normalized /60', icon: 'mdi-chart-bar', to: '/reports/normalized' },
    { title: 'ความคืบหน้า', icon: 'mdi-progress-check', to: '/reports/progress' },
    { title: 'ประวัติการแก้ไข', icon: 'mdi-history', to: '/admin/history' },
    { title: 'สถานะระบบ', icon: 'mdi-heart-pulse', to: '/system/health' },
  ],
  evaluator: [
    { title: 'หน้าหลัก', icon: 'mdi-view-dashboard', to: '/' },
    { title: 'งานที่ต้องประเมิน', icon: 'mdi-clipboard-list', to: '/evaluator/assignments' },
    { title: 'ประวัติของฉัน', icon: 'mdi-history', to: '/evaluator/history' },
    { header: 'รายงาน' },
    { title: 'คะแนน Normalized /60', icon: 'mdi-chart-bar', to: '/reports/normalized' },
    { title: 'ความคืบหน้า', icon: 'mdi-progress-check', to: '/reports/progress' },
  ],
  evaluatee: [
    { title: 'หน้าหลัก', icon: 'mdi-view-dashboard', to: '/' },
    { title: 'ผลการประเมินของฉัน', icon: 'mdi-clipboard-account', to: '/me/evaluation' },
    { title: 'อัปโหลดหลักฐาน', icon: 'mdi-file-upload', to: '/me/evidence' },
    { title: 'รายงานส่วนบุคคล', icon: 'mdi-printer', to: '/me/report' },
    { title: 'ประวัติของฉัน', icon: 'mdi-history', to: '/me/history' },
  ],
}
export const useMenu = () => {
  const { role } = useAuth()
  return computed(() => MENUS[role.value] || [])
}
