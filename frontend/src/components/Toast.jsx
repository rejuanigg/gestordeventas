import { useEffect } from 'react'
import { IconClose } from './Icons'

// Aviso de confirmación: se cierra con un toque (o solo a los 4 s).
export default function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [message, onClose])

  if (!message) return null
  return (
    <div className="fixed bottom-[104px] left-1/2 z-30 w-full max-w-[390px] -translate-x-1/2 px-4">
      <button
        type="button"
        role="status"
        onClick={onClose}
        className="anim-toast flex min-h-14 w-full items-center justify-between gap-3 rounded-[16px] bg-tinta px-4 text-left font-semibold text-white shadow-lg"
      >
        <span>{message}</span>
        <IconClose width={20} height={20} className="shrink-0 opacity-70" />
      </button>
    </div>
  )
}
