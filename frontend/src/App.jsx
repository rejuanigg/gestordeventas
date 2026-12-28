import { useCallback, useEffect, useState } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from './api'
import BottomNav from './components/BottomNav'
import Header from './components/Header'
import Toast from './components/Toast'
import { parseAmount, todayISO, toMovement, toOrder } from './format'
import Cash from './screens/Cash'
import Finances from './screens/Finances'
import { playSound } from './sound'
import Splash from './components/Splash'
import Login from './screens/Login'
import NewOrder from './screens/NewOrder'
import Orders from './screens/Orders'
import NewProduct from './screens/NewProduct'
import ProductDetail from './screens/ProductDetail'
import Products from './screens/Products'

export default function App() {
  return (
    <>
      <Splash />
      <Root />
    </>
  )
}

function Root() {
  const [logged, setLogged] = useState(Boolean(getToken()))

  const logout = useCallback(() => { setToken(null); setLogged(false) }, [])
  useEffect(() => setUnauthorizedHandler(logout), [logout])

  if (!logged) {
    return (
      <Login
        onLogin={async (email, password) => {
          const res = await api.post('/login', { email, password })
          setToken(res.token)
          setLogged(true)
        }}
      />
    )
  }
  return <Main onLogout={async () => { await api.post('/logout').catch(() => {}); logout() }} />
}

function Main({ onLogout }) {
  const [tab, setTab] = useState('pedidos')
  const [sub, setSub] = useState(null) // 'nuevo' | { producto: id }
  const [orders, setOrders] = useState([])
  const [catalog, setCatalog] = useState([])
  const [register, setRegister] = useState(null)
  const [movements, setMovements] = useState([])
  const [closed, setClosed] = useState([])
  const [view, setView] = useState({ kind: 'dia', date: todayISO() })
  const [person, setPerson] = useState(null)
  const [summary, setSummary] = useState(null)
  const [entries, setEntries] = useState([])
  const [categories, setCategories] = useState({ gasto: [], ingreso: [] })
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState('')
  const closeToast = useCallback(() => setToast(''), [])
  const fail = useCallback((msg) => setToast(msg), [])

  // Ejecuta una acción de la API; ante un error muestra el mensaje del servidor.
  const attempt = async (fn, okMessage) => {
    try {
      const res = await fn()
      if (okMessage) setToast(okMessage)
      return res ?? true
    } catch (e) {
      fail(e.message)
      return false
    }
  }

  const loadCash = useCallback(async () => {
    let current = null
    try {
      current = (await api.get('/cash-registers/current')).data
    } catch (e) {
      if (e.status !== 404) throw e
    }
    setRegister(current)
    setMovements(current ? (await api.get(`/cash-registers/${current.id}/movements?per_page=100`)).data.map(toMovement) : [])
    const all = await api.get('/cash-registers?per_page=10')
    setClosed(all.data.filter((r) => r.status === 'cerrada'))
  }, [])

  const loadOrders = useCallback(async () => {
    setOrders((await api.get('/orders?status=pendiente&per_page=100')).data.reverse().map(toOrder))
  }, [])

  const loadFinances = useCallback(async (v, userId) => {
    const q = `period=${v.kind}&date=${v.date}${userId ? `&user_id=${userId}` : ''}`
    const [s, list] = await Promise.all([api.get(`/finances/summary?${q}`), api.get(`/finances?${q}&per_page=200`)])
    setSummary(s.data)
    setEntries(list.data)
  }, [])

  useEffect(() => {
    api.get('/finances/categories').then((r) => setCategories(r.data)).catch((e) => fail(e.message))
  }, [fail])

  useEffect(() => {
    loadFinances(view, person).catch((e) => fail(e.message))
  }, [view, person, loadFinances, fail])

  useEffect(() => {
    Promise.all([
      loadOrders(),
      api.get('/products?active=1').then((r) => setCatalog(r.data.map((p) => ({ ...p, price: Number(p.price) })))),
      loadCash(),
    ]).catch((e) => fail(e.message)).finally(() => setReady(true))
  }, [loadOrders, loadCash, fail])

  const go = (t) => { setTab(t); setSub(null) }
  const patch = (id, fn) => setOrders((os) => os.map((o) => (o.id === id ? fn(o) : o)))
  const replace = (o) => patch(o.id, () => toOrder(o))
  const withoutOrder = (id) => setOrders((os) => os.filter((o) => o.id !== id))
  const orderOf = (id) => orders.find((o) => o.id === id)

  const actions = {
    toggleFruit: async (id, i) => {
      const fruit = orderOf(id).fruits[i]
      const set = (checked) => patch(id, (o) => ({ ...o, fruits: o.fruits.map((f, j) => (j === i ? { ...f, checked } : f)) }))
      set(!fruit.checked) // optimista; se revierte si falla
      if (!(await attempt(() => api.patch(`/orders/${id}/fruits/${fruit.id}`, { checked: !fruit.checked })))) set(fruit.checked)
    },
    addExtra: async (id, name) => {
      const fruit = await attempt(() => api.post(`/orders/${id}/fruits`, { name }), `Extra agregado: ${name}`)
      if (fruit) patch(id, (o) => ({ ...o, fruits: [...o.fruits, { id: fruit.data.id, name: fruit.data.name, checked: false, extra: true }] }))
    },
    setNote: async (id, note) => {
      const res = await attempt(() => api.patch(`/orders/${id}`, { note: note || null }), 'Nota guardada')
      if (res) patch(id, (o) => ({ ...o, note: res.data.note || '' }))
    },
    setDelivery: async (id, date, time) => {
      const res = await attempt(() => api.patch(`/orders/${id}`, { delivery_date: date, delivery_time: time || null }), time ? 'Horario guardado' : 'Horario quitado')
      if (res) patch(id, (o) => ({ ...o, date: res.data.delivery_date, time: res.data.delivery_time || '' }))
    },
    pay: async (id, m) => {
      const res = await attempt(() => api.post(`/orders/${id}/pay`, { method: m.toLowerCase() }), `Cobro registrado · ${m}`)
      if (res) { playSound('ingreso'); replace(res.data); loadCash().catch((e) => fail(e.message)) }
    },
    deliver: async (id, confirm) => {
      if (await attempt(() => api.post(`/orders/${id}/deliver`, { confirm }), 'Pedido entregado')) withoutOrder(id)
    },
    cancel: async (id) => {
      const wasPaid = Boolean(orderOf(id)?.paid)
      if (await attempt(() => api.post(`/orders/${id}/cancel`), 'Pedido cancelado')) {
        if (wasPaid) playSound('egreso') // se devolvió el cobro
        withoutOrder(id)
        loadCash().catch((e) => fail(e.message)) // por si generó una devolución
      }
    },
  }

  const createOrder = async (customer, product, qty, note, delivery) => {
    const res = await attempt(() => api.post('/orders', {
      customer_name: customer, product_id: product.id, quantity: qty, note: note || null,
      delivery_date: delivery?.date || todayISO(), delivery_time: delivery?.time || null,
    }), 'Pedido creado')
    if (!res) return false
    setOrders((os) => [toOrder(res.data), ...os])
    go('pedidos')
    return true
  }

  const product = sub?.producto ? catalog.find((p) => p.id === sub.producto) : null
  const updateProduct = (p) => setCatalog((c) => c.map((x) => (x.id === p.id ? { ...p, price: Number(p.price) } : x)))
  const pendingByProduct = orders.reduce((acc, o) => ({ ...acc, [o.productId]: (acc[o.productId] || 0) + 1 }), {})

  let title = { pedidos: 'Pedidos', productos: 'Productos', caja: 'Caja', gastos: 'Gastos' }[tab]
  let onBack = null
  let screen
  if (!ready) {
    screen = <p className="px-4 font-semibold text-suave">Cargando…</p>
  } else if (tab === 'pedidos' && sub === 'nuevo') {
    title = 'Nuevo pedido'
    onBack = () => setSub(null)
    screen = <NewOrder products={catalog} onCreate={createOrder} />
  } else if (tab === 'productos' && sub === 'nuevo-producto') {
    title = 'Nuevo producto'
    onBack = () => setSub(null)
    screen = (
      <NewProduct
        onError={fail}
        onCreate={async (data) => {
          const res = await attempt(() => api.post('/products', data), 'Producto creado')
          if (!res) return false
          setCatalog((c) => [...c, { ...res.data, price: Number(res.data.price) }].sort((a, b) => a.name.localeCompare(b.name)))
          setSub(null)
          return true
        }}
      />
    )
  } else if (tab === 'productos' && product) {
    title = product.name
    onBack = () => setSub(null)
    screen = (
      <ProductDetail
        product={product}
        pendingOrders={orders.filter((o) => o.productId === product.id)}
        onError={fail}
        onSave={async (data) => {
          const res = await attempt(() => api.patch(`/products/${product.id}`, data), 'Cambios guardados')
          if (res) updateProduct(res.data)
        }}
        onDeactivate={async () => {
          if (await attempt(() => api.post(`/products/${product.id}/deactivate`), 'Producto desactivado')) {
            setCatalog((c) => c.filter((p) => p.id !== product.id))
            setSub(null)
          }
        }}
        onAddFruit={async (name) => {
          const res = await attempt(() => api.patch(`/products/${product.id}`, { add_fruits: [name] }), 'Fruta agregada')
          if (res) updateProduct(res.data)
          return Boolean(res)
        }}
        onRemoveFruit={async (f) => {
          const res = await attempt(() => api.patch(`/products/${product.id}`, { remove_fruits: [f.id] }), 'Fruta quitada')
          if (res) updateProduct(res.data)
        }}
      />
    )
  } else if (tab === 'gastos') {
    screen = (
      <Finances
        view={view}
        onView={setView}
        person={person}
        onPerson={setPerson}
        summary={summary}
        entries={entries}
        categories={categories}
        onError={fail}
        onAdd={async (data) => {
          const ok = await attempt(() => api.post('/finances', data), data.type === 'gasto' ? 'Gasto guardado' : 'Ingreso guardado')
          if (ok) playSound(data.type === 'gasto' ? 'egreso' : 'ingreso')
          if (ok) await loadFinances(view, person).catch((e) => fail(e.message))
          return Boolean(ok)
        }}
        onDelete={async (id) => {
          if (await attempt(() => api.delete(`/finances/${id}`), 'Movimiento eliminado')) await loadFinances(view, person).catch((e) => fail(e.message))
        }}
      />
    )
  } else if (tab === 'pedidos') {
    screen = <Orders orders={orders} cashOpen={Boolean(register)} actions={actions} onNew={() => setSub('nuevo')} />
  } else if (tab === 'productos') {
    screen = <Products products={catalog} pendingByProduct={pendingByProduct} onOpen={(p) => setSub({ producto: p.id })} onNew={() => setSub('nuevo-producto')} />
  } else {
    const reload = () => loadCash().catch((e) => fail(e.message))
    const needAmount = (v) => { const a = parseAmount(v); if (!a) fail('Ingresá un monto válido.'); return a }
    screen = (
      <Cash
        register={register}
        movements={movements}
        closed={closed}
        onLogout={onLogout}
        onOpen={async (v) => {
          const a = needAmount(v || '0')
          if (a && await attempt(() => api.post('/cash-registers', { opening_amount: a }), 'Caja abierta')) { await reload(); return true }
          return false
        }}
        onClose={async (v) => {
          const a = needAmount(v)
          if (a && await attempt(() => api.post('/cash-registers/close', { counted_cash: a }), 'Caja cerrada')) { await reload(); return true }
          return false
        }}
        onMovement={async (type, v, text) => {
          const a = needAmount(v)
          if (a && await attempt(() => api.post('/cash-movements', { type, amount: a, description: text }), type === 'ingreso' ? 'Ingreso registrado' : 'Egreso registrado')) { playSound(type); await reload(); return true }
          return false
        }}
      />
    )
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-fondo pb-[120px]">
      <Header title={title} cashOpen={Boolean(register)} onBack={onBack} />
      <main key={`${tab}-${sub?.producto ?? sub ?? ''}`} className="anim-screen">{screen}</main>
      <Toast message={toast} onClose={closeToast} />
      <BottomNav active={tab} onChange={go} />
    </div>
  )
}
