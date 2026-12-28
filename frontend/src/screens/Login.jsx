import { useState } from 'react'
import { Button, Card, Field } from '../components/ui'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onLogin(email.trim(), password)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-center bg-fondo px-4">
      <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Luju" className="anim-rise mx-auto mb-4 size-40 rounded-[28px]" />
      <h1 className="anim-rise mb-6 text-center text-[32px] font-extrabold tracking-[0.12em]" style={{ '--d': '80ms' }}>LUJU</h1>
      <Card as="form" onSubmit={submit} className="anim-rise space-y-4" style={{ '--d': '160ms' }}>
        <Field label="Correo electrónico" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field label="Contraseña" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="font-semibold text-rojo">{error}</p>}
        <Button big type="submit" disabled={busy} className="disabled:opacity-40">{busy ? 'Ingresando…' : 'Ingresar'}</Button>
      </Card>
    </div>
  )
}
