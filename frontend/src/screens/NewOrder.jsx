import { useState } from 'react'
import { money, todayISO } from '../format'
import DeliveryPicker from '../components/DeliveryPicker'
import { Button, Card, Field, Stepper } from '../components/ui'

export default function NewOrder({ products, onCreate }) {
  const [name, setName] = useState('')
  const [selected, setSelected] = useState(products[0]?.id)
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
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
                className={`block w-full rounded-[18px] border-2 bg-white p-4 text-left transition ${on ? 'border-ciruela bg-ciruela/5' : 'border-transparent'}`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[20px] font-bold">{p.name}</span>
                  <span className="text-[20px] font-bold text-ciruela">{money(p.price)}</span>
                </span>
                <span className="mt-1 block text-suave">{p.fruits.map((f) => f.name).join(', ')}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <Card className="space-y-3">
        <p className="text-[15px] font-semibold text-suave">Entrega</p>
        <DeliveryPicker date={date} time={time} onDate={setDate} onTime={setTime} min={todayISO()} />
      </Card>

      <label className="block">
        <span className="mb-1.5 block text-[15px] font-semibold text-suave">Nota (ubicación, aclaraciones)</span>
        <textarea
          rows={3}
          maxLength={500}
          placeholder="Ej: Calle Mitre 123, timbre 2B. Sin banana."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-[14px] border-2 border-borde bg-white px-4 py-3 text-[17px] placeholder:text-suave/70 focus:border-ciruela"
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
        onClick={async () => { setBusy(true); const ok = await onCreate(name.trim(), product, qty, note.trim(), { date, time }); if (!ok) setBusy(false) }}
      >
        Crear pedido · {money(total)}
      </Button>
    </div>
  )
}
