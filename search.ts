import { generateEmbeddings, getTable, movieToEmbeddingText } from './db'

async function searchMovies(query: string, limit: number = 5) {
  const table = await getTable()
  
  if (!table) {
    throw new Error('Database is empty. Please run "bun seed" first.')
  }

  const queryEmbeddings = await generateEmbeddings([query])
  const queryEmbedding = queryEmbeddings[0]
  
  if (!queryEmbedding) {
    throw new Error('Failed to generate query embedding')
  }

  const results = await table
    .search(queryEmbedding)
    .limit(limit)
    .toArray()

  // LanceDB returns results sorted by distance (lower = more similar)
  // Convert distance to similarity score (higher = more similar)
  return results.map(r => ({
    title: r.title,
    description: r.description,
    genre: r.genre,
    year: r.year,
    director: r.director,
    distance: r._distance,
    similarity: r._distance ? 1 / (1 + r._distance) : 1
  }))
}

async function main() {
  const query = process.argv.slice(2).join(' ') || 'space adventure'
  console.log(`\n🎬 Searching for: "${query}"\n`)
  
  try {
    const results = await searchMovies(query, 10)

    console.log('Top results (highest similarity first):\n')
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.title} (${result.year})`)
      console.log(`   ${result.genre} | Director: ${result.director || 'Unknown'}`)
      console.log(`   ${result.description}`)
      console.log(`   Similarity: ${result.similarity?.toFixed(4)}\n`)
    })
  } catch (error: any) {
    console.error(error.message)
  }
}

main().catch(console.error)
