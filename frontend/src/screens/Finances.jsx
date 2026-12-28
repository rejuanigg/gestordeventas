import { useState } from 'react'
import { IconBack, IconClose } from '../components/Icons'
import { Button, Card, EmptyState, Field } from '../components/ui'
import { dayLabel, dayNumber, isLatestPeriod, money, parseAmount, periodLabel, periodName, shiftPeriod, todayISO, weekdayInitial } from '../format'

const KINDS = [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']]

function Segmented({ value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-[16px] bg-white p-1" role="radiogroup" aria-label="Período">
      {KINDS.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={`min-h-12 rounded-[12px] font-bold ${value === k ? 'bg-ciruela text-white' : 'text-suave'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Navigator({ view, onView }) {
  const btn = 'flex h-12 w-12 items-center justify-center rounded-[14px] bg-white text-ciruela active:bg-fondo disabled:opacity-30'
  const go = (delta) => onView({ ...view, date: shiftPeriod(view.kind, view.date, delta) })
  const latest = isLatestPeriod(view.kind, view.date)
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="Anterior" className={btn} onClick={() => go(-1)}>
        <IconBack />
      </button>
      <div className="text-center">
        <p className="text-[19px] font-bold leading-tight">{periodLabel(view.kind, view.date)}</p>
        {!latest && (
          <button type="button" onClick={() => onView({ ...view, date: todayISO() })} className="text-[15px] font-semibold text-ciruela underline underline-offset-4">
            Volver a hoy
          </button>
        )}
      </div>
      <button type="button" aria-label="Siguiente" disabled={latest} className={btn} onClick={() => go(1)}>
        <IconBack className="rotate-180" />
      </button>
    </div>
  )
}

function Bar({ value, max, className = 'bg-ciruela' }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-fondo">
      <div className={`anim-grow-x h-full rounded-full ${className}`} style={{ width: `${max > 0 ? Math.max((value / max) * 100, value > 0 ? 3 : 0) : 0}%` }} />
    </div>
  )
}

// Gastos de cada día del período; tocar una barra abre ese día.
function DayChart({ days, kind, onPick }) {
  const max = Math.max(...days.map((d) => Number(d.expenses)), 0)
  if (max === 0) return null
  const today = todayISO()
  return (
    <Card as="div" className="space-y-2">
      <p className="text-[15px] font-semibold text-suave">Gastos por día</p>
      <div className="flex h-32 items-end gap-[3px]">
        {days.map((d, i) => {
          const v = Number(d.expenses)
          return (
            <button
              key={d.date}
              type="button"
              aria-label={`${dayLabel(d.date)}: ${money(v)}`}
              disabled={d.date > today}
              onClick={() => onPick(d.date)}
              className="flex h-full min-w-0 flex-1 flex-col justify-end disabled:cursor-default"
            >
              <span
                className={`anim-grow-y block w-full rounded-t-[4px] ${d.date === today ? 'bg-naranja' : 'bg-ciruela'}`}
                style={{ '--d': `${Math.min(i, 31) * 15}ms`, height: v > 0 ? `${Math.max((v / max) * 100, 4)}%` : '2px', opacity: v > 0 ? 1 : 0.2 }}
              />
            </button>
          )
        })}
      </div>
      <div className="flex gap-[3px] text-center text-[13px] text-suave">
        {days.map((d, i) => (
          <span key={d.date} className="min-w-0 flex-1">
            {kind === 'semana' ? weekdayInitial(d.date) : (dayNumber(d.date) % 5 === 1 || i === days.length - 1 ? dayNumber(d.date) : '')}
          </span>
        ))}
      </div>
    </Card>
  )
}

function Entry({ e, armed, onDelete }) {
  const out = e.type === 'gasto'
  return (
    <li className="flex items-center justify-between gap-2 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{e.description || e.category}</p>
        <p className="truncate text-[15px] text-suave">{e.category} · {e.user?.name}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className={`text-[19px] font-bold ${out ? 'text-rojo' : 'text-ciruela'}`}>{out ? '− ' : '+ '}{money(e.amount)}</span>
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

function EntryForm({ categories, defaultDate, onAdd, onError, onDone }) {
  const [type, setType] = useState('gasto')
  const [amount, setAmount] = useState('')
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [busy, setBusy] = useState(false)

  const cats = categories[type] || []
  const chosen = cats.includes(category) ? category : cats[0]
  const seg = (on, tone) => `min-h-14 rounded-[14px] font-bold ${on ? (tone === 'rojo' ? 'bg-rojo text-white' : 'bg-ciruela text-white') : 'bg-fondo text-suave'}`

  const submit = async () => {
    const a = parseAmount(amount)
    if (!a || Number(a) <= 0) return onError('Ingresá un monto válido.')
    setBusy(true)
    const ok = await onAdd({ type, amount: a, category: chosen, description: text.trim() || null, date })
    setBusy(false)
    if (ok) onDone()
  }

  return (
    <Card className="space-y-3">
      <div className="grid grid-cols-2 gap-2 rounded-[16px] bg-fondo p-1" role="radiogroup" aria-label="Tipo">
        <button type="button" role="radio" aria-checked={type === 'gasto'} className={seg(type === 'gasto', 'rojo')} onClick={() => { setType('gasto'); setCategory('') }}>− Gasto</button>
        <button type="button" role="radio" aria-checked={type === 'ingreso'} className={seg(type === 'ingreso', 'ciruela')} onClick={() => { setType('ingreso'); setCategory('') }}>+ Ingreso</button>
      </div>
      <Field label="Monto" inputMode="decimal" placeholder="$ 0" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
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
              className={`min-h-12 rounded-[14px] border-2 px-4 font-semibold ${c === chosen ? 'border-ciruela bg-ciruela/10 text-ciruela' : 'border-borde bg-white'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <Field label="Fecha" type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
      <div className="grid grid-cols-[1fr_1.6fr] gap-2">
        <Button variant="outline" onClick={onDone}>Cancelar</Button>
        <Button big variant={type === 'gasto' ? 'danger' : 'primary'} disabled={busy} className="disabled:opacity-40" onClick={submit}>
          {type === 'gasto' ? 'Guardar gasto' : 'Guardar ingreso'}
        </Button>
      </div>
    </Card>
  )
}

export default function Finances({ view, onView, person, onPerson, summary, entries, categories, onAdd, onDelete, onError }) {
  const [adding, setAdding] = useState(false)
  const [armed, setArmed] = useState(null)

  const people = summary?.by_user || []
  const who = people.find((u) => u.user_id === person)
  const expensesByCat = (summary?.by_category || []).filter((c) => c.type === 'gasto')
  const maxCat = Math.max(...expensesByCat.map((c) => Number(c.total)), 0)
  const maxPerson = Math.max(...people.map((u) => Number(u.expenses)), 0)
  const days = summary?.by_day || []

  // Movimientos agrupados por día, con el gasto de cada día.
  const groups = []
  for (const e of entries) {
    const last = groups[groups.length - 1]
    if (last && last.date === e.date) last.items.push(e)
    else groups.push({ date: e.date, items: [e] })
  }
  const spent = (items) => items.filter((e) => e.type === 'gasto').reduce((t, e) => t + Number(e.amount), 0)

  return (
    <div className="space-y-4 px-4">
      <Segmented value={view.kind} onChange={(kind) => onView({ ...view, kind })} />
      <Navigator view={view} onView={onView} />

      {people.length > 1 && (
        <div className="flex gap-2 overflow-x-auto" role="radiogroup" aria-label="Persona">
          {[{ user_id: null, name: 'Todos' }, ...people].map((u) => (
            <button
              key={u.user_id ?? 'todos'}
              type="button"
              role="radio"
              aria-checked={person === u.user_id}
              onClick={() => onPerson(u.user_id)}
              className={`min-h-12 shrink-0 rounded-[14px] border-2 px-5 font-bold ${person === u.user_id ? 'border-ciruela bg-ciruela text-white' : 'border-borde bg-white'}`}
            >
              {u.name}
            </button>
          ))}
        </div>
      )}

      <section className="rounded-[20px] bg-tinta p-5 text-white">
        <p className="text-[15px] font-semibold text-white/70">Gastos {periodName[view.kind]}{who ? ` · ${who.name}` : ''}</p>
        <p className="mt-1 text-[40px] font-bold leading-none">{money(summary?.expenses ?? 0)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-3">
          <div>
            <p className="text-white/70">Ingresos</p>
            <p className="text-[19px] font-bold text-naranja">{money(summary?.income ?? 0)}</p>
          </div>
          <div>
            <p className="text-white/70">Balance</p>
            <p className="text-[19px] font-bold">{money(summary?.balance ?? 0)}</p>
          </div>
        </div>
      </section>

      {adding ? (
        <EntryForm categories={categories} defaultDate={view.kind === 'dia' ? view.date : todayISO()} onAdd={onAdd} onError={onError} onDone={() => setAdding(false)} />
      ) : (
        <Button big variant="naranja" onClick={() => setAdding(true)}>+ Registrar gasto o ingreso</Button>
      )}

      {view.kind !== 'dia' && <DayChart days={days} kind={view.kind} onPick={(date) => onView({ kind: 'dia', date })} />}

      {people.length > 1 && !person && Number(summary?.expenses) > 0 && (
        <Card as="div" className="space-y-3">
          <p className="text-[15px] font-semibold text-suave">Gasto de cada uno</p>
          {people.map((u) => (
            <div key={u.user_id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{u.name}</span>
                <span className="font-bold">{money(u.expenses)}</span>
              </div>
              <Bar value={Number(u.expenses)} max={maxPerson} />
            </div>
          ))}
        </Card>
      )}

      {expensesByCat.length > 0 && (
        <section>
          <h2 className="mb-1 text-[22px] font-bold">Gastos por categoría</h2>
          <Card as="div" className="space-y-3">
            {expensesByCat.map((c) => (
              <div key={c.category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{c.category}</span>
                  <span className="font-bold">{money(c.total)}</span>
                </div>
                <Bar value={Number(c.total)} max={maxCat} className="bg-naranja" />
              </div>
            ))}
          </Card>
        </section>
      )}

      <section>
        <h2 className="mb-1 text-[22px] font-bold">Movimientos</h2>
        {entries.length === 0 ? (
          <EmptyState title="Sin movimientos" text="Los gastos e ingresos de este período aparecen acá." />
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.date}>
                {view.kind !== 'dia' && (
                  <div className="mb-1 flex items-baseline justify-between px-1">
                    <h3 className="font-bold">{dayLabel(g.date)}</h3>
                    {spent(g.items) > 0 && <span className="text-[15px] font-semibold text-suave">Gastos {money(spent(g.items))}</span>}
                  </div>
                )}
                <Card as="div" className="py-1">
                  <ul className="divide-y divide-borde">
                    {g.items.map((e) => (
                      <Entry
                        key={e.id}
                        e={e}
                        armed={armed === e.id}
                        onDelete={() => (armed === e.id ? (setArmed(null), onDelete(e.id)) : setArmed(e.id))}
                      />
                    ))}
                  </ul>
                </Card>
              </div>
            ))}
          </div>
        )}
        {armed && <p className="mt-2 text-center text-[15px] font-semibold text-rojo">Tocá de nuevo para eliminar</p>}
      </section>
    </div>
  )
}
