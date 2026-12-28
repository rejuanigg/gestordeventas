import { addDaysISO, todayISO } from '../format'
import { Field } from './ui'

// Día (cualquier fecha) y hora opcional de entrega.
export default function DeliveryPicker({ date, time, onDate, onTime, min }) {
  const quick = [['Hoy', todayISO()], ['Mañana', addDaysISO(todayISO(), 1)]]
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 rounded-[16px] bg-fondo p-1" role="radiogroup" aria-label="Día de entrega">
        {quick.map(([label, value]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={date === value}
            onClick={() => onDate(value)}
            className={`min-h-12 rounded-[12px] font-bold ${date === value ? 'bg-ciruela text-white' : 'text-suave'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Field label="Otro día" type="date" min={min} value={date} onChange={(e) => e.target.value && onDate(e.target.value)} />
      <div>
        <p className="mb-1.5 text-[15px] font-semibold text-suave">Hora (opcional)</p>
        <div className="flex gap-2">
          <Field aria-label="Hora de entrega" type="time" value={time} onChange={(e) => onTime(e.target.value)} />
          {time && (
            <button type="button" onClick={() => onTime('')} className="min-h-14 shrink-0 rounded-[14px] border-2 border-borde bg-white px-4 font-bold text-suave">Quitar</button>
          )}
        </div>
      </div>
      <p className="text-[15px] text-suave">{time ? 'Te aviso 30 minutos antes.' : 'Sin hora: no se envía aviso.'}</p>
    </div>
  )
}
