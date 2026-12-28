import { useState } from 'react'
import { IconClose } from '../components/Icons'
import { Button, Card, Field } from '../components/ui'
import { parseAmount } from '../format'

export default function NewProduct({ onCreate, onError }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [fruit, setFruit] = useState('')
  const [fruits, setFruits] = useState([])
  const [busy, setBusy] = useState(false)

  const addFruit = () => {
    const f = fruit.trim()
    if (!f) return
    if (fruits.some((x) => x.toLowerCase() === f.toLowerCase())) return onError(`La fruta «${f}» ya está en la lista.`)
    setFruits([...fruits, f])
    setFruit('')
  }

  const submit = async () => {
    const amount = parseAmount(price)
    if (!amount || Number(amount) <= 0) return onError('Ingresá un precio válido.')
    setBusy(true)
    const ok = await onCreate({ name: name.trim(), price: amount, fruits })
    if (!ok) setBusy(false)
  }

  return (
    <div className="space-y-4 px-4">
      <Field label="Nombre de la ensalada" placeholder="Ej: Tropical" value={name} onChange={(e) => setName(e.target.value)} />
      <Field label="Precio" inputMode="decimal" placeholder="$ 2500" value={price} onChange={(e) => setPrice(e.target.value)} />

      <Card className="space-y-3">
        <p className="text-[15px] font-semibold text-suave">Frutas</p>
        {fruits.length === 0 && <p className="text-suave">Todavía no cargaste frutas.</p>}
        <ul className="flex flex-wrap gap-2">
          {fruits.map((f) => (
            <li key={f} className="flex min-h-12 items-center gap-1 rounded-[14px] bg-fondo pl-4 pr-1 font-semibold">
              {f}
              <button type="button" aria-label={`Quitar ${f}`} onClick={() => setFruits(fruits.filter((x) => x !== f))} className="flex h-10 w-10 items-center justify-center rounded-[12px] text-rojo active:bg-white">
                <IconClose width={20} height={20} />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Field aria-label="Agregar fruta" placeholder="Agregar una fruta" value={fruit} onChange={(e) => setFruit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFruit()} className="min-h-12" />
          <button type="button" onClick={addFruit} className="min-h-12 shrink-0 rounded-[14px] bg-ciruela px-5 font-bold text-white active:brightness-90">Agregar</button>
        </div>
      </Card>

      <Button big disabled={!name.trim() || busy} className="disabled:opacity-40" onClick={submit}>Crear producto</Button>
    </div>
  )
}
