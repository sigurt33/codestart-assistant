import { useState, useRef, useEffect } from 'react'
import { ask, isConfigured } from '../lib/api'
import { Message } from './Message'
import { Examples } from './Examples'
import { ThemeToggle } from './ThemeToggle'
type Msg = { role: 'user' | 'bot'; text: string; sources?: { source_name: string; similarity: number }[] }
export function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, loading])
  const send = async (q: string) => {
    if (!q.trim() || loading) return
    setMsgs(m => [...m, { role: 'user', text: q }]); setInput(''); setLoading(true)
    const res = await ask(q)
    setMsgs(m => [...m, { role: 'bot', text: res.answer, sources: res.sources }]); setLoading(false)
  }
  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto">
      <div className="flex items-center justify-between p-3 border-b">
        <b>КодСтарт<span style={{ color: 'var(--brand)' }}>.AI</span></b><ThemeToggle />
      </div>
      {!isConfigured && <div className="p-4 text-sm opacity-80">Не задан VITE_CHAT_URL / VITE_SUPABASE_ANON_KEY (.env.local).</div>}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {msgs.length === 0 ? <Examples onPick={send} /> : msgs.map((m, i) => <Message key={i} {...m} />)}
        {loading && <div className="opacity-60 text-sm">ассистент печатает…</div>}
        <div ref={endRef} />
      </div>
      <form onSubmit={e => { e.preventDefault(); send(input) }} className="p-3 border-t flex gap-2">
        <input className="flex-1 border rounded-full px-4 py-2 bg-transparent" placeholder="Спроси про КодСтарт…" value={input} onChange={e => setInput(e.target.value)} />
        <button className="px-4 py-2 rounded-full text-white" style={{ background: 'var(--brand)' }} disabled={loading}>→</button>
      </form>
    </div>
  )
}
