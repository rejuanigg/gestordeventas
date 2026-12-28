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

export const tomorrowISO = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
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
  date: o.delivery_date,
  time: o.delivery_time || '',
  total: Number(o.total),
  paid: o.paid && o.payment ? cap(o.payment.method) : null,
  fruits: o.fruits.map((f) => ({ id: f.id, name: f.name, checked: f.checked, extra: f.is_extra })),
})

export const toMovement = (m) => ({
  id: m.id, type: m.type, text: m.description, amount: Number(m.amount), time: hour(m.created_at),
})

// Períodos de las finanzas personales: "dia", "semana" (lunes a domingo) o "mes".
const fromISO = (iso) => new Date(iso + 'T12:00:00')
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d) }
export const addDaysISO = addDays

export const periodRange = (kind, iso) => {
  const d = fromISO(iso)
  if (kind === 'dia') return [iso, iso]
  if (kind === 'semana') {
    const monday = addDays(iso, -((d.getDay() + 6) % 7))
    return [monday, addDays(monday, 6)]
  }
  return [toISO(new Date(d.getFullYear(), d.getMonth(), 1)), toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))]
}

export const shiftPeriod = (kind, iso, delta) => {
  if (kind === 'dia') return addDays(iso, delta)
  if (kind === 'semana') return addDays(iso, 7 * delta)
  const d = fromISO(iso)
  return toISO(new Date(d.getFullYear(), d.getMonth() + delta, 1))
}

// No se puede avanzar más allá del período que contiene hoy.
export const isLatestPeriod = (kind, iso) => periodRange(kind, iso)[1] >= todayISO()

const dm = (iso, withYear) => fromISO(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) }).replace(/\./g, '')

export const dayLabel = (iso) => {
  if (iso === todayISO()) return 'Hoy'
  if (iso === addDays(todayISO(), -1)) return 'Ayer'
  if (iso === addDays(todayISO(), 1)) return 'Mañana'
  return cap(fromISO(iso).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }))
}

export const periodLabel = (kind, iso) => {
  if (kind === 'dia') return dayLabel(iso)
  if (kind === 'semana') {
    const [a, b] = periodRange(kind, iso)
    const sameYear = a.slice(0, 4) === todayISO().slice(0, 4) && b.slice(0, 4) === todayISO().slice(0, 4)
    return `${dm(a, false)} – ${dm(b, !sameYear)}`
  }
  return cap(fromISO(iso).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }))
}

export const periodName = { dia: 'del día', semana: 'de la semana', mes: 'del mes' }
export const weekdayInitial = (iso) => 'DLMMJVS'[fromISO(iso).getDay()]
export const dayNumber = (iso) => Number(iso.slice(8))

// Entrega de un pedido: un día (siempre) y una hora (opcional).
const MIN = 60000
export const deliveryDate = (o) => (o.time ? new Date(`${o.date}T${o.time}:00`) : null)

// "Mañana 10:00", "mié 31 dic 15:30" o "mié 31 dic" (sin hora). Vacío si es hoy y no tiene hora.
export const deliveryText = (o) => {
  const day = o.date === todayISO() ? '' : o.date === addDays(todayISO(), 1) ? 'Mañana' : shortDate(o.date)
  return [day, o.time].filter(Boolean).join(' ')
}

// Estado de la entrega frente al reloj: cerca (30 min o menos), atrasada o normal.
export const dueState = (o, now = Date.now()) => {
  const at = deliveryDate(o)
  if (!at) {
    if (o.date < todayISO()) return { tone: 'rojo', label: 'Atrasado' }
    const text = deliveryText(o)
    return text ? { tone: 'suave', label: text } : null
  }
  const minutes = Math.round((at.getTime() - now) / MIN)
  if (minutes < 0) return { tone: 'rojo', label: minutes > -60 ? `Hace ${-minutes} min` : 'Atrasado' }
  if (minutes <= 30) return { tone: 'naranja', label: minutes === 0 ? 'Ahora' : `En ${minutes} min` }
  return { tone: 'suave', label: deliveryText(o) }
}

// Por día; dentro del día, primero los que tienen hora (la más próxima arriba) y después los demás.
export const byDelivery = (a, b) => {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  if (a.time && b.time) return a.time < b.time ? -1 : a.time > b.time ? 1 : 0
  if (a.time) return -1
  if (b.time) return 1
  return 0
}

// Título de cada grupo de la lista de pedidos.
export const orderDayHeading = (iso) => (iso < todayISO() ? `Atrasados · ${dayLabel(iso)}` : dayLabel(iso))
