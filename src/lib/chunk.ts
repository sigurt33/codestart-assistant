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
