export interface Source { content: string; source_name: string; similarity: number }
export interface ChatResponse { answer: string; sources: { source_name: string; similarity: number }[] }
