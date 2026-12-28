import { useState } from 'react'
import { money, todayISO, tomorrowISO } from '../format'
import { Button, Card, Field, Stepper } from '../components/ui'

export default function NewOrder({ products, onCreate }) {
  const [name, setName] = useState('')
  const [selected, setSelected] = useState(products[0]?.id)
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [day, setDay] = useState('hoy')
  const [time, setTime] = useState('')
  const [busy, setBusy] = useState(false)
  const product = products.find((p) => p.id === selected)
  const total = product ? product.price * qty : 0

  return (
    <div className="space-y-5 px-4">
      <Field label="Nombre del cliente" placeholder="Ej: Ana Pérez" value={name} onChange={(e) => setName(e.target.value)} />

      <fieldset>
        <legend className="mb-1.5 text-[15px] font-semibold text-suave">Ensalada</legend>
        <div className="space-y-2">
          {products.map((p) => {
            const on = p.id === selected
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSelected(p.id)}
                className={`block w-full rounded-[18px] border-2 bg-white p-4 text-left transition ${on ? 'border-verde bg-verde/5' : 'border-transparent'}`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[20px] font-bold">{p.name}</span>
                  <span className="text-[20px] font-bold text-verde">{money(p.price)}</span>
                </span>
                <span className="mt-1 block text-suave">{p.fruits.map((f) => f.name).join(', ')}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <Card className="space-y-3">
        <p className="text-[15px] font-semibold text-suave">Entrega (opcional)</p>
        <div className="grid grid-cols-2 gap-2 rounded-[16px] bg-fondo p-1" role="radiogroup" aria-label="Día de entrega">
          {[['hoy', 'Hoy'], ['manana', 'Mañana']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={day === k}
              onClick={() => setDay(k)}
              className={`min-h-12 rounded-[12px] font-bold ${day === k ? 'bg-verde text-white' : 'text-suave'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Field aria-label="Hora de entrega" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          {time && (
            <button type="button" onClick={() => setTime('')} className="min-h-14 shrink-0 rounded-[14px] border-2 border-borde bg-white px-4 font-bold text-suave">Quitar</button>
          )}
        </div>
        <p className="text-[15px] text-suave">{time ? 'Te aviso 30 minutos antes.' : 'Sin hora: no se envía aviso.'}</p>
      </Card>

      <label className="block">
        <span className="mb-1.5 block text-[15px] font-semibold text-suave">Nota (ubicación, aclaraciones)</span>
        <textarea
          rows={3}
          maxLength={500}
          placeholder="Ej: Calle Mitre 123, timbre 2B. Sin banana."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-[14px] border-2 border-borde bg-white px-4 py-3 text-[17px] placeholder:text-suave/70 focus:border-verde"
        />
      </label>

      <Card>
        <p className="mb-2 text-[15px] font-semibold text-suave">Cantidad</p>
        <Stepper value={qty} onChange={setQty} />
      </Card>

      <Button
        big
        disabled={!product || !name.trim() || busy}
        className="disabled:opacity-40"
        onClick={async () => { setBusy(true); const ok = await onCreate(name.trim(), product, qty, note.trim(), { date: day === 'hoy' ? todayISO() : tomorrowISO(), time }); if (!ok) setBusy(false) }}
      >
        Crear pedido · {money(total)}
      </Button>
    </div>
  )
}
