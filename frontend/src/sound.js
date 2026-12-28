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

// Melodía de entrada: un barrido suave con el logo y cuatro notas ascendentes (Do-Mi-Sol-Do)
// al ritmo en que aparecen las letras de LUJU. `delay` = segundos hasta la primera letra.
function bell(ac, freq, start, length, volume) {
  tone(ac, { freq, start, length, volume })
  tone(ac, { freq: freq * 2, start, length: length * 0.55, volume: volume * 0.25 }) // brillo
}

function scheduleIntro(ac, delay) {
  if (delay > 0.6) {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    const t = ac.currentTime + 0.15
    osc.frequency.setValueAtTime(330, t)
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.8)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.35)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
    osc.connect(gain).connect(ac.destination)
    osc.start(t)
    osc.stop(t + 1)
  }
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(ac, f, delay + i * 0.09, i === 3 ? 1.4 : 0.7, 0.16))
  tone(ac, { freq: 1318.5, start: delay + 0.3, length: 1.0, volume: 0.035 }) // destello final
}

let introStarted = false

// ¿El navegador deja sonar sin que la persona toque nada? (Brave y iPhone, casi nunca.)
export function introCanAutoplay() {
  if (!soundOn()) return true // sin sonido no hay nada que bloquear
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    return ctx.state === 'running'
  } catch {
    return true
  }
}

// Toca la melodía; `delay` = segundos hasta la primera letra. Llamar dentro de un toque si estaba bloqueado.
export function playIntro(delay) {
  if (introStarted || !soundOn()) return
  introStarted = true
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    ctx.resume().then(() => scheduleIntro(ctx, delay)).catch(() => {})
  } catch {
    // Sin audio disponible: la app sigue igual.
  }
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
