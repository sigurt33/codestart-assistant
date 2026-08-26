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
