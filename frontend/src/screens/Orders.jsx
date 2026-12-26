import OrderCard from '../components/OrderCard'
import { Button, EmptyState } from '../components/ui'

export default function Orders({ orders, cashOpen, actions, onNew }) {
  return (
    <div className="space-y-4 px-4">
      <Button big variant="mango" onClick={onNew}>+ Nuevo pedido</Button>
      {orders.length === 0 ? (
        <EmptyState title="Sin pedidos pendientes" text="Cuando crees un pedido nuevo va a aparecer acá.">
          <Button variant="primary" onClick={onNew}>Crear el primero</Button>
        </EmptyState>
      ) : (
        orders.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            cashOpen={cashOpen}
            onToggleFruit={(i) => actions.toggleFruit(o.id, i)}
            onAddExtra={(name) => actions.addExtra(o.id, name)}
            onPay={(m) => actions.pay(o.id, m)}
            onDeliver={(confirm) => actions.deliver(o.id, confirm)}
            onCancel={() => actions.cancel(o.id)}
          />
        ))
      )}
    </div>
  )
}
