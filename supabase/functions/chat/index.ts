import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const { question } = await req.json()
    if (!question || !question.trim()) {
      return json({ answer: 'Задай вопрос про КодСтарт 🙂', sources: [] })
    }
    const cohere = Deno.env.get('COHERE_API_KEY')!
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // 1) эмбеддинг вопроса
    const er = await fetch('https://api.cohere.com/v2/embed', {
      method: 'POST', headers: { authorization: `Bearer ${cohere}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'embed-v4.0', texts: [question], input_type: 'search_query', output_dimension: 1024, embedding_types: ['float'] }),
    })
    if (!er.ok) return json({ answer: '(ассистент временно недоступен: лимит/ошибка Cohere)', sources: [] })
    const emb = (await er.json()).embeddings.float[0]

    // 2) поиск кусков
    const { data: chunks } = await sb.rpc('match_chunks', { query_embedding: emb, match_count: 6 })
    const relevant = (chunks ?? []).filter((c: any) => c.similarity > 0.25)
    if (relevant.length === 0) {
      return json({ answer: 'В базе нет ответа на этот вопрос. Попробуй переформулировать или спроси про оплату, расписание, курсы, правила.', sources: [] })
    }

    // 3) промпт + генерация
    const context = relevant.map((c: any, i: number) => `[${i + 1}] (${c.source_name}) ${c.content}`).join('\n\n')
    const system = 'Ты — ассистент онлайн-школы «КодСтарт». Отвечай КРАТКО и по-русски, ТОЛЬКО на основе контекста. Если ответа нет — скажи об этом, не выдумывай.'
    const cr = await fetch('https://api.cohere.com/v2/chat', {
      method: 'POST', headers: { authorization: `Bearer ${cohere}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'command-r-08-2024', messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Контекст:\n${context}\n\nВопрос: ${question}` },
      ]}),
    })
    if (!cr.ok) return json({ answer: '(ассистент временно недоступен: лимит/ошибка Cohere)', sources: [] })
    const answer = (await cr.json()).message.content[0].text

    // 4) уникальные источники
    const best = new Map<string, number>()
    for (const c of relevant) best.set(c.source_name, Math.max(best.get(c.source_name) ?? 0, c.similarity))
    const sources = [...best.entries()].sort((a, b) => b[1] - a[1]).map(([source_name, similarity]) => ({ source_name, similarity }))

    return json({ answer, sources })
  } catch (e) {
    return json({ answer: '(ошибка: ' + (e as Error).message + ')', sources: [] })
  }
})

function json(obj: unknown) {
  return new Response(JSON.stringify(obj), { headers: { ...CORS, 'content-type': 'application/json' } })
}
