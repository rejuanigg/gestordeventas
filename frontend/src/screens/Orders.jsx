import { useState } from 'react'
import OrderCard from '../components/OrderCard'
import { Button, EmptyState } from '../components/ui'
import { byDelivery, orderDayHeading, todayISO } from '../format'
import { useNow } from '../useNow'

export default function Orders({ orders, cashOpen, actions, onNew }) {
  const [openId, setOpenId] = useState(null)
  const now = useNow()

  // Pedidos agrupados por día de entrega, de más próximo a más lejano.
  const groups = []
  for (const o of [...orders].sort(byDelivery)) {
    const last = groups[groups.length - 1]
    if (last && last.date === o.date) last.orders.push(o)
    else groups.push({ date: o.date, orders: [o] })
  }
  let order = 0
  return (
    <div className="space-y-4 px-4">
      <Button big variant="naranja" onClick={onNew}>+ Nuevo pedido</Button>
      {orders.length === 0 ? (
        <EmptyState title="Sin pedidos pendientes" text="Cuando crees un pedido nuevo va a aparecer acá.">
          <Button variant="primary" onClick={onNew}>Crear el primero</Button>
        </EmptyState>
      ) : (
        groups.map((g) => (
          <section key={g.date} className="space-y-3">
            <h2 className="flex items-baseline justify-between px-1 text-[17px] font-bold text-suave">
              <span className={g.date < todayISO() ? 'text-rojo' : ''}>{orderDayHeading(g.date)}</span>
              <span className="text-[15px]">{g.orders.length} {g.orders.length === 1 ? 'pedido' : 'pedidos'}</span>
            </h2>
            {g.orders.map((o) => (
              <div key={o.id} className="anim-rise" style={{ '--d': `${Math.min(order++, 8) * 45}ms` }}>
                <OrderCard
                  order={o}
                  now={now}
                  open={openId === o.id}
                  onToggleOpen={() => setOpenId(openId === o.id ? null : o.id)}
                  cashOpen={cashOpen}
                  onToggleFruit={(i) => actions.toggleFruit(o.id, i)}
                  onAddExtra={(name) => actions.addExtra(o.id, name)}
                  onSetDelivery={(date, time) => actions.setDelivery(o.id, date, time)}
                  onSetNote={(n) => actions.setNote(o.id, n)}
                  onPay={(m) => actions.pay(o.id, m)}
                  onDeliver={(confirm) => actions.deliver(o.id, confirm)}
                  onCancel={() => actions.cancel(o.id)}
                />
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  )
}
