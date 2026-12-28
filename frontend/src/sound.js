// Sonidos de ingreso y egreso, generados con Web Audio (sin archivos de audio).
const KEY = 'luju_sonido'
let ctx

export const soundOn = () => localStorage.getItem(KEY) !== 'off'
export const setSoundOn = (on) => localStorage.setItem(KEY, on ? 'on' : 'off')

// Una nota con ataque rápido y caída suave.
function tone(ac, { freq, start, length, volume, type = 'sine', out = ac.destination }) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t = ac.currentTime + start
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(out)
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

// Melodía de entrada: los primeros cuatro compases de la partitura (Sol mayor, 2/4, negra = 100).
// El pentagrama va con "8va": suena una octava más alta de lo escrito. Cada nota: [frecuencia, tiempo en negras, duración].
const BEAT = 60 / 100
const F = { D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66 }
const MELODY = [
  [F.D5, 0, 0.5], [F.E5, 0.5, 0.5], [F.Fs5, 1, 0.5], [F.G5, 1.5, 0.5], // compás 1: las cuatro letras de LUJU
  [F.A5, 2, 1], [F.D6, 3, 1], // compás 2
  [F.C6, 4, 1], [F.B5, 5, 0.5], [F.C6, 5.5, 0.25], [F.B5, 5.75, 0.25], // compás 3
  [F.A5, 6, 1], [F.G5, 7, 1.2], // compás 4
]
// Acompañamiento de la mano izquierda: Sol (compases 1-2) y Fa# disminuido (3-4), sostenidos.
const CHORDS = [
  { beat: 0, notes: [196, 246.94, 293.66] },
  { beat: 4, notes: [185, 220, 261.63] },
]

// Tiempos de la pantalla de entrada (segundos): la primera nota coincide con la primera letra.
export const INTRO = {
  start: 1.5, // la melodía arranca cuando termina "Ensaladas de fruta"
  step: BEAT / 2, // una corchea entre letra y letra
  duration: 8 * BEAT, // cuatro compases de 2/4
}

let master

function scheduleIntro(ac) {
  master = ac.createGain()
  master.connect(ac.destination)
  const out = master

  // Barrido suave mientras entra el logo.
  const sweep = ac.createOscillator()
  const sg = ac.createGain()
  const t = ac.currentTime + 0.15
  sweep.frequency.setValueAtTime(330, t)
  sweep.frequency.exponentialRampToValueAtTime(660, t + 0.8)
  sg.gain.setValueAtTime(0.0001, t)
  sg.gain.exponentialRampToValueAtTime(0.05, t + 0.35)
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
  sweep.connect(sg).connect(out)
  sweep.start(t)
  sweep.stop(t + 1)

  for (const [freq, beat, beats] of MELODY) {
    const start = INTRO.start + beat * BEAT
    const length = Math.max(beats * BEAT * 1.8, 0.55)
    tone(ac, { freq, start, length, volume: 0.15, out })
    tone(ac, { freq: freq * 2, start, length: length * 0.5, volume: 0.035, out }) // brillo
  }
  for (const { beat, notes } of CHORDS) {
    for (const freq of notes) tone(ac, { freq, start: INTRO.start + beat * BEAT, length: 4 * BEAT + 0.3, volume: 0.04, type: 'triangle', out })
  }
}

// Corta la melodía (al saltar la pantalla de entrada).
export function stopIntro() {
  if (!master || !ctx) return
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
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

// Toca la melodía. Llamar dentro de un toque si el navegador la tenía bloqueada.
export function playIntro() {
  if (introStarted || !soundOn()) return
  introStarted = true
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    ctx.resume().then(() => scheduleIntro(ctx)).catch(() => {})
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
