import { useEffect, useState } from 'react'
import { playIntro } from '../sound'

// Entrada de la app: logo, "Ensaladas de fruta" que se transforma en LUJU y desaparece sola.
// Se puede saltar con un toque.
export default function Splash() {
  const [gone, setGone] = useState(false)

  useEffect(() => {
    playIntro(1.9) // la primera letra aparece a los 1,9 s
    const t = setTimeout(() => setGone(true), 3300)
    return () => clearTimeout(t)
  }, [])

  if (gone) return null
  return (
    <div
      className="splash fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f4e2ee]"
      onClick={() => setGone(true)}
      role="presentation"
    >
      <div className="splash-logo">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-44 rounded-[40px] shadow-[0_18px_40px_-18px_rgba(160,60,140,0.5)]" />
      </div>
      <div className="relative mt-8 h-20 w-full text-center">
        <p className="splash-old absolute inset-x-0 top-3 text-[22px] font-semibold text-tinta/70">Ensaladas de fruta</p>
        <p className="absolute inset-x-0 top-0 text-[56px] font-extrabold leading-none tracking-[0.12em] text-[#b05fb3]" aria-label="LUJU">
          {[...'LUJU'].map((c, i) => (
            <span key={i} className="splash-letter" style={{ '--i': i }} aria-hidden="true">{c}</span>
          ))}
        </p>
      </div>
    </div>
  )
}
