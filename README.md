# Gistr - Multi-Entity Tagging & Semantic Search System

A backend system for tagging different content types (Sources, Snippets, AI Responses) with semantic search capabilities powered by cosine similarity on tag embeddings.

## Features

- **Multi-entity tagging**: Tag Sources, Snippets, and AI Responses
- **Semantic search**: Find related content using cosine similarity (threshold: 0.7)
- **Idempotent operations**: Safe concurrent tag attachment
- **Analytics**: Tag usage statistics with entity type breakdown
- **Automatic embeddings**: Pre-computed tag embeddings using Cohere API
- **Optimized queries**: Compound indexes for fast search

## Tech Stack

- **Node.js** with **TypeScript**
- **Express.js** for REST API
- **MongoDB** for data storage
- **Cohere API** for embeddings (`embed-english-light-v3.0`)

## Setup

### Prerequisites

- Node.js 18+ and npm
- MongoDB 5.0+ running locally or remotely
- Cohere API key (free tier available at [cohere.com](https://cohere.com))

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env and add your configuration
# MONGODB_URI=mongodb://localhost:27017/gistr
# COHERE_API_KEY=your_api_key_here
# PORT=3000
```

### Running the Application

```bash
# Development mode with auto-reload
npm run dev

# Production build
npm run build
npm start
```

On first startup, the system will:
1. Connect to MongoDB
2. Create indexes
3. Seed the database with sample data (if empty)
4. Generate embeddings for all tags

## API Endpoints

### 1. Health Check

```bash
GET /health
```

**Response:**
```json
{
  "status": "ok"
}
```

### 2. Attach Tags to Entity

```bash
POST /tags/attach
```

**Request Body:**
```json
{
  "entityType": "source",
  "entityId": "507f1f77bcf86cd799439011",
  "tags": ["mongodb", "database", "indexing"]
}
```

**Response:**
```json
{
  "success": true,
  "entityType": "source",
  "entityId": "507f1f77bcf86cd799439011",
  "attached": 3,
  "tags": [
    {
      "id": "507f191e810c19729de860ea",
      "name": "mongodb",
      "usageCount": 5
    }
  ]
}
```

**Features:**
- Normalizes tags (lowercase, trim, deduplicate)
- Idempotent (using MongoDB's `$addToSet`)
- Generates embeddings for new tags automatically
- Thread-safe for concurrent requests

### 3. Search Entities by Tags

```bash
GET /entities/search?tags=mongodb,database&mode=or&page=1&limit=20
```

**Query Parameters:**
- `tags` (required): Comma-separated tag names
- `mode` (optional): `and` or `or` (default: `or`)
- `entityType` (optional): `source`, `snippet`, or `aiResponse`
- `page` (optional): Page number (default: 1)
- `limit` (optional): Results per page (default: 20, max: 100)

**Response:**
```json
{
  "results": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "MongoDB Indexing Best Practices",
      "url": "https://example.com/mongodb-indexing",
      "tagIds": ["507f191e810c19729de860ea"],
      "entityType": "source",
      "createdAt": "2026-03-03T16:00:00.000Z"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1,
  "searchTags": ["mongodb", "database"],
  "expandedTags": ["mongodb", "database", "nosql", "indexing"],
  "semanticExpansion": true
}
```

**Semantic Search:**
When you search for `mongodb`, the system automatically includes semantically related tags like `database`, `nosql`, `backend` (similarity > 0.7), surfacing more relevant content.

### 4. Tag Analytics

```bash
GET /tags/analytics?days=30
```

**Query Parameters:**
- `days` (optional): Filter to last N days

**Response:**
```json
{
  "tags": [
    {
      "tagId": "507f191e810c19729de860ea",
      "tagName": "mongodb",
      "totalUsage": 8,
      "byEntityType": {
        "source": 3,
        "snippet": 3,
        "aiResponse": 2
      },
      "createdAt": "2026-03-01T10:00:00.000Z"
    }
  ],
  "totalTags": 18,
  "period": "last 30 days"
}
```

## Schema Design

### Why Separate Collections?

The system uses **separate collections** for each entity type rather than a single polymorphic collection:

**Advantages:**
- **Extensibility**: Adding a new entity type (e.g., `Collection`, `Playlist`) requires no schema migration
- **Type-specific fields**: Each entity can have unique fields without sparse indexes
- **Query optimization**: Indexes are tailored to each entity's access patterns
- **Clear boundaries**: Easier to reason about and maintain

**Trade-offs:**
- More collections to manage
- Search queries must aggregate across collections
- Slightly more complex codebase

### Collections

```typescript
// Tags collection
{
  _id: ObjectId,
  name: string,              // Unique, normalized (lowercase)
  embedding: number[384],    // Cohere embedding vector
  usageCount: number,        // Incremented atomically
  createdAt: Date,
  updatedAt: Date
}

// Sources collection
{
  _id: ObjectId,
  title: string,
  url: string,
  description: string,
  tagIds: ObjectId[],        // Embedded for fast reads
  createdAt: Date,
  updatedAt: Date
}

// Snippets collection
{
  _id: ObjectId,
  content: string,
  sourceId: ObjectId,        // Optional reference
  tagIds: ObjectId[],
  createdAt: Date,
  updatedAt: Date
}

// AIResponses collection
{
  _id: ObjectId,
  question: string,
  answer: string,
  tagIds: ObjectId[],
  createdAt: Date,
  updatedAt: Date
}
```

### Why Embedded Tag Arrays?

Tags are stored as **embedded ObjectId arrays** in entity documents rather than a separate junction collection:

**Advantages:**
- **Fast reads**: Single query to fetch entity with tags
- **Atomic updates**: `$addToSet` ensures idempotency
- **Index-friendly**: MongoDB can index array fields efficiently

**Trade-offs:**
- Document size grows with tags (MongoDB limit: 16MB)
- Denormalization requires careful usage count management

## Indexing Strategy

### Indexes Created

```javascript
// Tags
{ name: 1 }                    // Unique, for tag lookup
{ createdAt: 1 }               // For time-based analytics

// Sources, Snippets, AIResponses
{ tagIds: 1, createdAt: -1 }   // Compound: tag search + sort
{ createdAt: -1 }              // For recent content queries

// Snippets only
{ sourceId: 1 }                // For source-snippet relationships
```

### Index Strategy Rationale

**Compound Index: `{ tagIds: 1, createdAt: -1 }`**
- Supports both tag filtering and date sorting in a single index
- Order matters: `tagIds` (equality/array match) before `createdAt` (sort)
- Enables efficient `$in` and `$all` queries on tags

**Read vs. Write Trade-offs:**
- **Reads**: Dramatically faster with indexes (O(log n) vs O(n))
- **Writes**: Each index adds overhead (~10-15% per index)
- **Decision**: Prioritize read performance since search is the primary use case

**Cardinality Considerations:**

| Scale | Tags | Entities | Strategy |
|-------|------|----------|----------|
| < 10K tags | All in memory | < 100K | Current approach works well |
| 10K-100K tags | Partial caching | 100K-1M | Add tag popularity index, cache hot tags |
| > 100K tags | Selective loading | > 1M | Consider vector database (Pinecone, Weaviate) |

**Bottlenecks at Scale:**
1. **Cosine similarity computation**: O(n) for each search tag against all tags
   - **Solution**: Pre-compute similarity matrix, use approximate nearest neighbors (ANN)
2. **Cross-collection aggregation**: Querying 3+ collections per search
   - **Solution**: Materialized views or search index (Elasticsearch)
3. **Embedding generation**: API rate limits and latency
   - **Solution**: Batch processing, queue-based architecture

## Semantic Search Implementation

### How It Works

1. **User searches** for `tags=mongodb&mode=or`
2. **Find exact matches**: Query `tags` collection for `mongodb`
3. **Compute similarity**: Calculate cosine similarity between `mongodb` embedding and all other tag embeddings
4. **Expand tag list**: Include tags with similarity > 0.7 (e.g., `database`, `nosql`, `indexing`)
5. **Query entities**: Search across collections using expanded tag list
6. **Return results**: Include metadata showing which tags were expanded

### Cosine Similarity

**Formula:**
```
cos(θ) = (A · B) / (||A|| × ||B||)
```

**Interpretation:**
- `1.0`: Identical vectors (same tag)
- `0.7-0.99`: Highly related (e.g., `mongodb` ↔ `database`)
- `0.5-0.69`: Somewhat related
- `< 0.5`: Unrelated

**Threshold Choice (0.7):**
- Balances precision (relevant results) and recall (finding related content)
- Empirically tested to avoid false positives while surfacing semantically similar tags

### Caching Strategy

The system caches similarity computations in-memory:
- **Key**: Tag ID
- **Value**: Array of `{ tagId, similarity }` sorted by similarity
- **Invalidation**: Cache cleared when new tags are added (rare operation)

**Why In-Memory?**
- Fast lookups (O(1))
- Similarity relationships rarely change
- Memory footprint: ~10KB per tag with 100 similar tags

**Limitations:**
- Cache lost on server restart (acceptable for this use case)
- Not shared across instances (requires Redis for multi-instance deployments)

## Extending Semantic Search

### Current Approach: Cosine Similarity on Embeddings

**Pros:**
- Captures semantic meaning (e.g., `js` ↔ `javascript`)
- No manual curation needed
- Works across languages and domains

**Cons:**
- Computationally expensive at scale (O(n²) for all pairs)
- Requires external API (Cohere) for embeddings
- No explicit relationships (e.g., `mongodb` is a type of `database`)

### Alternative Approaches

#### 1. Tag Hierarchy (Parent-Child)

```typescript
{
  name: "mongodb",
  parent: "database",
  children: ["mongodb-atlas", "mongodb-compass"]
}
```

**Pros:**
- Explicit relationships, easy to understand
- Fast lookups (O(1) for parent/children)
- No external dependencies

**Cons:**
- Requires manual curation
- Rigid structure (tags can have multiple parents)
- Doesn't capture semantic similarity (e.g., `mongodb` ↔ `postgresql`)

#### 2. Namespaced Tags

```typescript
{
  name: "db/mongodb",
  namespace: "db"
}
```

**Pros:**
- Organizes tags by domain
- Prevents collisions (e.g., `lang/rust` vs `game/rust`)
- Simple to implement

**Cons:**
- Requires user discipline to use namespaces
- Doesn't surface cross-namespace relationships
- Limited semantic understanding

#### 3. Approximate Nearest Neighbors (ANN)

Use specialized vector databases (Pinecone, Weaviate, Qdrant) or libraries (FAISS, Annoy):

**Pros:**
- Sub-linear search time (O(log n))
- Scales to millions of vectors
- Optimized for similarity search

**Cons:**
- Additional infrastructure
- Complexity overhead for small datasets
- Approximate results (trade accuracy for speed)

### Recommended Hybrid Approach

For production at scale:

1. **Cohere embeddings** for semantic understanding
2. **ANN index** (FAISS) for fast similarity search
3. **Tag hierarchy** for explicit relationships (e.g., `database` → `mongodb`)
4. **Namespace prefixes** for organization (e.g., `lang/`, `db/`, `framework/`)

This combines the best of all approaches: semantic understanding, fast queries, explicit relationships, and organization.

## Concurrency & Idempotency

### Tag Attachment

```typescript
await collection.updateOne(
  { _id: entityId },
  { 
    $addToSet: { tagIds: { $each: tagIds } },  // Idempotent
    $set: { updatedAt: new Date() }
  }
);
```

**Why `$addToSet`?**
- Prevents duplicate tags on the same entity
- Atomic operation (no race conditions)
- Idempotent (same request twice = same result)

### Usage Count Increment

```typescript
await collection.updateMany(
  { _id: { $in: tagIds } },
  { $inc: { usageCount: 1 } }  // Atomic increment
);
```

**Why `$inc`?**
- Atomic operation (no lost updates)
- Safe under concurrent requests
- No need for read-modify-write cycle

## Testing

The system includes basic validation and error handling. To test:

```bash
# Start MongoDB
mongod

# Start the server
npm run dev

# Test health check
curl http://localhost:3000/health

# Test search (after seeding)
curl "http://localhost:3000/entities/search?tags=mongodb&mode=or"

# Test analytics
curl http://localhost:3000/tags/analytics
```

### Manual Testing Scenarios

1. **Idempotency**: Attach same tags twice, verify no duplicates
2. **Concurrency**: Run multiple attach requests simultaneously
3. **Semantic search**: Search for `mongodb`, verify `database` results appear
4. **AND vs OR modes**: Test both search modes with multiple tags
5. **Pagination**: Test with different page/limit values

## Scalability Analysis

### Where This System Breaks First

#### 1. Cosine Similarity Computation (10K+ tags)

**Problem**: O(n) comparison for each search tag against all tags

**Symptoms**:
- Search latency > 1 second
- High CPU usage during searches

**Solutions**:
- Pre-compute similarity matrix (O(n²) space)
- Use ANN algorithms (FAISS, Annoy)
- Move to vector database (Pinecone, Weaviate)

#### 2. Cross-Collection Aggregation (1M+ entities)

**Problem**: Querying 3 collections per search, sorting in-memory

**Symptoms**:
- Slow search responses
- Memory pressure from large result sets

**Solutions**:
- Dedicated search index (Elasticsearch, Typesense)
- Materialized views for common queries
- Sharding by entity type

#### 3. Embedding Generation (1K+ new tags/day)

**Problem**: Cohere API rate limits, latency

**Symptoms**:
- Tag attachment delays
- API quota exhaustion

**Solutions**:
- Queue-based processing (Bull, BullMQ)
- Batch embedding generation
- Self-hosted embedding models (Sentence Transformers)

### Recommended Architecture at Scale

```
┌─────────────┐
│   API       │
│  (Express)  │
└──────┬──────┘
       │
       ├─────────────┬─────────────┬─────────────┐
       │             │             │             │
   ┌───▼───┐   ┌────▼────┐   ┌────▼────┐   ┌───▼────┐
   │MongoDB│   │  Redis  │   │  FAISS  │   │ Queue  │
   │(Data) │   │ (Cache) │   │  (ANN)  │   │(Embed) │
   └───────┘   └─────────┘   └─────────┘   └────────┘
```

## Future Improvements

### High Priority

1. **Vector database integration**: Replace in-memory similarity with Pinecone/Weaviate
2. **Batch embedding generation**: Queue-based processing for new tags
3. **Search index**: Add Elasticsearch for full-text + semantic search
4. **Rate limiting**: Protect API endpoints from abuse
5. **Authentication**: Add API key or JWT-based auth

### Medium Priority

6. **Tag suggestions**: Recommend tags based on content analysis
7. **Tag merging**: Combine duplicate/similar tags (e.g., `js` → `javascript`)
8. **Bulk operations**: Attach tags to multiple entities at once
9. **Webhooks**: Notify external systems of tag changes
10. **Metrics**: Add Prometheus metrics for monitoring

### Low Priority

11. **Tag hierarchy**: Support parent-child relationships
12. **Tag aliases**: Map synonyms (e.g., `db` → `database`)
13. **Tag descriptions**: Add metadata to tags
14. **Tag permissions**: Control who can create/attach tags
15. **Audit log**: Track all tag operations

## Project Structure

```
gistr/
├── src/
│   ├── config/
│   │   ├── index.ts           # Environment configuration
│   │   ├── database.ts        # MongoDB connection
│   │   └── indexes.ts         # Index creation
│   ├── models/
│   │   ├── types.ts           # TypeScript interfaces
│   │   ├── Tag.ts             # Tag model
│   │   ├── Source.ts          # Source model
│   │   ├── Snippet.ts         # Snippet model
│   │   └── AIResponse.ts      # AIResponse model
│   ├── services/
│   │   ├── embedding.service.ts    # Cohere integration
│   │   ├── similarity.service.ts   # Cosine similarity
│   │   ├── tag.service.ts          # Tag operations
│   │   ├── search.service.ts       # Entity search
│   │   ├── analytics.service.ts    # Tag analytics
│   │   ├── init.service.ts         # Embedding initialization
│   │   └── seed.service.ts         # Database seeding
│   ├── routes/
│   │   ├── tags.routes.ts     # Tag endpoints
│   │   └── entities.routes.ts # Search endpoints
│   ├── utils/
│   │   ├── normalize.ts       # Tag normalization
│   │   └── similarity.ts      # Cosine similarity math
│   └── index.ts               # Server entry point
├── docs/
│   └── Full-Stack Engineer Assessment.md
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── IMPLEMENTATION_PLAN.md
└── README.md
```

## License

ISC

## Author

Built as part of the Gistr Full-Stack Engineer Assessment.
