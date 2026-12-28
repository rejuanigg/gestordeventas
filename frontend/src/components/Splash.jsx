import { useEffect, useRef, useState } from 'react'
import { INTRO, introCanAutoplay, playIntro, stopIntro } from '../sound'

// La pantalla dura lo que la melodía (cuatro compases) más un respiro; el fundido final empieza al terminar.
const END = INTRO.start + INTRO.duration - 0.3
const TIMING = { '--t0': `${INTRO.start}s`, '--step': `${INTRO.step}s`, '--end': `${END}s` }

// Entrada de la app: logo, "Ensaladas de fruta" que se transforma en LUJU y desaparece sola.
// Si el navegador bloquea el sonido, espera un toque ("Tocá para entrar") para que suene la melodía.
export default function Splash() {
  const [phase, setPhase] = useState(() => (introCanAutoplay() ? 'play' : 'gate')) // gate | play | gone
  const autoplayed = useRef(false)

  useEffect(() => {
    if (phase !== 'play') return
    if (!autoplayed.current) {
      autoplayed.current = true
      playIntro() // si ya hubo toque, esto no repite; si no, suena solo
    }
    const t = setTimeout(() => setPhase('gone'), (END + 0.6) * 1000)
    return () => clearTimeout(t)
  }, [phase])

  if (phase === 'gone') return null

  const enter = () => {
    if (phase === 'gate') {
      playIntro() // dentro del toque: el navegador permite el audio
      setPhase('play')
    } else {
      stopIntro()
      setPhase('gone')
    }
  }

  return (
    <div
      className={`${phase === 'play' ? 'splash' : ''} fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f4e2ee]`}
      onClick={enter}
      style={TIMING}
      role="presentation"
    >
      <div className="splash-logo">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-44 rounded-[40px] shadow-[0_18px_40px_-18px_rgba(160,60,140,0.5)]" />
      </div>
      <div className="relative mt-8 h-20 w-full text-center">
        {phase === 'gate' ? (
          <button type="button" className="splash-hint absolute inset-x-0 top-3 mx-auto text-[20px] font-bold text-[#b05fb3]">
            Tocá para entrar
          </button>
        ) : (
          <>
            <p className="splash-old absolute inset-x-0 top-3 text-[22px] font-semibold text-tinta/70">Ensaladas de fruta</p>
            <p className="absolute inset-x-0 top-0 text-[56px] font-extrabold leading-none tracking-[0.12em] text-[#b05fb3]" aria-label="LUJU">
              {[...'LUJU'].map((c, i) => (
                <span key={i} className="splash-letter" style={{ '--i': i }} aria-hidden="true">{c}</span>
              ))}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
