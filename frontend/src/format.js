export const money = (n) => {
  const v = Number(n)
  const d = Number.isInteger(v) ? 0 : 2
  return '$ ' + new Intl.NumberFormat('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v)
}

// Acepta "4200", "4.200", "4200,50", "$ 4.200,5" y devuelve "4200.50" (o '' si no es válido).
export function parseAmount(text) {
  let t = String(text).replace(/[^\d.,]/g, '')
  if (!t) return ''
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) ? n.toFixed(2) : ''
}

export const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const hour = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
export const shortDate = (iso) => new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const method = (m) => cap(m)

// Adaptadores API -> formas que usa el diseño.
export const toOrder = (o) => ({
  id: o.id,
  customer: o.customer_name,
  productId: o.product?.id,
  product: o.product?.name,
  qty: o.quantity,
  note: o.note || '',
  total: Number(o.total),
  paid: o.paid && o.payment ? cap(o.payment.method) : null,
  fruits: o.fruits.map((f) => ({ id: f.id, name: f.name, checked: f.checked, extra: f.is_extra })),
})

export const toMovement = (m) => ({
  id: m.id, type: m.type, text: m.description, amount: Number(m.amount), time: hour(m.created_at),
})

// Meses en formato "YYYY-MM" para las finanzas personales.
export const currentMonth = () => todayISO().slice(0, 7)
export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number)
  return cap(new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }))
}
