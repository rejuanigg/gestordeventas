import { useState } from 'react'
import OrderCard from '../components/OrderCard'
import { Button, EmptyState } from '../components/ui'

export default function Orders({ orders, cashOpen, actions, onNew }) {
  const [openId, setOpenId] = useState(null)
  return (
    <div className="space-y-4 px-4">
      <Button big variant="mango" onClick={onNew}>+ Nuevo pedido</Button>
      {orders.length === 0 ? (
        <EmptyState title="Sin pedidos pendientes" text="Cuando crees un pedido nuevo va a aparecer acá.">
          <Button variant="primary" onClick={onNew}>Crear el primero</Button>
        </EmptyState>
      ) : (
        orders.map((o, i) => (
          <div key={o.id} className="anim-rise" style={{ '--d': `${Math.min(i, 8) * 45}ms` }}>
          <OrderCard
            order={o}
            open={openId === o.id}
            onToggleOpen={() => setOpenId(openId === o.id ? null : o.id)}
            cashOpen={cashOpen}
            onToggleFruit={(i) => actions.toggleFruit(o.id, i)}
            onAddExtra={(name) => actions.addExtra(o.id, name)}
            onSetNote={(n) => actions.setNote(o.id, n)}
            onPay={(m) => actions.pay(o.id, m)}
            onDeliver={(confirm) => actions.deliver(o.id, confirm)}
            onCancel={() => actions.cancel(o.id)}
          />
          </div>
        ))
      )}
    </div>
  )
}
