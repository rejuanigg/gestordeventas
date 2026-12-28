import { useState } from 'react'
import { deliveryText, dueState, money, todayISO, tomorrowISO } from '../format'
import FruitButton from './FruitButton'
import { Button, Card, Field, Tag } from './ui'

export default function OrderCard({ order, cashOpen, open, now, onToggleOpen, onSetNote, onSetDelivery, onToggleFruit, onAddExtra, onPay, onDeliver, onCancel }) {
  const [confirm, setConfirm] = useState(null) // 'entregar' | 'cancelar' | null
  const [adding, setAdding] = useState(false)
  const [extra, setExtra] = useState('')
  const [editingNote, setEditingNote] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [dayDraft, setDayDraft] = useState('hoy')
  const [timeDraft, setTimeDraft] = useState('')
  const due = dueState(order, now)
  const openTimeEditor = () => {
    setDayDraft(order.date === todayISO() ? 'hoy' : order.date === tomorrowISO() ? 'manana' : 'otro')
    setTimeDraft(order.time)
    setEditingTime(true)
  }
  const saveTime = (time) => {
    const date = dayDraft === 'hoy' ? todayISO() : dayDraft === 'manana' ? tomorrowISO() : order.date
    onSetDelivery(date, time)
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
                <span className={`rounded-full px-2.5 py-0.5 ${due.tone === 'rojo' ? 'bg-rojo/12' : 'bg-mango'}`}>{due.label} · {deliveryText(order)}</span>
              )}
            </p>
          )}
          {order.note && !open && <p className="mt-0.5 truncate text-[15px] font-semibold text-tinta">{order.note}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p className="text-[20px] font-bold leading-tight">{money(order.total)}</p>
            <p className={`mt-0.5 text-[15px] font-bold ${missing === 0 ? 'text-verde' : 'text-suave'}`}>{done} de {order.fruits.length}{order.paid ? ' · Pagado' : ''}</p>
          </div>
          <span aria-hidden="true" className={`text-suave transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
        </div>
      </button>

      {open && (
      <div className="anim-open space-y-4 border-t border-borde p-4">
      {editingTime ? (
        <div className="space-y-2 rounded-[14px] bg-fondo p-3">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Día de entrega">
            {[['hoy', 'Hoy'], ['manana', 'Mañana']].map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={dayDraft === k}
                onClick={() => setDayDraft(k)}
                className={`min-h-12 rounded-[12px] border-2 font-bold ${dayDraft === k ? 'border-verde bg-verde text-white' : 'border-borde bg-white text-suave'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Field aria-label="Hora de entrega" type="time" value={timeDraft} autoFocus onChange={(e) => setTimeDraft(e.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" onClick={() => setEditingTime(false)}>Cancelar</Button>
            <Button variant="dangerOutline" disabled={!order.time} className="disabled:opacity-40" onClick={() => saveTime('')}>Quitar</Button>
            <Button variant="primary" disabled={!timeDraft} className="disabled:opacity-40" onClick={() => saveTime(timeDraft)}>Guardar</Button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={openTimeEditor} className="flex min-h-12 w-full items-center justify-between rounded-[14px] border-2 border-borde px-4 py-2 text-left">
          <span className="font-semibold text-suave">Entrega</span>
          <span className={`font-bold ${due?.tone === 'rojo' ? 'text-rojo' : ''}`}>
            {order.time ? deliveryText(order) : '+ Agregar horario'}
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
            className="w-full rounded-[14px] border-2 border-borde bg-white px-4 py-3 text-[17px] focus:border-verde"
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
          className="block min-h-12 w-full rounded-[14px] bg-mango/20 px-4 py-3 text-left"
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
      </div>
      )}
    </Card>
  )
}
