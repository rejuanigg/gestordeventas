import { useState } from 'react'
import { money } from '../format'
import FruitButton from './FruitButton'
import { Button, Card, Field, Tag } from './ui'

export default function OrderCard({ order, cashOpen, onToggleFruit, onAddExtra, onPay, onDeliver, onCancel }) {
  const [confirm, setConfirm] = useState(null) // 'entregar' | 'cancelar' | null
  const [adding, setAdding] = useState(false)
  const [extra, setExtra] = useState('')

  const done = order.fruits.filter((f) => f.checked).length
  const missing = order.fruits.length - done

  const submitExtra = () => {
    if (!extra.trim()) return
    onAddExtra(extra.trim())
    setExtra('')
    setAdding(false)
  }

  const deliver = () => {
    if (missing > 0 && confirm !== 'entregar') return setConfirm('entregar')
    onDeliver(missing > 0)
  }

  return (
    <Card as="article" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[22px] font-bold leading-tight">{order.customer}</h2>
          <p className="mt-0.5 text-suave">{order.product} · {order.qty} {order.qty === 1 ? 'unidad' : 'unidades'}</p>
        </div>
        <div className="text-right">
          <p className="text-[22px] font-bold leading-tight">{money(order.total)}</p>
          <p className={`mt-0.5 font-bold ${missing === 0 ? 'text-verde' : 'text-suave'}`}>{done} de {order.fruits.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {order.fruits.map((f, i) => (
          <FruitButton key={f.id} fruit={f} onToggle={() => { setConfirm(null); onToggleFruit(i) }} />
        ))}
      </div>

      {adding ? (
        <div className="flex gap-2">
          <Field aria-label="Fruta extra" placeholder="Fruta extra" value={extra} autoFocus onChange={(e) => setExtra(e.target.value)} className="min-h-12" />
          <button type="button" onClick={submitExtra} className="min-h-12 shrink-0 rounded-[14px] bg-verde px-5 font-bold text-white active:brightness-90">Agregar</button>
        </div>
      ) : (
        <Button variant="soft" onClick={() => setAdding(true)}>+ Extra</Button>
      )}

      {order.paid ? (
        <div className="flex min-h-12 items-center justify-between rounded-[14px] bg-verde/10 px-4">
          <Tag tone="verde">Pagado</Tag>
          <span className="font-semibold text-verde">{order.paid}</span>
        </div>
      ) : (
        <div className="grid grid-cols-[1.15fr_1fr] gap-2">
          <Button variant="outline" disabled={!cashOpen} className="px-2 disabled:opacity-40" onClick={() => onPay('Efectivo')}>Cobrar efectivo</Button>
          <Button variant="outline" disabled={!cashOpen} className="px-2 disabled:opacity-40" onClick={() => onPay('Transferencia')}>Transferencia</Button>
          {!cashOpen && <p className="col-span-2 text-center text-[15px] font-semibold text-rojo">Abrí la caja para cobrar</p>}
        </div>
      )}

      <Button big variant={confirm === 'entregar' ? 'mango' : 'primary'} onClick={deliver}>
        {confirm === 'entregar' ? `Faltan ${missing}: tocá para confirmar` : 'Entregado'}
      </Button>

      <button
        type="button"
        onClick={() => (confirm === 'cancelar' ? onCancel() : setConfirm('cancelar'))}
        className={`mx-auto flex min-h-12 items-center justify-center rounded-[14px] px-4 font-bold text-rojo ${
          confirm === 'cancelar' ? 'w-full border-2 border-rojo' : 'underline underline-offset-4'
        }`}
      >
        {confirm === 'cancelar' ? 'Tocá de nuevo para cancelar' : 'Cancelar pedido'}
      </button>
    </Card>
  )
}
