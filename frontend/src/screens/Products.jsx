import { money } from '../format'
import { Button, Card, EmptyState, Tag } from '../components/ui'

export default function Products({ products, pendingByProduct, onOpen, onNew }) {
  return (
    <div className="space-y-3 px-4">
      <Button big variant="naranja" onClick={onNew}>+ Nuevo producto</Button>
      {products.length === 0 && <EmptyState title="Todavía no hay productos" text="Creá tu primera ensalada para poder tomar pedidos." />}
      {products.map((p) => {
        const pending = pendingByProduct[p.id] || 0
        return (
          <button key={p.id} type="button" onClick={() => onOpen(p)} className="block w-full text-left active:brightness-95">
            <Card as="div" className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[22px] font-bold">{p.name}</h2>
                <span className="text-[22px] font-bold text-ciruela">{money(p.price)}</span>
              </div>
              <p className="text-suave">{p.fruits.map((f) => f.name).join(', ')}</p>
              <Tag tone={pending ? 'naranja' : 'gris'}>
                {pending === 0 ? 'Sin pedidos pendientes' : `${pending} ${pending === 1 ? 'pedido pendiente' : 'pedidos pendientes'}`}
              </Tag>
            </Card>
          </button>
        )
      })}
    </div>
  )
}
