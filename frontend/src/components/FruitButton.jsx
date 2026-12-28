import { IconCheck } from './Icons'

export default function FruitButton({ fruit, onToggle }) {
  const { name, checked, extra } = fruit
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className={`relative flex min-h-12 w-full items-center justify-center gap-1.5 rounded-[14px] border-2 px-2 text-[17px] font-semibold transition ${
        checked
          ? 'border-borde bg-borde/60 text-suave line-through decoration-2'
          : 'border-ciruela/40 bg-white text-tinta active:bg-fondo'
      }`}
    >
      {checked && <span className="anim-pop flex"><IconCheck width={18} height={18} /></span>}
      <span>{name}</span>
      {extra && <span className="rounded-full bg-naranja px-1.5 text-[12px] font-bold text-tinta">Extra</span>}
    </button>
  )
}
