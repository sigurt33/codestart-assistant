export function SourceChips({ sources }: { sources: { source_name: string; similarity: number }[] }) {
  if (!sources.length) return null
  return <div className="flex flex-wrap gap-1 mt-2">{sources.map(s =>
    <span key={s.source_name} className="text-xs px-2 py-0.5 rounded-full border opacity-80">Источник: {s.source_name}</span>
  )}</div>
}
