import { IconCash, IconOrders, IconProducts, IconWallet } from './Icons'

const items = [
  { id: 'pedidos', label: 'Pedidos', Icon: IconOrders },
  { id: 'productos', label: 'Productos', Icon: IconProducts },
  { id: 'caja', label: 'Caja', Icon: IconCash },
  { id: 'gastos', label: 'Gastos', Icon: IconWallet },
]

export default function BottomNav({ active, onChange }) {
  return (
    <nav aria-label="Menú principal" className="fixed bottom-0 left-1/2 z-20 w-full max-w-[390px] -translate-x-1/2 border-t border-borde bg-white px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
      <ul className="grid grid-cols-4 gap-1.5">
        {items.map(({ id, label, Icon }) => {
          const on = active === id
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-[16px] text-[14px] font-bold transition duration-200 active:scale-95 ${
                  on ? 'bg-ciruela text-white' : 'text-suave active:bg-fondo'
                }`}
              >
                <Icon />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
