export function useToast() {
  const toast = useState('toast', () => ({ show: false, text: '', color: 'success' }))
  const show = (text, color = 'success') => { toast.value = { show: true, text, color } }
  return { toast, success: (t) => show(t, 'success'), error: (t) => show(t, 'error'), info: (t) => show(t, 'info') }
}
