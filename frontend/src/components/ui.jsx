// Componentes visuales reutilizables.
const variants = {
  primary: 'bg-ciruela text-white active:brightness-90',
  naranja: 'bg-naranja text-tinta active:brightness-95',
  outline: 'bg-white text-ciruela border-2 border-ciruela active:bg-fondo',
  danger: 'bg-rojo text-white active:brightness-90',
  dangerOutline: 'bg-white text-rojo border-2 border-rojo active:bg-fondo',
  soft: 'bg-fondo text-tinta border-2 border-borde active:brightness-95',
  dark: 'bg-white/10 text-white active:bg-white/20',
}

// big = botón principal (64 px). Si no, 48 px mínimo.
export function Button({ variant = 'primary', big = false, className = '', ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex w-full items-center justify-center gap-2 rounded-[16px] px-4 font-bold transition active:scale-[0.98] ${
        big ? 'min-h-16 text-[19px]' : 'min-h-12 text-[17px]'
      } ${variants[variant]} ${className}`}
    />
  )
}

export function Card({ as: Tag = 'section', className = '', ...props }) {
  return <Tag {...props} className={`rounded-[18px] bg-white p-4 shadow-[0_1px_0_#e8d5e2] ${className}`} />
}

export function Tag({ tone = 'ciruela', children }) {
  const tones = {
    ciruela: 'bg-ciruela/12 text-ciruela',
    rojo: 'bg-rojo/12 text-rojo',
    naranja: 'bg-naranja text-tinta',
    gris: 'bg-borde text-suave',
  }
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-[15px] font-bold ${tones[tone]}`}>{children}</span>
}

export function Field({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-[15px] font-semibold text-suave">{label}</span>}
      <input
        {...props}
        className={`min-h-14 w-full rounded-[14px] border-2 border-borde bg-white px-4 text-[17px] placeholder:text-suave/70 focus:border-ciruela ${className}`}
      />
    </label>
  )
}

export function Stepper({ value, onChange, min = 1 }) {
  const btn = 'flex h-16 w-16 items-center justify-center rounded-[16px] bg-white border-2 border-ciruela text-[28px] font-bold text-ciruela active:bg-fondo'
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" aria-label="Menos" className={btn} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="min-w-16 text-center text-[28px] font-bold" aria-live="polite">{value}</span>
      <button type="button" aria-label="Más" className={btn} onClick={() => onChange(value + 1)}>+</button>
    </div>
  )
}

export function EmptyState({ title, text, children }) {
  return (
    <Card className="py-10 text-center">
      <p className="text-[22px] font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-[260px] text-suave">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </Card>
  )
}
