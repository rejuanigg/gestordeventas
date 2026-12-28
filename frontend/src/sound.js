// Sonidos de ingreso y egreso, generados con Web Audio (sin archivos de audio).
const KEY = 'luju_sonido'
let ctx

export const soundOn = () => localStorage.getItem(KEY) !== 'off'
export const setSoundOn = (on) => localStorage.setItem(KEY, on ? 'on' : 'off')

// Una nota con ataque rápido y caída suave.
function tone(ac, { freq, start, length, volume, type = 'sine' }) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t = ac.currentTime + start
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

const SOUNDS = {
  // Campanilla ascendente y brillante: entra plata.
  ingreso: (ac) => {
    tone(ac, { freq: 988, start: 0, length: 0.32, volume: 0.2 })
    tone(ac, { freq: 1319, start: 0.09, length: 0.5, volume: 0.2 })
    tone(ac, { freq: 2637, start: 0.09, length: 0.25, volume: 0.04 })
  },
  // Dos notas graves y descendentes, discretas: sale plata.
  egreso: (ac) => {
    tone(ac, { freq: 392, start: 0, length: 0.25, volume: 0.2, type: 'triangle' })
    tone(ac, { freq: 294, start: 0.12, length: 0.4, volume: 0.2, type: 'triangle' })
  },
}

export function playSound(kind) {
  if (!soundOn()) return
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    SOUNDS[kind]?.(ctx)
  } catch {
    // Sin audio disponible: la app sigue igual.
  }
}
