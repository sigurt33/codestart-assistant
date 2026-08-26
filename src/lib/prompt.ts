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
