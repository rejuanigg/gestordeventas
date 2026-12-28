import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { IconClose } from '../components/Icons'
import { Button, Card, EmptyState, Field, Tag } from '../components/ui'
import { money, parseAmount, shortDate } from '../format'

function Tabs({ value, onChange }) {
  return (
    <div role="tablist" className="grid grid-cols-2 gap-1 rounded-[16px] bg-borde/70 p-1">
      {['Actuales', 'Histórico'].map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={value === t}
          type="button"
          onClick={() => onChange(t)}
          className={`min-h-12 rounded-[13px] font-bold ${value === t ? 'bg-white text-ciruela shadow-sm' : 'text-suave'}`}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

const units = (n) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`

function History({ productId, onError }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [last, setLast] = useState(1)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (p, replace) => {
    setLoading(true)
    try {
      const q = new URLSearchParams({ page: p, per_page: 10 })
      if (from) q.set('from', from)
      if (to) q.set('to', to)
      const res = await api.get(`/products/${productId}/orders/history?${q}`)
      setRows((r) => (replace ? res.data : [...r, ...res.data]))
      setPage(p)
      setLast(res.meta.last_page)
    } catch (e) {
      onError(e.message)
    } finally {
      setLoading(false)
    }
  }, [productId, from, to, onError])

  useEffect(() => { load(1, true) }, [load])

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Desde" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label="Hasta" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {!loading && rows.length === 0 && <EmptyState title="Sin historial" text="No hay pedidos entregados o cancelados en ese período." />}
      {rows.map((o) => (
        <Card key={o.id} as="article" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[19px] font-bold">{o.customer_name}</p>
            <p className="text-suave">{shortDate(o.delivery_date)} · {units(o.quantity)}</p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[19px] font-bold">{money(o.total)}</p>
            <Tag tone={o.status === 'cancelado' ? 'rojo' : 'gris'}>{o.status === 'cancelado' ? 'Cancelado' : 'Entregado'}</Tag>
          </div>
        </Card>
      ))}
      {page < last && <Button variant="soft" disabled={loading} onClick={() => load(page + 1, false)}>Ver más</Button>}
    </>
  )
}

export default function ProductDetail({ product, pendingOrders, onAddFruit, onRemoveFruit, onSave, onDeactivate, onError }) {
  const [tab, setTab] = useState('Actuales')
  const [fruit, setFruit] = useState('')
  const [name, setName] = useState(product.name)
  const [price, setPrice] = useState(String(product.price))
  const [confirmOff, setConfirmOff] = useState(false)
  const changed = name.trim() !== product.name || parseAmount(price) !== Number(product.price).toFixed(2)

  const save = () => {
    const amount = parseAmount(price)
    if (!amount || Number(amount) <= 0) return onError('Ingresá un precio válido.')
    onSave({ name: name.trim(), price: amount })
  }

  const add = async () => {
    if (!fruit.trim()) return
    if (await onAddFruit(fruit.trim())) setFruit('')
  }

  return (
    <div className="space-y-4 px-4">
      <Card className="space-y-4">
        <Field label="Nombre" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Precio" inputMode="decimal" value={price} onFocus={(e) => e.target.select()} onChange={(e) => setPrice(e.target.value)} />
        {changed && <Button onClick={save}>Guardar cambios</Button>}

        <div>
          <p className="mb-2 text-[15px] font-semibold text-suave">Frutas</p>
          <ul className="flex flex-wrap gap-2">
            {product.fruits.map((f) => (
              <li key={f.id} className="flex min-h-12 items-center gap-1 rounded-[14px] bg-fondo pl-4 pr-1 font-semibold">
                {f.name}
                <button type="button" aria-label={`Quitar ${f.name}`} onClick={() => onRemoveFruit(f)} className="flex h-10 w-10 items-center justify-center rounded-[12px] text-rojo active:bg-white">
                  <IconClose width={20} height={20} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex gap-2">
          <Field aria-label="Agregar fruta" placeholder="Agregar una fruta" value={fruit} onChange={(e) => setFruit(e.target.value)} className="min-h-12" />
          <button type="button" onClick={add} className="min-h-12 shrink-0 rounded-[14px] bg-ciruela px-5 font-bold text-white active:brightness-90">Agregar</button>
        </div>
        <p className="text-[15px] text-suave">Los cambios no afectan a los pedidos ya creados.</p>
        <button
          type="button"
          onClick={() => (confirmOff ? onDeactivate() : setConfirmOff(true))}
          className={`mx-auto flex min-h-12 items-center justify-center rounded-[14px] px-4 font-bold text-rojo ${confirmOff ? 'w-full border-2 border-rojo' : 'underline underline-offset-4'}`}
        >
          {confirmOff ? 'Tocá de nuevo para desactivar' : 'Desactivar producto'}
        </button>
      </Card>

      <Tabs value={tab} onChange={setTab} />

      {tab === 'Actuales' ? (
        pendingOrders.length === 0 ? (
          <EmptyState title="Sin pedidos actuales" text="Los pedidos pendientes de esta ensalada aparecen acá." />
        ) : (
          pendingOrders.map((o) => (
            <Card key={o.id} as="article" className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[19px] font-bold">{o.customer}</p>
                <p className="text-suave">{units(o.qty)} · {o.fruits.filter((f) => f.checked).length} de {o.fruits.length}</p>
              </div>
              <div className="text-right">
                <p className="text-[19px] font-bold">{money(o.total)}</p>
                {o.paid && <Tag tone="ciruela">Pagado</Tag>}
              </div>
            </Card>
          ))
        )
      ) : (
        <History productId={product.id} onError={onError} />
      )}
    </div>
  )
}
