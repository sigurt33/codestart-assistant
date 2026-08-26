import type { ChatResponse } from './types'
const URL = import.meta.env.VITE_CHAT_URL as string
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string
export const isConfigured = Boolean(URL && ANON)
export async function ask(question: string): Promise<ChatResponse> {
  const r = await fetch(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${ANON}`, apikey: ANON },
    body: JSON.stringify({ question }),
  })
  if (!r.ok) return { answer: '(сеть/сервер недоступны, попробуй ещё раз)', sources: [] }
  return r.json()
}
