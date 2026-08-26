import type { Source } from './types'
export function uniqueSources(chunks: Source[]): { source_name: string; similarity: number }[] {
  const best = new Map<string, number>()
  for (const c of chunks) best.set(c.source_name, Math.max(best.get(c.source_name) ?? 0, c.similarity))
  return [...best.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([source_name, similarity]) => ({ source_name, similarity }))
}
