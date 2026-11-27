import { useEffect, useState } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3003/api'

type Health = { service: string; status: string; time: string }

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setError('Bekend nije dostupan'))
  }, [])

  return (
    <main className="app">
      <h1>Banka</h1>
      <p>Forma za plaćanje karticom i prikaz IPS QR koda.</p>
      <section className="status">
        {health && <span className="ok">✔ {health.service}: {health.status}</span>}
        {error && <span className="err">✖ {error}</span>}
        {!health && !error && <span>Proveravam bekend…</span>}
      </section>
    </main>
  )
}

export default App
