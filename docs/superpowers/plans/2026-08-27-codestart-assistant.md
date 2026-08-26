# CodeStart AI Assistant (RAG) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Веб-чат AI-ассистент с RAG по базе знаний вымышленной школы «КодСтарт»: вопрос → ответ по документам со ссылкой на источник.

**Architecture:** Статический React-клиент (GitHub Pages) шлёт вопрос в Supabase Edge Function; функция эмбеддит вопрос (Cohere), ищет релевантные куски в pgvector (RPC), генерирует ответ (Cohere) и возвращает его с источниками. Наполнение базы — разовый Node-скрипт. Ключ Cohere живёт только в секрете функции.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind, Supabase (Postgres + pgvector + Edge Functions/Deno), Cohere (embed-v4.0 + command-r), Vitest.

**Спека:** `docs/superpowers/specs/2026-08-27-codestart-assistant-design.md`

---

## Структура файлов

```
codestart-assistant/
  vite.config.ts                 # base: '/codestart-assistant/'
  .env.example / .env.local      # (gitignored) ingest: SUPABASE_URL, SUPABASE_SERVICE_ROLE, COHERE_API_KEY; client: VITE_CHAT_URL, VITE_SUPABASE_ANON_KEY
  content/*.md                   # база знаний КодСтарт
  supabase/
    schema.sql                   # pgvector + documents + chunks + match_chunks RPC
    functions/chat/index.ts      # Edge Function (Deno) — RAG-эндпоинт
  scripts/
    ingest.mjs                   # чанкинг + эмбеддинг + вставка (Node, разово)
  src/
    lib/
      types.ts                   # ChatResponse, Source
      chunk.ts                   # чистая нарезка текста
      prompt.ts                  # чистая сборка system+user промпта
      sources.ts                 # чистый дедуп/формат источников
      api.ts                     # вызов Edge Function из клиента
    components/
      Chat.tsx, Message.tsx, SourceChips.tsx, Examples.tsx, ThemeToggle.tsx
    App.tsx, main.tsx
    tests/*.test.ts
  .github/workflows/deploy.yml
```

Принцип: `lib/{chunk,prompt,sources}.ts` — чистая логика (юнит-тесты, без сети). `lib/api.ts` — вызов функции. Edge Function и ingest — единственные места, где ключ Cohere/service_role.

---

## Фаза 0 — Каркас

### Task 0.1: Скаффолд Vite + Tailwind + Vitest

**Files:** создаёт базовый проект.

- [ ] **Step 1: Vite React+TS**

Run (в `C:/Users/User/claudec/codestart-assistant`, папка непустая — есть git/docs):
```bash
npm create vite@latest _tmp -- --template react-ts
# перенести содержимое _tmp/* и _tmp/.* в корень, удалить _tmp (create-vite@9 не умеет непустую папку)
```
Затем `npm install`.

- [ ] **Step 2: зависимости**
```bash
npm install @supabase/supabase-js
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer vitest @testing-library/react @testing-library/jest-dom jsdom @types/node
```

- [ ] **Step 3: Tailwind** — `postcss.config.js`:
```js
export default { plugins: { '@tailwindcss/postcss': {} } }
```
`src/index.css`:
```css
@import "tailwindcss";
:root { --brand: #ff4d12; }
.dark { color-scheme: dark; background:#0b0b0c; color:#f5f5f5; }
```

- [ ] **Step 4: vite.config.ts** (из `vitest/config`):
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: '/codestart-assistant/',
  plugins: [react()],
  test: { environment: 'jsdom', globals: true, setupFiles: './src/tests/setup.ts' },
})
```
`src/tests/setup.ts`:
```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 5: .gitignore** — дописать: `.env.local`, `.env`, `dist`, `node_modules`.

- [ ] **Step 6: .env.example**:
```
# Клиент (Vite)
VITE_CHAT_URL=
VITE_SUPABASE_ANON_KEY=
# Только для локального ingest (НЕ в клиент)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE=
COHERE_API_KEY=
```

- [ ] **Step 7: package.json** — добавить `"test": "vitest run"`.

- [ ] **Step 8: проверка** `npm run build` (успех), `npm test` (no tests — ок).

- [ ] **Step 9: Commit**
```bash
git add -A
git commit -m "chore: scaffold Vite+React+TS+Tailwind+Vitest"
```

---

## Фаза 1 — Контент базы знаний

### Task 1.1: Документы КодСтарт (content/*.md)

**Files:** Create `content/{faq,payment,schedule,courses,rules,teachers,support}.md`

- [ ] **Step 1:** Написать 7 содержательных markdown-документов вымышленной школы «КодСтарт». Каждый — реальный связный текст (не заглушки), 200-500 слов, с заголовками разделов. Пример структуры `payment.md`:
```markdown
# Оплата, рассрочка и возвраты — КодСтарт

## Стоимость
Курс «Python с нуля» — 39 000 ₽ за 4 месяца. Курс «Веб-разработка» — 49 000 ₽ за 5 месяцев. ...

## Рассрочка
Доступна беспроцентная рассрочка на 6 и 12 месяцев через партнёрские банки. ...

## Возврат средств
Вернуть деньги можно в течение 14 дней с начала обучения, если пройдено не более 20% курса. ...
```
Аналогично наполнить: `faq.md` (10-15 вопросов-ответов), `schedule.md` (расписание, формат, длительность занятий, часовые пояса), `courses.md` (4-5 курсов с программами и итогами), `rules.md` (правила, дедлайны, дисциплина, чат), `teachers.md` (5-6 преподавателей/кураторов с ролями и опытом), `support.md` (доступы к платформе, техподдержка, сертификаты, восстановление пароля).

- [ ] **Step 2: Commit**
```bash
git add content
git commit -m "content: KodStart knowledge base (7 docs)"
```

---

## Фаза 2 — Схема БД (Supabase + pgvector)

### Task 2.1: supabase/schema.sql

**Files:** Create `supabase/schema.sql`, `supabase/README.md`

- [ ] **Step 1: schema.sql** (идемпотентно):
```sql
create extension if not exists vector;

drop table if exists public.chunks cascade;
drop table if exists public.documents cascade;
drop function if exists public.match_chunks(vector, int) cascade;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source_name text not null,
  created_at timestamptz not null default now()
);
create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  content text not null,
  embedding vector(1024),
  chunk_index int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.chunks using hnsw (embedding vector_cosine_ops);

-- поиск релевантных кусков; security definer => не зависит от RLS
create or replace function public.match_chunks(query_embedding vector(1024), match_count int)
returns table (content text, source_name text, similarity float)
language sql stable security definer set search_path = public as $$
  select c.content, d.source_name, 1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c join public.documents d on d.id = c.document_id
  order by c.embedding <=> query_embedding
  limit match_count
$$;

alter table public.documents enable row level security;
alter table public.chunks enable row level security;
-- прямого доступа к таблицам с клиента нет; всё через Edge Function (service_role) и RPC.
```

- [ ] **Step 2: supabase/README.md** — инструкция: SQL Editor → выполнить schema.sql; создать Edge Function `chat` (код из `supabase/functions/chat/index.ts`) через панель Edge Functions; Secrets → задать `COHERE_API_KEY`; для клиента взять URL функции (`https://<ref>.functions.supabase.co/chat` или `.../functions/v1/chat`) и anon key. GitHub: Settings → Pages = Actions; Secrets: `VITE_CHAT_URL`, `VITE_SUPABASE_ANON_KEY`.

- [ ] **Step 3: Commit**
```bash
git add supabase/schema.sql supabase/README.md
git commit -m "feat: pgvector schema + match_chunks RPC"
```

---

## Фаза 3 — Чистая логика (TDD)

### Task 3.1: chunk (нарезка текста)

**Files:** Create `src/lib/chunk.ts`; Test `src/tests/chunk.test.ts`

- [ ] **Step 1: тест**
```ts
import { chunkText } from '../lib/chunk'
test('короткий текст — один кусок', () => {
  expect(chunkText('Привет мир', 100, 20)).toEqual(['Привет мир'])
})
test('длинный текст режется с перекрытием', () => {
  const text = 'a'.repeat(250)
  const chunks = chunkText(text, 100, 20)
  expect(chunks.length).toBeGreaterThan(1)
  expect(chunks[0].length).toBeLessThanOrEqual(100)
  // перекрытие: конец 1-го куска встречается в начале 2-го
  expect(chunks[1].startsWith(chunks[0].slice(-20))).toBe(true)
})
test('пустой текст — пустой массив', () => {
  expect(chunkText('   ', 100, 20)).toEqual([])
})
```

- [ ] **Step 2: FAIL** `npm test`

- [ ] **Step 3: реализация**
```ts
export function chunkText(text: string, size = 700, overlap = 100): string[] {
  const t = (text || '').trim()
  if (!t) return []
  if (t.length <= size) return [t]
  const chunks: string[] = []
  let start = 0
  while (start < t.length) {
    const end = Math.min(start + size, t.length)
    chunks.push(t.slice(start, end))
    if (end === t.length) break
    start = end - overlap
  }
  return chunks
}
```

- [ ] **Step 4: PASS + Commit**
```bash
npm test
git add src/lib/chunk.ts src/tests/chunk.test.ts
git commit -m "feat: text chunking"
```

### Task 3.2: prompt (сборка промпта)

**Files:** Create `src/lib/prompt.ts`; Test `src/tests/prompt.test.ts`

- [ ] **Step 1: тест**
```ts
import { buildSystemPrompt, buildContext } from '../lib/prompt'
test('system-промпт требует опору на контекст и русский', () => {
  const s = buildSystemPrompt()
  expect(s).toMatch(/контекст/i)
  expect(s).toMatch(/русск/i)
})
test('контекст собирается с именами источников', () => {
  const ctx = buildContext([
    { content: 'Оплата 39000', source_name: 'Оплата', similarity: 0.9 },
    { content: 'Занятия вечером', source_name: 'Расписание', similarity: 0.8 },
  ])
  expect(ctx).toMatch(/Оплата/)
  expect(ctx).toMatch(/39000/)
  expect(ctx).toMatch(/Расписание/)
})
```

- [ ] **Step 2: FAIL** `npm test`

- [ ] **Step 3: реализация**
```ts
import type { Source } from './types'
export function buildSystemPrompt(): string {
  return [
    'Ты — ассистент онлайн-школы «КодСтарт».',
    'Отвечай КРАТКО и по-русски, ТОЛЬКО на основе приведённого контекста.',
    'Если в контексте нет ответа — так и скажи, не выдумывай.',
    'В конце не перечисляй источники — их покажет интерфейс.',
  ].join(' ')
}
export function buildContext(chunks: Source[]): string {
  return chunks.map((c, i) => `[${i + 1}] (${c.source_name}) ${c.content}`).join('\n\n')
}
```

- [ ] **Step 4: PASS + Commit**
```bash
npm test
git add src/lib/prompt.ts src/tests/prompt.test.ts
git commit -m "feat: prompt building"
```

### Task 3.3: sources + types

**Files:** Create `src/lib/types.ts`, `src/lib/sources.ts`; Test `src/tests/sources.test.ts`

- [ ] **Step 1: types** (`src/lib/types.ts`):
```ts
export interface Source { content: string; source_name: string; similarity: number }
export interface ChatResponse { answer: string; sources: { source_name: string; similarity: number }[] }
```

- [ ] **Step 2: тест** (`src/tests/sources.test.ts`)
```ts
import { uniqueSources } from '../lib/sources'
test('дедуп источников по имени, берём макс similarity', () => {
  const r = uniqueSources([
    { content:'a', source_name:'Оплата', similarity:0.7 },
    { content:'b', source_name:'Оплата', similarity:0.9 },
    { content:'c', source_name:'FAQ', similarity:0.6 },
  ])
  expect(r).toEqual([
    { source_name:'Оплата', similarity:0.9 },
    { source_name:'FAQ', similarity:0.6 },
  ])
})
```

- [ ] **Step 3: FAIL** `npm test`

- [ ] **Step 4: реализация** (`src/lib/sources.ts`)
```ts
import type { Source } from './types'
export function uniqueSources(chunks: Source[]): { source_name: string; similarity: number }[] {
  const best = new Map<string, number>()
  for (const c of chunks) best.set(c.source_name, Math.max(best.get(c.source_name) ?? 0, c.similarity))
  return [...best.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([source_name, similarity]) => ({ source_name, similarity }))
}
```

- [ ] **Step 5: PASS + Commit**
```bash
npm test
git add src/lib/types.ts src/lib/sources.ts src/tests/sources.test.ts
git commit -m "feat: source dedup + types"
```

---

## Фаза 4 — Ingest (наполнение базы)

### Task 4.1: scripts/ingest.mjs

**Files:** Create `scripts/ingest.mjs`

- [ ] **Step 1: реализация** (Node, читает .env.local, Cohere embed + Supabase insert):
```js
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim()]}))
const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE)
const COHERE = env.COHERE_API_KEY

function chunkText(text, size=700, overlap=100){ const t=text.trim(); if(!t)return[]; if(t.length<=size)return[t]; const out=[]; let s=0; while(s<t.length){const e=Math.min(s+size,t.length); out.push(t.slice(s,e)); if(e===t.length)break; s=e-overlap;} return out }

async function embed(texts, inputType){
  const r = await fetch('https://api.cohere.com/v2/embed', {
    method:'POST', headers:{ authorization:`Bearer ${COHERE}`, 'content-type':'application/json' },
    body: JSON.stringify({ model:'embed-v4.0', texts, input_type:inputType, output_dimension:1024, embedding_types:['float'] })
  })
  if(!r.ok) throw new Error('cohere embed '+r.status+' '+await r.text())
  const j = await r.json()
  return j.embeddings.float
}

// чистим прошлое
await sb.from('chunks').delete().neq('id','00000000-0000-0000-0000-000000000000')
await sb.from('documents').delete().neq('id','00000000-0000-0000-0000-000000000000')

const dir = 'content'
for (const file of readdirSync(dir).filter(f=>f.endsWith('.md'))){
  const raw = readFileSync(join(dir,file),'utf8')
  const title = (raw.match(/^#\s+(.+)/m)?.[1] || file).trim()
  const source_name = title.split('—')[0].trim()
  const { data: doc } = await sb.from('documents').insert({ title, source_name }).select().single()
  const chunks = chunkText(raw)
  const embs = await embed(chunks, 'search_document')
  const rows = chunks.map((content,i)=>({ document_id: doc.id, content, embedding: embs[i], chunk_index:i }))
  const { error } = await sb.from('chunks').insert(rows)
  console.log(file, '→', chunks.length, 'chunks', error? 'ERR '+error.message : 'ok')
}
console.log('DONE')
```

- [ ] **Step 2: (после ключей)** запустить `node scripts/ingest.mjs` → в каждом файле N chunks ok, DONE. (Проверка на Фазе 8.)

- [ ] **Step 3: Commit**
```bash
git add scripts/ingest.mjs
git commit -m "feat: ingest script (chunk + cohere embed + insert)"
```

---

## Фаза 5 — Edge Function (RAG-эндпоинт)

### Task 5.1: supabase/functions/chat/index.ts

**Files:** Create `supabase/functions/chat/index.ts`

- [ ] **Step 1: реализация** (Deno):
```ts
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
      body: JSON.stringify({ model: 'command-r', messages: [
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
```
Примечание: `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` в Edge Functions доступны автоматически; задать вручную только `COHERE_API_KEY`.

- [ ] **Step 2: Commit**
```bash
git add supabase/functions/chat/index.ts
git commit -m "feat: chat edge function (RAG endpoint)"
```

---

## Фаза 6 — Клиент: API + чат-UI

### Task 6.1: lib/api.ts

**Files:** Create `src/lib/api.ts`

- [ ] **Step 1: реализация**
```ts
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
```

- [ ] **Step 2: Commit**
```bash
git add src/lib/api.ts
git commit -m "feat: client api (call edge function)"
```

### Task 6.2: компоненты чата

**Files:** Create `src/components/{Message,SourceChips,Examples,ThemeToggle,Chat}.tsx`

- [ ] **Step 1: ThemeToggle** (`src/components/ThemeToggle.tsx`):
```tsx
import { useEffect, useState } from 'react'
export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light') }, [dark])
  return <button onClick={() => setDark(d => !d)} className="px-3 py-1 rounded-full border">{dark ? '☀️' : '🌙'}</button>
}
```

- [ ] **Step 2: SourceChips** (`src/components/SourceChips.tsx`):
```tsx
export function SourceChips({ sources }: { sources: { source_name: string; similarity: number }[] }) {
  if (!sources.length) return null
  return <div className="flex flex-wrap gap-1 mt-2">{sources.map(s =>
    <span key={s.source_name} className="text-xs px-2 py-0.5 rounded-full border opacity-80">Источник: {s.source_name}</span>
  )}</div>
}
```

- [ ] **Step 3: Message** (`src/components/Message.tsx`):
```tsx
import { SourceChips } from './SourceChips'
export function Message({ role, text, sources }: { role: 'user' | 'bot'; text: string; sources?: { source_name: string; similarity: number }[] }) {
  const mine = role === 'user'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? 'text-white' : 'border'}`} style={mine ? { background: 'var(--brand)' } : undefined}>
        <div className="whitespace-pre-wrap">{text}</div>
        {!mine && sources && <SourceChips sources={sources} />}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Examples** (`src/components/Examples.tsx`):
```tsx
const Q = ['Как оплатить курс?', 'Когда проходят занятия?', 'Есть ли возврат денег?', 'Какие есть курсы?']
export function Examples({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="text-center space-y-3 mt-10">
      <div className="text-2xl font-bold">КодСтарт • <span style={{ color: 'var(--brand)' }}>AI-ассистент</span></div>
      <div className="opacity-70">Спроси что-нибудь про школу</div>
      <div className="flex flex-wrap gap-2 justify-center">{Q.map(q =>
        <button key={q} onClick={() => onPick(q)} className="px-3 py-1.5 rounded-full border hover:border-current">{q}</button>
      )}</div>
    </div>
  )
}
```

- [ ] **Step 5: Chat** (`src/components/Chat.tsx`):
```tsx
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
```

- [ ] **Step 6: App.tsx + main.tsx**
```tsx
// src/App.tsx
import { Chat } from './components/Chat'
export default function App() { return <Chat /> }
```
```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
```

- [ ] **Step 7: build + Commit**
```bash
npm run build
git add src/components src/App.tsx src/main.tsx
git commit -m "feat: chat UI (messages, sources, examples, theme)"
```

---

## Фаза 7 — Деплой (CI/CD)

### Task 7.1: .github/workflows/deploy.yml

**Files:** Create `.github/workflows/deploy.yml`

- [ ] **Step 1: workflow** (аналог SchoolFlow, секреты — VITE_CHAT_URL/ANON):
```yaml
name: Deploy
on: { push: { branches: [main] } }
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run build
        env:
          VITE_CHAT_URL: ${{ secrets.VITE_CHAT_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: '${{ steps.d.outputs.page_url }}' }
    steps:
      - id: d
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: index.html** — `<title>КодСтарт — AI-ассистент</title>`, favicon относительный.

- [ ] **Step 3: Commit**
```bash
git add .github/workflows/deploy.yml index.html
git commit -m "ci: deploy to GitHub Pages"
```

---

## Фаза 8 — Интеграция и верификация

### Task 8.1: подключение и наполнение

- [ ] **Step 1:** пользователь: ключ Cohere; Supabase → выполнить `schema.sql`; создать Edge Function `chat` (код из репо) через панель; Secrets → `COHERE_API_KEY`; взять URL функции + anon key.
- [ ] **Step 2:** заполнить `.env.local` (SUPABASE_URL, SUPABASE_SERVICE_ROLE, COHERE_API_KEY для ingest; VITE_CHAT_URL, VITE_SUPABASE_ANON_KEY для клиента).
- [ ] **Step 3:** `node scripts/ingest.mjs` → все документы залиты (N chunks each, DONE).
- [ ] **Step 4:** `npm run dev` → задать «Как оплатить курс?» → ответ по payment.md + чип «Источник: Оплата». Вопрос вне базы («какая погода?») → «В базе нет ответа».
- [ ] **Step 5:** `npm test` — все юниты зелёные.
- [ ] **Step 6:** обновить `DEVELOPMENT_LOG.md`.

### Task 8.2: публикация

- [ ] **Step 1:** создать публичный репо, запушить (workflow scope уже выдан для SchoolFlow), включить Pages (Actions) + секреты `VITE_CHAT_URL`/`VITE_SUPABASE_ANON_KEY`.
- [ ] **Step 2:** дождаться деплоя → проверить живой линк, задать вопрос из браузера.
- [ ] **Step 3:** добавить в портфолио (сайт/резюме/профиль).

---

## Self-review покрытия спеки

- Стек Vite+React+TS+Tailwind → Фаза 0 ✅
- Cohere embed-v4 + command-r → ingest (4.1) + Edge Function (5.1) ✅
- Supabase pgvector: documents/chunks/match_chunks → Task 2.1 ✅
- Edge Function (ключ на сервере, CORS) → 5.1 ✅
- Ingest (чанкинг+эмбеддинг+вставка, идемпотентно) → 4.1 ✅
- Чистая логика (chunk/prompt/sources) с тестами → Фаза 3 ✅
- Чат-UI (лента, ввод, цитаты-чипы, примеры, темы, состояния) → 6.2 ✅
- Обработка ошибок (лимит Cohere, нет контекста, сеть) → 5.1 + 6.1 ✅
- Контент КодСтарт (7 документов) → Task 1.1 ✅
- Деплой Pages + Actions + секреты → Фаза 7 ✅
- Вне scope соблюдено (нет загрузки файлов/авторизации/стриминга/бота) ✅

Замечание: точные имена полей Cohere v2 API (`output_dimension`, `embedding_types`, `message.content[0].text`) проверить реальным вызовом на Фазе 8 после получения ключа — при расхождении поправить ingest/функцию (это единственное место риска, зависящее от внешнего API).
