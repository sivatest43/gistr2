# Implementation Plan - Multi-Entity Tagging & Semantic Search System

## Problem Statement
Build a backend system that allows users to tag different content types (Sources, Snippets, AI Responses) and search across them with semantic understanding. When searching for "mongodb", the system should also surface content tagged with related terms like "database", "nosql", or "backend" using cosine similarity on tag embeddings.

## Requirements

Based on our discussion:
- **Framework**: Express.js with TypeScript (not NestJS)
- **Database**: MongoDB with separate collections per entity type
- **Tag Storage**: Embedded tag arrays in entity documents for fast reads
- **Embeddings**: Pre-computed using Cohere's `embed-english-light-v3.0` API, stored in tag documents
- **Semantic Search**: Cosine similarity to find related tags (similarity threshold > 0.7)
- **Startup Behavior**: Generate embeddings for all seed tags when app starts
- **Focus**: Core features with excellent depth - schema design, indexing, concurrency, and semantic search
- **Optional Features**: Skip soft delete and tag explosion prevention to focus on core quality

## Background

### Cohere Embeddings
- The `cohere-ai` npm package provides TypeScript support for generating embeddings
- Use `embed()` method with `inputType: 'search_document'` for tag embeddings
- Model `embed-english-light-v3.0` outputs 384-dimensional vectors, optimized for semantic search
- Cohere offers a free tier suitable for development and testing

### MongoDB Indexing Strategy
- Compound indexes are critical for multi-field queries (e.g., filtering by entity type + tags)
- Index order matters: equality filters first, then range/array filters
- Array indexes on embedded tag fields enable efficient `$in` queries
- Write performance trade-off: each index adds overhead to insert/update operations

### Cosine Similarity
- Measures similarity between two vectors regardless of magnitude
- Formula: `cos(θ) = (A · B) / (||A|| × ||B||)`
- Score ranges from -1 (opposite) to 1 (identical); threshold of 0.7+ indicates strong semantic similarity
- Can be computed in-memory for small tag sets (< 10K tags)

## Proposed Solution

### Architecture
```
┌─────────────────────────────────────────────────────────┐
│                     Express API Layer                    │
├─────────────────────────────────────────────────────────┤
│  POST /tags/attach  │  GET /entities/search  │  GET /tags/analytics  │
└──────────┬──────────────────────┬────────────────────┬──┘
           │                      │                    │
           ▼                      ▼                    ▼
┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐
│   Tag Service    │   │  Search Service  │   │ Analytics Service│
│  - Normalize     │   │  - Exact match   │   │  - Aggregation   │
│  - Deduplicate   │   │  - Semantic      │   │  - Top tags      │
│  - Idempotency   │   │  - Pagination    │   │  - Breakdown     │
└────────┬─────────┘   └────────┬─────────┘   └────────┬─────────┘
         │                      │                       │
         ▼                      ▼                       ▼
┌─────────────────────────────────────────────────────────┐
│                    MongoDB Collections                   │
│  - sources        - snippets      - aiResponses         │
│  - tags (with embeddings)                               │
└─────────────────────────────────────────────────────────┘
```

### Schema Design

```typescript
// Separate collections for extensibility
collections: {
  sources: { _id, title, url, tagIds: ObjectId[], createdAt, ... }
  snippets: { _id, content, sourceId, tagIds: ObjectId[], createdAt, ... }
  aiResponses: { _id, question, answer, tagIds: ObjectId[], createdAt, ... }
  tags: { _id, name, embedding: number[384], usageCount, createdAt, updatedAt }
}
```

### Semantic Search Flow
1. User searches for `tags=mongodb&mode=or`
2. Find exact tag matches in `tags` collection
3. Compute cosine similarity between search tag embeddings and all other tag embeddings
4. Include tags with similarity > 0.7 in the expanded tag list
5. Query entity collections with expanded tag list using `$in` operator
6. Aggregate results, paginate, and return

## Task Breakdown

### Task 1: Project Setup & Configuration
- Initialize Node.js project with TypeScript, Express, and MongoDB driver
- Configure environment variables (MongoDB URI, Cohere API key, port)
- Set up project structure: `/src` with folders for `models`, `services`, `routes`, `utils`, `config`
- Add dev dependencies: `ts-node-dev`, `@types/express`, `@types/node`
- Create basic Express server with health check endpoint
- **Tests**: Verify server starts and health check returns 200
- **Demo**: `curl http://localhost:3000/health` returns `{"status": "ok"}`

### Task 2: MongoDB Connection & Base Models
- Create MongoDB connection utility with retry logic
- Define TypeScript interfaces for all entity types (Source, Snippet, AIResponse, Tag)
- Create base model class with common CRUD operations
- Implement connection pooling and graceful shutdown
- **Tests**: Verify MongoDB connection succeeds and handles connection failures
- **Demo**: Server logs show successful MongoDB connection on startup

### Task 3: Tag Model & Normalization Service
- Implement Tag model with schema validation
- Create tag normalization utility (lowercase, trim, deduplicate)
- Add method to find or create tags by name (upsert pattern)
- Implement atomic usage count increment using `$inc`
- **Tests**: Verify normalization handles edge cases (whitespace, case, duplicates)
- **Demo**: Create tags via MongoDB shell, verify normalization works correctly

### Task 4: Cohere Integration & Embedding Generation
- Install `cohere-ai` package and create embedding service
- Implement batch embedding generation (handle Cohere API rate limits)
- Create startup script to generate embeddings for all existing tags
- Add error handling and retry logic for API failures
- Store embeddings as arrays in tag documents
- **Tests**: Mock Cohere API, verify embedding generation and storage
- **Demo**: Run startup script, verify tags collection has embedding arrays populated

### Task 5: Entity Models (Source, Snippet, AIResponse)
- Create models for all three entity types with separate collections
- Implement common interface for tag attachment across entity types
- Add validation for required fields per entity type
- Create seed data with overlapping tags across entity types
- **Tests**: Verify entity creation and tag relationship storage
- **Demo**: Insert seed data, query MongoDB to show entities with embedded tagIds

### Task 6: POST /tags/attach Endpoint
- Implement idempotent tag attachment endpoint
- Handle concurrent requests using MongoDB's `$addToSet` operator
- Normalize tags before attachment
- Update tag usage counts atomically
- Generate embeddings for new tags on-the-fly
- Return attached tags with metadata
- **Tests**: Verify idempotency, concurrency safety, duplicate prevention
- **Demo**: Attach tags to entities via API, verify no duplicates on repeated calls

### Task 7: Compound Indexes for Query Performance
- Create compound indexes on entity collections: `{tagIds: 1, createdAt: -1}`
- Create index on tags collection: `{name: 1}` (unique)
- Add index for analytics: `{createdAt: 1}`
- Document index strategy in README with cardinality analysis
- **Tests**: Use `explain()` to verify indexes are used in queries
- **Demo**: Run queries with `.explain()`, show index usage in logs

### Task 8: Cosine Similarity Utility
- Implement cosine similarity calculation function
- Create service to find semantically similar tags given a tag name
- Add caching layer for similarity computations (in-memory Map)
- Set similarity threshold at 0.7 for related tag detection
- **Tests**: Verify cosine similarity calculation with known vectors
- **Demo**: Given a tag, log its top 5 semantically similar tags with scores

### Task 9: GET /entities/search - Exact Match
- Implement search endpoint with query parameters (entityType, tags, mode, page, limit)
- Support AND mode (entity must have all tags) using `$all`
- Support OR mode (entity must have any tag) using `$in`
- Implement pagination with skip/limit
- Query across specified entity collections
- Return unified results with entity type metadata
- **Tests**: Verify AND/OR modes, pagination, entity type filtering
- **Demo**: Search for exact tag matches, show paginated results

### Task 10: GET /entities/search - Semantic Enhancement
- Extend search to include semantically related tags
- For each search tag, find similar tags (cosine similarity > 0.7)
- Expand tag list with related tags before querying entities
- Add metadata to response showing which tags were expanded
- Maintain performance with reasonable similarity computation limits
- **Tests**: Verify semantic expansion finds related content
- **Demo**: Search for "mongodb", show results also tagged with "database", "nosql"

### Task 11: GET /tags/analytics Endpoint
- Implement analytics endpoint with MongoDB aggregation pipeline
- Return total usage count per tag
- Break down usage by entity type using `$lookup` and `$group`
- Support time-based filtering (top tags in last N days)
- Sort by usage count descending
- **Tests**: Verify aggregation accuracy with known seed data
- **Demo**: Call analytics endpoint, show top tags with entity type breakdown

### Task 12: Error Handling & Validation
- Add request validation middleware using express-validator
- Implement global error handler with appropriate HTTP status codes
- Add logging for errors and important operations
- Handle edge cases (empty tags, invalid entity types, missing entities)
- Return meaningful error messages
- **Tests**: Verify validation catches invalid inputs
- **Demo**: Send invalid requests, show proper error responses

### Task 13: Documentation & README
- Document API endpoints with request/response examples
- Explain schema design decisions and extensibility approach
- Describe semantic search implementation and trade-offs
- Analyze scalability limits and bottlenecks
- Document index strategy with read/write trade-offs
- Include setup instructions and environment variables
- Add section on future improvements
- **Tests**: N/A
- **Demo**: README is comprehensive and answers all assessment questions
