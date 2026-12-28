import { IconBack } from './Icons'

export default function Header({ title, cashOpen, onBack }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-fondo px-4 pb-3 pt-5">
      <div className="flex min-w-0 items-center gap-2">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Volver" className="-ml-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-ciruela active:bg-white">
            <IconBack width={28} height={28} />
          </button>
        )}
        <h1 className="truncate text-[28px] font-bold leading-tight">{title}</h1>
      </div>
      <span
        className={`shrink-0 rounded-full px-3 py-1.5 text-[15px] font-bold transition-colors duration-300 ${
          cashOpen ? 'bg-ciruela text-white' : 'bg-rojo/12 text-rojo'
        }`}
      >
        {cashOpen ? 'Caja abierta' : 'Caja cerrada'}
      </span>
    </header>
  )
}
