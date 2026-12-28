import { api } from './api'

// Notificaciones push de pedidos: suscribe o desuscribe este dispositivo.
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

// En iPhone solo funciona con la app agregada a la pantalla de inicio.
export const pushUnavailableReason = () => {
  if (pushSupported()) return ''
  return isIOS() && !installed()
    ? 'En iPhone, primero agregá LUJU a la pantalla de inicio y abrila desde ahí.'
    : 'Este navegador no admite notificaciones.'
}

const toKey = (base64) => {
  const raw = atob((base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js')
  return navigator.serviceWorker.ready
}

export async function pushActive() {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  const reg = await navigator.serviceWorker.getRegistration('/')
  return Boolean(reg && (await reg.pushManager.getSubscription()))
}

export async function enablePush() {
  const { data } = await api.get('/push/key')
  if (!data.enabled) throw new Error('El servidor todavía no tiene las notificaciones configuradas.')
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Las notificaciones están bloqueadas. Activalas en los ajustes del navegador para este sitio.')
  }
  const reg = await registration()
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(data.public_key) }))
  await api.post('/push/subscribe', sub.toJSON())
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration('/')
  const sub = reg && (await reg.pushManager.getSubscription())
  if (!sub) return
  await api.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
  await sub.unsubscribe()
}
