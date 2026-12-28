import { useEffect, useState } from 'react'

// Hora actual, refrescada cada 30 s (para los "En 12 min" de los pedidos).
export function useNow(every = 30000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(t)
  }, [every])
  return now
}
