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
