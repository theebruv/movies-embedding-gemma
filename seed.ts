import { generateEmbeddings, getTable, createTable, type Movie, movieToEmbeddingText } from './db'

const EXISTENCE_BATCH_SIZE = 200
const EMBEDDING_BATCH_SIZE = 32

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

function normalizeMovies(movies: Omit<Movie, 'vector'>[]) {
  const seen = new Set<string>()
  return movies.filter(movie => {
    const key = movie.title.trim().toLowerCase()
    if (key.length === 0 || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function escapeSqlString(value: string) {
  return value.replace(/'/g, "''")
}

export async function addMovies(movies: Omit<Movie, 'vector'>[]) {
  const normalizedMovies = normalizeMovies(movies)
  if (normalizedMovies.length === 0) {
    console.log('No valid movies provided.')
    return
  }

  let table = await getTable()
  let filteredMovies = normalizedMovies

  if (table) {
    const existingTitles = new Set<string>()
    const batches = chunkArray(normalizedMovies, EXISTENCE_BATCH_SIZE)

    for (const batch of batches) {
      const whereClause = batch
        .map(m => `'${escapeSqlString(m.title)}'`)
        .join(',')

      const existing = await table.query()
        .where(`title IN (${whereClause})`)
        .select(['title'])
        .toArray()

      for (const row of existing) {
        existingTitles.add(row.title)
      }
    }

    filteredMovies = normalizedMovies.filter(m => !existingTitles.has(m.title))
  }

  if (filteredMovies.length === 0) {
    console.log('All movies already exist in the database.')
    return
  }

  console.log(`Generating embeddings for ${filteredMovies.length} new movies...`)

  const embeddingBatches = chunkArray(filteredMovies, EMBEDDING_BATCH_SIZE)
  for (const batch of embeddingBatches) {
    const texts = batch.map(movieToEmbeddingText)
    const vectors = await generateEmbeddings(texts)
    const data = batch.map((movie, i) => ({ ...movie, vector: vectors[i] }))

    if (!table) {
      table = await createTable(data)
    } else {
      await table.add(data)
    }
  }

  console.log(`Successfully added ${filteredMovies.length} movies.`)
}

async function initializeDatabase() {
  const sampleMovies: Omit<Movie, 'vector'>[] = [
    // Action & Adventure
    { title: 'The Matrix', description: 'A computer hacker learns about the true nature of reality and his role in the war against its controllers', genre: 'Sci-Fi Action', year: 1999, director: 'The Wachowskis' },
    { title: 'Mad Max: Fury Road', description: 'In a post-apocalyptic wasteland, a woman rebels against a tyrannical ruler in search for her homeland', genre: 'Action', year: 2015, director: 'George Miller' },
    { title: 'Die Hard', description: 'A New York cop battles terrorists who have taken over a Los Angeles skyscraper during a Christmas party', genre: 'Action', year: 1988, director: 'John McTiernan' },
    { title: 'John Wick', description: 'A retired assassin seeks vengeance against the gangsters who killed his dog and stole his car', genre: 'Action Thriller', year: 2014, director: 'Chad Stahelski' },
    { title: 'Raiders of the Lost Ark', description: 'An archaeologist races to find the Ark of the Covenant before the Nazis can obtain its powers', genre: 'Adventure', year: 1981, director: 'Steven Spielberg' },
    
    // Sci-Fi & Fantasy
    { title: 'Inception', description: 'A thief who steals corporate secrets through dream-sharing technology must plant an idea into a CEO\'s mind', genre: 'Sci-Fi Thriller', year: 2010, director: 'Christopher Nolan' },
    { title: 'Blade Runner 2049', description: 'A young blade runner discovers a secret that could plunge society into chaos and sets out to find a former blade runner', genre: 'Sci-Fi', year: 2017, director: 'Denis Villeneuve' },
    { title: 'Star Wars: A New Hope', description: 'A young farm boy joins a rebellion against an evil galactic empire with the help of a wise old knight', genre: 'Sci-Fi Adventure', year: 1977, director: 'George Lucas' },
    { title: 'The Lord of the Rings: The Fellowship of the Ring', description: 'A hobbit and his companions set out to destroy a powerful ring in the fires of Mount Doom', genre: 'Fantasy Adventure', year: 2001, director: 'Peter Jackson' },
    { title: 'Interstellar', description: 'A team of explorers travel through a wormhole in space to ensure humanity\'s survival', genre: 'Sci-Fi Drama', year: 2014, director: 'Christopher Nolan' },
    { title: 'Arrival', description: 'A linguist works with the military to communicate with aliens who have arrived on Earth', genre: 'Sci-Fi Drama', year: 2016, director: 'Denis Villeneuve' },
    { title: 'Dune', description: 'A noble family becomes embroiled in a war for control of the most valuable asset in the galaxy', genre: 'Sci-Fi Epic', year: 2021, director: 'Denis Villeneuve' },
    
    // Drama
    { title: 'The Shawshank Redemption', description: 'Two imprisoned men bond over years, finding redemption through acts of common decency', genre: 'Drama', year: 1994, director: 'Frank Darabont' },
    { title: 'Forrest Gump', description: 'A simple man with a low IQ witnesses and influences several historical events in 20th century America', genre: 'Drama', year: 1994, director: 'Robert Zemeckis' },
    { title: 'The Godfather', description: 'The aging patriarch of an organized crime dynasty transfers control to his reluctant son', genre: 'Crime Drama', year: 1972, director: 'Francis Ford Coppola' },
    { title: 'Schindler\'s List', description: 'A German industrialist saves the lives of over a thousand Polish Jews during the Holocaust', genre: 'Historical Drama', year: 1993, director: 'Steven Spielberg' },
    { title: '12 Years a Slave', description: 'A free black man is kidnapped and sold into slavery in the pre-Civil War United States', genre: 'Historical Drama', year: 2013, director: 'Steve McQueen' },
    { title: 'Parasite', description: 'A poor family schemes to become employed by a wealthy family by infiltrating their household', genre: 'Thriller Drama', year: 2019, director: 'Bong Joon-ho' },
    
    // Comedy
    { title: 'The Grand Budapest Hotel', description: 'A concierge and his protégé become embroiled in a theft and murder at a famous European hotel', genre: 'Comedy', year: 2014, director: 'Wes Anderson' },
    { title: 'Superbad', description: 'Two co-dependent high school seniors try to score alcohol for a party before graduation', genre: 'Comedy', year: 2007, director: 'Greg Mottola' },
    { title: 'Groundhog Day', description: 'A weatherman finds himself living the same day over and over again', genre: 'Comedy Fantasy', year: 1993, director: 'Harold Ramis' },
    { title: 'The Big Lebowski', description: 'A slacker is mistaken for a millionaire and gets caught up in a kidnapping scheme', genre: 'Comedy Crime', year: 1998, director: 'Coen Brothers' },
    { title: 'Monty Python and the Holy Grail', description: 'King Arthur and his knights embark on a surreal quest for the Holy Grail', genre: 'Comedy Adventure', year: 1975, director: 'Terry Gilliam' },
    
    // Romance
    { title: 'Before Sunrise', description: 'A young man and woman meet on a train and spend a romantic evening together in Vienna', genre: 'Romance Drama', year: 1995, director: 'Richard Linklater' },
    { title: 'Eternal Sunshine of the Spotless Mind', description: 'A couple undergoes a procedure to erase each other from their memories after their relationship ends', genre: 'Romantic Sci-Fi', year: 2004, director: 'Michel Gondry' },
    { title: 'The Notebook', description: 'A poor young man falls in love with a rich young woman in 1940s South Carolina', genre: 'Romance Drama', year: 2004, director: 'Nick Cassavetes' },
    { title: 'La La Land', description: 'A jazz musician and an aspiring actress fall in love while pursuing their dreams in Los Angeles', genre: 'Musical Romance', year: 2016, director: 'Damien Chazelle' },
    { title: 'Pride and Prejudice', description: 'Five sisters navigate love, marriage, and social expectations in early 19th century England', genre: 'Romance Drama', year: 2005, director: 'Joe Wright' },
    
    // Horror & Thriller
    { title: 'The Silence of the Lambs', description: 'An FBI trainee seeks help from an imprisoned cannibal killer to catch another serial killer', genre: 'Thriller Horror', year: 1991, director: 'Jonathan Demme' },
    { title: 'Get Out', description: 'A young black man visits his white girlfriend\'s family estate and uncovers a disturbing secret', genre: 'Horror Thriller', year: 2017, director: 'Jordan Peele' },
    { title: 'The Shining', description: 'A family heads to an isolated hotel for the winter where a sinister presence influences the father', genre: 'Horror', year: 1980, director: 'Stanley Kubrick' },
    { title: 'Hereditary', description: 'After the death of their grandmother, a family begins to unravel terrifying secrets about their ancestry', genre: 'Horror Drama', year: 2018, director: 'Ari Aster' },
    { title: 'Se7en', description: 'Two detectives hunt a serial killer who uses the seven deadly sins as his modus operandi', genre: 'Crime Thriller', year: 1995, director: 'David Fincher' },
    
    // Animation
    { title: 'Spirited Away', description: 'A young girl becomes trapped in a strange world of spirits and must find a way to free her parents', genre: 'Animated Fantasy', year: 2001, director: 'Hayao Miyazaki' },
    { title: 'Toy Story', description: 'A cowboy doll feels threatened when a new spaceman toy becomes the favorite of his owner', genre: 'Animated Comedy', year: 1995, director: 'John Lasseter' },
    { title: 'WALL-E', description: 'A waste-collecting robot falls in love and embarks on a space journey that will decide the fate of mankind', genre: 'Animated Sci-Fi', year: 2008, director: 'Andrew Stanton' },
    { title: 'Spider-Man: Into the Spider-Verse', description: 'Teen Miles Morales becomes Spider-Man and must join with other Spider-People from different dimensions', genre: 'Animated Action', year: 2018, director: 'Bob Persichetti' },
    { title: 'Coco', description: 'A young musician seeks to understand his family\'s ban on music by entering the Land of the Dead', genre: 'Animated Fantasy', year: 2017, director: 'Lee Unkrich' },
    
    // War & Historical
    { title: 'Saving Private Ryan', description: 'Following D-Day, a group of soldiers searches for a paratrooper whose brothers have been killed in action', genre: 'War Drama', year: 1998, director: 'Steven Spielberg' },
    { title: 'Dunkirk', description: 'Allied soldiers are surrounded by enemy forces and evacuated during the Battle of Dunkirk in World War II', genre: 'War Thriller', year: 2017, director: 'Christopher Nolan' },
    { title: 'Gladiator', description: 'A Roman general becomes a slave and rises through gladiator ranks to avenge his murdered family', genre: 'Historical Epic', year: 2000, director: 'Ridley Scott' },
    { title: 'Braveheart', description: 'A Scottish warrior leads his countrymen in a rebellion against English rule in the 13th century', genre: 'Historical War', year: 1995, director: 'Mel Gibson' },
    
    // Crime & Mystery
    { title: 'Pulp Fiction', description: 'The lives of two mob hitmen, a boxer, and a pair of diner bandits intertwine in four tales of violence', genre: 'Crime', year: 1994, director: 'Quentin Tarantino' },
    { title: 'The Usual Suspects', description: 'A sole survivor tells the twisted events that led up to a gunfight on a boat involving five criminals', genre: 'Crime Mystery', year: 1995, director: 'Bryan Singer' },
    { title: 'Gone Girl', description: 'A man becomes the prime suspect when his wife mysteriously disappears on their fifth anniversary', genre: 'Mystery Thriller', year: 2014, director: 'David Fincher' },
    { title: 'Knives Out', description: 'A detective investigates the death of a patriarch of an eccentric, combative family', genre: 'Mystery Comedy', year: 2019, director: 'Rian Johnson' },
    { title: 'Memories of Murder', description: 'Detectives investigate a series of murders in a small Korean province during the 1980s', genre: 'Crime Drama', year: 2003, director: 'Bong Joon-ho' },
    
    // Biographical
    { title: 'The Social Network', description: 'The story of Mark Zuckerberg and the founding of Facebook', genre: 'Biographical Drama', year: 2010, director: 'David Fincher' },
    { title: 'A Beautiful Mind', description: 'A mathematician struggles with paranoid schizophrenia while working on groundbreaking theories', genre: 'Biographical Drama', year: 2001, director: 'Ron Howard' },
    { title: 'The Imitation Game', description: 'Alan Turing and his team work to crack the Enigma code during World War II', genre: 'Biographical Thriller', year: 2014, director: 'Morten Tyldum' },
    { title: 'Bohemian Rhapsody', description: 'The story of Freddie Mercury and the rock band Queen leading up to their performance at Live Aid', genre: 'Biographical Musical', year: 2018, director: 'Bryan Singer' },
    
    // More Modern Favorites
    { title: 'Whiplash', description: 'A young drummer attends a prestigious music conservatory where he faces an abusive instructor', genre: 'Drama', year: 2014, director: 'Damien Chazelle' },
    { title: 'Moonlight', description: 'A young black man struggles to find his place in the world while growing up in a rough Miami neighborhood', genre: 'Drama', year: 2016, director: 'Barry Jenkins' },
    { title: 'Everything Everywhere All at Once', description: 'A woman must connect with parallel universe versions of herself to prevent a threat to the multiverse', genre: 'Sci-Fi Comedy', year: 2022, director: 'Daniels' },
    { title: 'Joker', description: 'A mentally troubled comedian is disregarded and mistreated by society, leading him down a dark path', genre: 'Psychological Thriller', year: 2019, director: 'Todd Phillips' },
    { title: 'The Dark Knight', description: 'Batman must accept one of the greatest psychological and physical tests to fight injustice brought by the Joker', genre: 'Action Thriller', year: 2008, director: 'Christopher Nolan' },
  ]

  console.log('Initializing LanceDB with sample movies...')
  await addMovies(sampleMovies)
  console.log('Database initialized!')
}

initializeDatabase().catch(console.error)
