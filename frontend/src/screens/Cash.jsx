import { useEffect, useState } from 'react'
import { hour, money, shortDate } from '../format'
import { Button, Card, Field } from '../components/ui'
import { disablePush, enablePush, pushActive, pushUnavailableReason } from '../push'
import { playSound, setSoundOn, soundOn } from '../sound'

function Movement({ m }) {
  const out = m.type === 'egreso'
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{m.text}</p>
        <p className="text-[15px] text-suave">{m.time}</p>
      </div>
      <span className={`shrink-0 text-[19px] font-bold ${out ? 'text-rojo' : 'text-ciruela'}`}>
        {out ? '− ' : '+ '}{money(m.amount)}
      </span>
    </li>
  )
}

function SoundToggle() {
  const [on, setOn] = useState(soundOn())
  const toggle = () => {
    const next = !on
    setSoundOn(next)
    setOn(next)
    if (next) playSound('ingreso') // vista previa
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={toggle}
      className="flex min-h-14 w-full items-center justify-between rounded-[16px] bg-white px-4 font-semibold"
    >
      Sonido de ingresos y egresos
      <span className={`relative h-8 w-14 rounded-full transition-colors duration-200 ${on ? 'bg-ciruela' : 'bg-borde'}`}>
        <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all duration-200 ${on ? 'left-7' : 'left-1'}`} />
      </span>
    </button>
  )
}

function Switch({ on }) {
  return (
    <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-ciruela' : 'bg-borde'}`}>
      <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all duration-200 ${on ? 'left-7' : 'left-1'}`} />
    </span>
  )
}

// Avisos de pedidos próximos a su hora (notificación push en este dispositivo).
function PushToggle() {
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const unavailable = pushUnavailableReason()

  useEffect(() => { pushActive().then(setOn).catch(() => {}) }, [])

  const toggle = async () => {
    setBusy(true)
    setMessage('')
    try {
      if (on) { await disablePush(); setOn(false) } else { await enablePush(); setOn(true) }
    } catch (e) {
      setMessage(e.message || 'No se pudo cambiar el aviso.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={Boolean(unavailable) || busy}
        onClick={toggle}
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[16px] bg-white px-4 text-left font-semibold disabled:opacity-50"
      >
        <span>Avisos de pedidos<span className="block text-[15px] font-normal text-suave">30 min antes de la hora de entrega</span></span>
        <Switch on={on} />
      </button>
      {(unavailable || message) && <p className="px-1 text-[15px] font-semibold text-rojo">{unavailable || message}</p>}
    </div>
  )
}

function LogoutLink({ onLogout }) {
  return (
    <button type="button" onClick={onLogout} className="mx-auto flex min-h-12 items-center px-4 font-bold text-suave underline underline-offset-4">
      Cerrar sesión
    </button>
  )
}

function ClosedList({ closed }) {
  return (
    <section>
      <h2 className="mb-2 text-[22px] font-bold">Cajas cerradas</h2>
      <div className="space-y-2">
        {closed.length === 0 && <Card><p className="text-suave">Todavía no hay cajas cerradas.</p></Card>}
        {closed.map((c) => {
          const diff = Number(c.difference)
          return (
            <Card key={c.id} as="article" className="space-y-1">
              <div className="flex items-baseline justify-between">
                <p className="text-[19px] font-bold">{shortDate(c.closed_at)}</p>
                <p className={`font-bold ${diff === 0 ? 'text-ciruela' : 'text-rojo'}`}>
                  {diff === 0 ? 'Sin diferencia' : `Diferencia ${diff < 0 ? '− ' : '+ '}${money(Math.abs(diff))}`}
                </p>
              </div>
              <p className="text-suave">Efectivo {money(c.counted_cash)} · Transferencias {money(c.transfers_total)}</p>
            </Card>
          )
        })}
      </div>
    </section>
  )
}

export default function Cash({ register, movements, closed, onOpen, onClose, onMovement, onLogout }) {
  const open = Boolean(register)
  const [amount, setAmount] = useState('')
  const [text, setText] = useState('')
  const [counting, setCounting] = useState(false)
  const [opening, setOpening] = useState('')
  const [counted, setCounted] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn) => { setBusy(true); try { return await fn() } finally { setBusy(false) } }

  if (!open) {
    return (
      <div className="space-y-5 px-4">
        <Card className="space-y-4">
          <div>
            <h2 className="text-[22px] font-bold">La caja está cerrada</h2>
            <p className="mt-1 text-suave">Abrila con el efectivo que hay para empezar a cobrar.</p>
          </div>
          <Field label="Monto inicial" inputMode="decimal" placeholder="$ 0" value={opening} onChange={(e) => setOpening(e.target.value)} />
          <Button big disabled={busy} className="disabled:opacity-40" onClick={() => run(() => onOpen(opening))}>Abrir caja</Button>
        </Card>
        <ClosedList closed={closed} />
        <PushToggle />
        <SoundToggle />
        <LogoutLink onLogout={onLogout} />
      </div>
    )
  }

  const submit = async (type) => {
    const ok = await run(() => onMovement(type, amount, text.trim() || (type === 'ingreso' ? 'Ingreso manual' : 'Egreso manual')))
    if (ok) { setAmount(''); setText('') }
  }

  const sm = register.summary

  return (
    <div className="space-y-5 px-4">
      <section className="rounded-[20px] bg-tinta p-5 text-white">
        <p className="text-[15px] font-semibold text-white/70">Efectivo esperado</p>
        <p className="mt-1 text-[40px] font-bold leading-none">{money(sm.expected_cash)}</p>
        <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3">
          <span className="text-white/70">Transferencias</span>
          <span className="text-[19px] font-bold text-naranja">{money(sm.transfers_net)}</span>
        </div>
        <p className="mt-2 text-[15px] text-white/60">Inicial {money(register.opening_amount)} · abierta {hour(register.opened_at)}</p>
      </section>

      <Card className="space-y-3">
        <Field label="Monto" inputMode="decimal" placeholder="$ 0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Field label="Descripción" placeholder="Ej: compra de fruta" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Button big variant="primary" disabled={busy} onClick={() => submit('ingreso')}>+ Ingreso</Button>
          <Button big variant="danger" disabled={busy} onClick={() => submit('egreso')}>− Egreso</Button>
        </div>
      </Card>

      <section>
        <h2 className="mb-1 text-[22px] font-bold">Movimientos de hoy</h2>
        <Card as="div" className="py-1">
          {movements.length === 0 && <p className="py-3 text-suave">Todavía no hay movimientos.</p>}
          <ul className="divide-y divide-borde">{movements.map((m) => <Movement key={m.id} m={m} />)}</ul>
        </Card>
      </section>

      {counting ? (
        <Card className="space-y-3">
          <Field label="Efectivo contado" inputMode="decimal" placeholder="$ 0" autoFocus value={counted} onChange={(e) => setCounted(e.target.value)} />
          <p className="text-[15px] text-suave">El sistema calcula el esperado y la diferencia.</p>
          <Button variant="dangerOutline" disabled={busy} onClick={async () => { if (await run(() => onClose(counted))) { setCounting(false); setCounted('') } }}>Confirmar cierre</Button>
          <Button variant="soft" onClick={() => setCounting(false)}>Volver</Button>
        </Card>
      ) : (
        <Button variant="dangerOutline" onClick={() => setCounting(true)}>Cerrar caja</Button>
      )}

      <ClosedList closed={closed} />
      <PushToggle />
      <SoundToggle />
      <LogoutLink onLogout={onLogout} />
    </div>
  )
}
