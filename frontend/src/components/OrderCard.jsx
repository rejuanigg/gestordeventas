import { useState } from 'react'
import { dayLabel, deliveryText, dueState, money, todayISO } from '../format'
import DeliveryPicker from './DeliveryPicker'
import FruitButton from './FruitButton'
import { Button, Card, Field, Tag } from './ui'

export default function OrderCard({ order, cashOpen, open, now, onToggleOpen, onSetNote, onSetDelivery, onToggleFruit, onAddExtra, onPay, onDeliver, onCancel }) {
  const [confirm, setConfirm] = useState(null) // 'entregar' | 'cancelar' | null
  const [adding, setAdding] = useState(false)
  const [extra, setExtra] = useState('')
  const [editingNote, setEditingNote] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [dateDraft, setDateDraft] = useState(order.date)
  const [timeDraft, setTimeDraft] = useState('')
  const due = dueState(order, now)
  const openTimeEditor = () => {
    setDateDraft(order.date)
    setTimeDraft(order.time)
    setEditingTime(true)
  }
  const saveDelivery = () => {
    onSetDelivery(dateDraft, timeDraft)
    setEditingTime(false)
  }
  const [noteDraft, setNoteDraft] = useState('')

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
    <Card as="article" className="!p-0 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggleOpen}
        className="flex w-full min-h-[72px] items-center justify-between gap-3 px-4 py-3 text-left active:bg-fondo/60"
      >
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-bold leading-tight">{order.customer}</h2>
          <p className="mt-0.5 truncate text-[15px] text-suave">{order.product} · {order.qty} {order.qty === 1 ? 'unidad' : 'unidades'}</p>
          {due && !open && (
            <p className={`mt-1 text-[15px] font-bold ${due.tone === 'suave' ? 'text-suave' : due.tone === 'rojo' ? 'text-rojo' : 'text-tinta'}`}>
              {due.tone === 'suave' ? `Entrega ${due.label}` : (
                <span className={`rounded-full px-2.5 py-0.5 ${due.tone === 'rojo' ? 'bg-rojo/12' : 'bg-naranja'}`}>{due.label} · {deliveryText(order)}</span>
              )}
            </p>
          )}
          {order.note && !open && <p className="mt-0.5 truncate text-[15px] font-semibold text-tinta">{order.note}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p className="text-[20px] font-bold leading-tight">{money(order.total)}</p>
            <p className={`mt-0.5 text-[15px] font-bold ${missing === 0 ? 'text-ciruela' : 'text-suave'}`}>{done} de {order.fruits.length}{order.paid ? ' · Pagado' : ''}</p>
          </div>
          <span aria-hidden="true" className={`text-suave transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
        </div>
      </button>

      {open && (
      <div className="anim-open space-y-4 border-t border-borde p-4">
      {editingTime ? (
        <div className="space-y-3 rounded-[14px] bg-fondo p-3">
          <DeliveryPicker date={dateDraft} time={timeDraft} onDate={setDateDraft} onTime={setTimeDraft} min={order.date < todayISO() ? order.date : todayISO()} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setEditingTime(false)}>Cancelar</Button>
            <Button variant="primary" disabled={!dateDraft} className="disabled:opacity-40" onClick={saveDelivery}>Guardar</Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={openTimeEditor} className="flex min-h-12 w-full items-center justify-between gap-4 rounded-[14px] border-2 border-borde px-4 py-2 text-left">
          <span className="shrink-0 font-semibold text-suave">Entrega</span>
          <span className={`text-right font-bold ${due?.tone === 'rojo' ? 'text-rojo' : ''}`}>
            {dayLabel(order.date)}{order.time ? ` · ${order.time}` : ''}
          </span>
        </button>
      )}

      {editingNote ? (
        <div className="space-y-2">
          <textarea
            aria-label="Nota del pedido"
            rows={3}
            maxLength={500}
            autoFocus
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Ubicación, aclaraciones…"
            className="w-full rounded-[14px] border-2 border-borde bg-white px-4 py-3 text-[17px] focus:border-ciruela"
          />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setEditingNote(false)}>Cancelar</Button>
            <Button variant="primary" onClick={() => { onSetNote(noteDraft.trim()); setEditingNote(false) }}>Guardar nota</Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => { setNoteDraft(order.note); setEditingNote(true) }}
          className="block min-h-12 w-full rounded-[14px] bg-naranja/20 px-4 py-3 text-left"
        >
          {order.note
            ? <span className="whitespace-pre-wrap">{order.note}</span>
            : <span className="font-semibold text-suave">+ Agregar nota (ubicación…)</span>}
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        {order.fruits.map((f, i) => (
          <FruitButton key={f.id} fruit={f} onToggle={() => { setConfirm(null); onToggleFruit(i) }} />
        ))}
      </div>

      {adding ? (
        <div className="flex gap-2">
          <Field aria-label="Fruta extra" placeholder="Fruta extra" value={extra} autoFocus onChange={(e) => setExtra(e.target.value)} className="min-h-12" />
          <button type="button" onClick={submitExtra} className="min-h-12 shrink-0 rounded-[14px] bg-ciruela px-5 font-bold text-white active:brightness-90">Agregar</button>
        </div>
      ) : (
        <Button variant="soft" onClick={() => setAdding(true)}>+ Extra</Button>
      )}

      {order.paid ? (
        <div className="flex min-h-12 items-center justify-between rounded-[14px] bg-ciruela/10 px-4">
          <Tag tone="ciruela">Pagado</Tag>
          <span className="font-semibold text-ciruela">{order.paid}</span>
        </div>
      ) : (
        <div className="grid grid-cols-[1.15fr_1fr] gap-2">
          <Button variant="outline" disabled={!cashOpen} className="px-2 disabled:opacity-40" onClick={() => onPay('Efectivo')}>Cobrar efectivo</Button>
          <Button variant="outline" disabled={!cashOpen} className="px-2 disabled:opacity-40" onClick={() => onPay('Transferencia')}>Transferencia</Button>
          {!cashOpen && <p className="col-span-2 text-center text-[15px] font-semibold text-rojo">Abrí la caja para cobrar</p>}
        </div>
      )}

      <Button big variant={confirm === 'entregar' ? 'naranja' : 'primary'} onClick={deliver}>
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
      </div>
      )}
    </Card>
  )
}
