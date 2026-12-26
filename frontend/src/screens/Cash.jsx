import { useState } from 'react'
import { hour, money, shortDate } from '../format'
import { Button, Card, Field } from '../components/ui'

function Movement({ m }) {
  const out = m.type === 'egreso'
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{m.text}</p>
        <p className="text-[15px] text-suave">{m.time}</p>
      </div>
      <span className={`shrink-0 text-[19px] font-bold ${out ? 'text-rojo' : 'text-verde'}`}>
        {out ? '− ' : '+ '}{money(m.amount)}
      </span>
    </li>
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
                <p className={`font-bold ${diff === 0 ? 'text-verde' : 'text-rojo'}`}>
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
          <span className="text-[19px] font-bold text-mango">{money(sm.transfers_net)}</span>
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
      <LogoutLink onLogout={onLogout} />
    </div>
  )
}
