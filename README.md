# EmbeddingGemma Movie Search

A high-performance semantic search system for movies using vector embeddings, powered by **LanceDB** and **Ollama**.

## How it works

1.  **Embeddings**: Movie information (title, description, genre) is converted into high-dimensional numerical vectors using the `embeddinggemma` model via Ollama.
2.  **Vector Database**: These vectors are stored in **LanceDB**, an embedded vector database built for scale. Unlike traditional databases, LanceDB uses vector indexing to find "nearest neighbors" across millions of records efficiently.
3.  **Semantic Retrieval**: Searching moves beyond keywords. Searching for "romantic comedy in Paris" will find relevant movies even if they don't contain those exact words, because their vector representations are close in meaning.

## Setup

1.  Install Ollama: https://ollama.ai
2.  Pull the model: `ollama pull embeddinggemma`
3.  Install dependencies: `bun install`

## Usage

### 1. Seed the Database

Generate embeddings and populate the vector store with 57 classic and modern movies:

```bash
bun seed
```

### 2. Semantic Search

Find movies by meaning, not just keywords:

```bash
bun search "romantic comedy in Paris"
bun search "space adventure"
bun search "psychological thriller"
bun search "inspiring true story"
bun search "time travel"
```

## Structure

- [db.ts](db.ts): Shared LanceDB configuration, embedding logic, and Movie interface.
- [seed.ts](seed.ts): Script to populate the database with movie data.
- [search.ts](search.ts): Script to perform semantic searches on movies.

## How It Works

1. **Embedding Generation**: Each movie's title, description, and genre are combined and converted to a vector representation using the EmbeddingGemma model
2. **Storage**: Embeddings are stored in LanceDB along with movie metadata (title, description, genre, year, director)
3. **Search**: Query text is embedded, then compared to stored embeddings using vector similarity
4. **Results**: Movies are ranked by semantic similarity to the query

## Example Output

```
🎬 Searching for: "romantic comedy in Paris"

Top results (highest similarity first):

1. La La Land (2016)
   Musical Romance | Director: Damien Chazelle
   A jazz musician and an aspiring actress fall in love while pursuing their dreams in Los Angeles
   Similarity: 0.5423

2. Before Sunrise (1995)
   Romance Drama | Director: Richard Linklater
   A young man and woman meet on a train and spend a romantic evening together in Vienna
   Similarity: 0.5389

3. The Grand Budapest Hotel (2014)
   Comedy | Director: Wes Anderson
   A concierge and his protégé become embroiled in a theft and murder at a famous European hotel
   Similarity: 0.5201
```

## Customization

- Modify the `sampleMovies` array in [seed.ts](seed.ts) to add more movies
- Adjust the `limit` parameter in `searchMovies()` for more/less results
- Change the embedding model in [db.ts](db.ts) if needed
- Customize the movie schema to include additional fields (ratings, cast, etc.)
