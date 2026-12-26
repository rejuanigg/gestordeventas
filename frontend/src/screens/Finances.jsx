import { useState } from 'react'
import { IconBack, IconClose } from '../components/Icons'
import { Button, Card, EmptyState, Field } from '../components/ui'
import { currentMonth, money, monthLabel, parseAmount, shiftMonth, shortDate, todayISO } from '../format'

function MonthSwitcher({ month, onChange }) {
  const btn = 'flex h-12 w-12 items-center justify-center rounded-[14px] bg-white text-verde active:bg-fondo disabled:opacity-30'
  return (
    <div className="flex items-center justify-between">
      <button type="button" aria-label="Mes anterior" className={btn} onClick={() => onChange(shiftMonth(month, -1))}>
        <IconBack />
      </button>
      <p className="text-[19px] font-bold">{monthLabel(month)}</p>
      <button type="button" aria-label="Mes siguiente" disabled={month >= currentMonth()} className={btn} onClick={() => onChange(shiftMonth(month, 1))}>
        <IconBack className="rotate-180" />
      </button>
    </div>
  )
}

function Entry({ e, armed, onDelete }) {
  const out = e.type === 'gasto'
  return (
    <li className="flex items-center justify-between gap-2 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{e.description || e.category}</p>
        <p className="text-[15px] text-suave">{e.category} · {e.user?.name} · {shortDate(e.date)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className={`text-[19px] font-bold ${out ? 'text-rojo' : 'text-verde'}`}>{out ? '− ' : '+ '}{money(e.amount)}</span>
        {armed ? (
          <button type="button" onClick={onDelete} className="min-h-12 rounded-[14px] border-2 border-rojo px-3 font-bold text-rojo">Eliminar</button>
        ) : (
          <button type="button" aria-label="Eliminar movimiento" onClick={onDelete} className="flex h-12 w-12 items-center justify-center rounded-[14px] text-suave active:bg-fondo">
            <IconClose width={20} height={20} />
          </button>
        )}
      </div>
    </li>
  )
}

export default function Finances({ month, onMonth, summary, entries, categories, onAdd, onDelete, onError }) {
  const [type, setType] = useState('gasto')
  const [amount, setAmount] = useState('')
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [date, setDate] = useState(todayISO())
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(null)

  const cats = categories[type] || []
  const chosen = cats.includes(category) ? category : cats[0]

  const pick = (t) => { setType(t); setCategory('') }

  const submit = async () => {
    const a = parseAmount(amount)
    if (!a || Number(a) <= 0) return onError('Ingresá un monto válido.')
    setBusy(true)
    const ok = await onAdd({ type, amount: a, category: chosen, description: text.trim() || null, date })
    setBusy(false)
    if (ok) { setAmount(''); setText('') }
  }

  const seg = (on, tone) => `min-h-14 rounded-[14px] font-bold ${on ? (tone === 'rojo' ? 'bg-rojo text-white' : 'bg-verde text-white') : 'bg-fondo text-suave'}`
  const expensesByCat = (summary?.by_category || []).filter((c) => c.type === 'gasto')

  return (
    <div className="space-y-5 px-4">
      <MonthSwitcher month={month} onChange={onMonth} />

      <section className="rounded-[20px] bg-tinta p-5 text-white">
        <p className="text-[15px] font-semibold text-white/70">Balance del mes</p>
        <p className="mt-1 text-[40px] font-bold leading-none">{money(summary?.balance ?? 0)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-3">
          <div>
            <p className="text-white/70">Ingresos</p>
            <p className="text-[19px] font-bold text-mango">{money(summary?.income ?? 0)}</p>
          </div>
          <div>
            <p className="text-white/70">Gastos</p>
            <p className="text-[19px] font-bold">{money(summary?.expenses ?? 0)}</p>
          </div>
        </div>
      </section>

      {summary && summary.by_user.length > 1 && (
        <Card as="div" className="space-y-2">
          <p className="text-[15px] font-semibold text-suave">Por persona</p>
          {summary.by_user.map((u) => (
            <div key={u.user_id} className="flex items-center justify-between gap-3">
              <span className="font-bold">{u.name}</span>
              <span className="text-right leading-snug text-suave">
                Gastó <b className="text-tinta">{money(u.expenses)}</b>
                <br />
                Ingresó <b className="text-tinta">{money(u.income)}</b>
              </span>
            </div>
          ))}
        </Card>
      )}

      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-2 rounded-[16px] bg-fondo p-1" role="radiogroup" aria-label="Tipo">
          <button type="button" role="radio" aria-checked={type === 'gasto'} className={seg(type === 'gasto', 'rojo')} onClick={() => pick('gasto')}>− Gasto</button>
          <button type="button" role="radio" aria-checked={type === 'ingreso'} className={seg(type === 'ingreso', 'verde')} onClick={() => pick('ingreso')}>+ Ingreso</button>
        </div>
        <Field label="Monto" inputMode="decimal" placeholder="$ 0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Field label="Descripción (opcional)" placeholder="Ej: supermercado" value={text} onChange={(e) => setText(e.target.value)} />
        <div>
          <p className="mb-1.5 text-[15px] font-semibold text-suave">Categoría</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoría">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === chosen}
                onClick={() => setCategory(c)}
                className={`min-h-12 rounded-[14px] border-2 px-4 font-semibold ${c === chosen ? 'border-verde bg-verde/10 text-verde' : 'border-borde bg-white'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <Field label="Fecha" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Button big variant={type === 'gasto' ? 'danger' : 'primary'} disabled={busy} className="disabled:opacity-40" onClick={submit}>
          {type === 'gasto' ? 'Guardar gasto' : 'Guardar ingreso'}
        </Button>
      </Card>

      {expensesByCat.length > 0 && (
        <section>
          <h2 className="mb-1 text-[22px] font-bold">Gastos por categoría</h2>
          <Card as="div" className="py-1">
            <ul className="divide-y divide-borde">
              {expensesByCat.map((c) => (
                <li key={c.category} className="flex items-center justify-between py-3">
                  <span className="font-semibold">{c.category}</span>
                  <span className="font-bold">{money(c.total)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      <section>
        <h2 className="mb-1 text-[22px] font-bold">Movimientos</h2>
        {entries.length === 0 ? (
          <EmptyState title="Sin movimientos" text="Los gastos e ingresos de este mes aparecen acá." />
        ) : (
          <Card as="div" className="py-1">
            <ul className="divide-y divide-borde">
              {entries.map((e) => (
                <Entry
                  key={e.id}
                  e={e}
                  armed={armed === e.id}
                  onDelete={() => (armed === e.id ? (setArmed(null), onDelete(e.id)) : setArmed(e.id))}
                />
              ))}
            </ul>
          </Card>
        )}
        {armed && <p className="mt-2 text-center text-[15px] font-semibold text-rojo">Tocá de nuevo para eliminar</p>}
      </section>
    </div>
  )
}
