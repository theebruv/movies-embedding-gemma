import ollama from 'ollama'
import * as lancedb from '@lancedb/lancedb'
import { join } from 'path'

export const DB_PATH = join(process.cwd(), 'lancedb_data')
export const TABLE_NAME = 'movies'

export interface Movie {
  title: string
  description: string
  genre: string
  year: number
  director?: string
  vector: number[]
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const response = await ollama.embed({
    model: 'embeddinggemma',
    input: texts,
  })
  if (!response.embeddings || response.embeddings.length === 0) {
    throw new Error('Failed to generate embeddings')
  }
  return response.embeddings
}

export function movieToEmbeddingText(movie: Omit<Movie, 'vector'>): string {
  return `${movie.title}. ${movie.description} Genre: ${movie.genre}. Year: ${movie.year}`
}

export async function getTable() {
  const db = await lancedb.connect(DB_PATH)
  const tableNames = await db.tableNames()
  if (tableNames.includes(TABLE_NAME)) {
    return await db.openTable(TABLE_NAME)
  }
  return null
}

export async function createTable(data: any[]) {
  const db = await lancedb.connect(DB_PATH)
  return await db.createTable(TABLE_NAME, data)
}
