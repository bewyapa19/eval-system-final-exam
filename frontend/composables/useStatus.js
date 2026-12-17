// mapping สถานะ → สี/ข้อความของ badge ให้ตรงกับค่าจาก API
export const STATUS = {
  draft: { color: 'warning', label: 'ฉบับร่าง (draft)', icon: 'mdi-pencil' },
  submitted: { color: 'success', label: 'ยืนยันแล้ว (submitted)', icon: 'mdi-check-circle' },
  locked: { color: 'error', label: 'ล็อก (locked)', icon: 'mdi-lock' },
  active: { color: 'success', label: 'ใช้งาน (active)', icon: 'mdi-check' },
  cancelled: { color: 'error', label: 'ยกเลิก (cancelled)', icon: 'mdi-cancel' },
  closed: { color: 'grey', label: 'ปิดรอบ (closed)', icon: 'mdi-lock' },
  disabled: { color: 'grey', label: 'ปิดใช้งาน', icon: 'mdi-account-off' },
}
export const statusItems = (keys) => keys.map((k) => ({ title: STATUS[k].label, value: k }))

/** ตรวจไฟล์ก่อนอัปโหลด (ฝั่ง client) — ไม่ส่งต่อไป API ถ้าไม่ผ่าน */
export const ACCEPT = '.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.pptx'
const OK_EXT = /\.(pdf|png|jpe?g|docx|xlsx|pptx)$/i
export function checkFile(file, maxMb = 10) {
  if (!file) return 'กรุณาเลือกไฟล์'
  if (!OK_EXT.test(file.name)) return `ไม่อนุญาตไฟล์ชนิดนี้ (${file.name.split('.').pop()}) — รองรับ PDF, PNG, JPG, DOCX, XLSX, PPTX`
  if (file.size > maxMb * 1024 * 1024) return `ไฟล์ใหญ่เกิน ${maxMb} MB (${(file.size / 1048576).toFixed(1)} MB)`
  return true
}
export const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`)
export const fmtDate = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '-')
