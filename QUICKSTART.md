# Quick Start Guide

## Prerequisites

1. **MongoDB**: Install and start MongoDB
   ```bash
   # macOS (with Homebrew)
   brew install mongodb-community
   brew services start mongodb-community
   
   # Ubuntu/Debian
   sudo apt-get install mongodb
   sudo systemctl start mongodb
   
   # Or use Docker
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   ```

2. **Cohere API Key**: Get a free API key from [cohere.com](https://cohere.com)
   - Sign up for a free account
   - Navigate to API Keys section
   - Copy your API key

## Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd gistr

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env and add your COHERE_API_KEY
```

## Running the Application

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm run build
npm start
```

## Testing the API

### 1. Health Check
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{"status":"ok"}
```

### 2. Search for Tags (Semantic Search)
```bash
curl "http://localhost:3000/entities/search?tags=mongodb&mode=or"
```

This will return entities tagged with `mongodb` AND semantically related tags like `database`, `nosql`, etc.

### 3. Attach Tags to an Entity

First, get an entity ID from the search results, then:

```bash
curl -X POST http://localhost:3000/tags/attach \
  -H "Content-Type: application/json" \
  -d '{
    "entityType": "source",
    "entityId": "YOUR_ENTITY_ID_HERE",
    "tags": ["performance", "optimization"]
  }'
```

### 4. View Tag Analytics
```bash
curl "http://localhost:3000/tags/analytics"
```

Or filter by time period:
```bash
curl "http://localhost:3000/tags/analytics?days=30"
```

## Testing Semantic Search

1. Search for `mongodb`:
   ```bash
   curl "http://localhost:3000/entities/search?tags=mongodb"
   ```
   
   Notice the `expandedTags` field includes related tags like `database`, `nosql`, `indexing`

2. Search for `database`:
   ```bash
   curl "http://localhost:3000/entities/search?tags=database"
   ```
   
   You'll see results tagged with `mongodb`, `postgresql`, `sql`, etc.

3. Compare AND vs OR modes:
   ```bash
   # OR mode (default) - entities with ANY of the tags
   curl "http://localhost:3000/entities/search?tags=mongodb,typescript&mode=or"
   
   # AND mode - entities with ALL of the tags
   curl "http://localhost:3000/entities/search?tags=mongodb,database&mode=and"
   ```

## Testing Idempotency

Attach the same tags multiple times to verify no duplicates are created:

```bash
# First request
curl -X POST http://localhost:3000/tags/attach \
  -H "Content-Type: application/json" \
  -d '{
    "entityType": "source",
    "entityId": "YOUR_ENTITY_ID",
    "tags": ["test1", "test2"]
  }'

# Second request (same tags)
curl -X POST http://localhost:3000/tags/attach \
  -H "Content-Type: application/json" \
  -d '{
    "entityType": "source",
    "entityId": "YOUR_ENTITY_ID",
    "tags": ["test1", "test2"]
  }'
```

Both requests should return the same result, and the entity should only have one instance of each tag.

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution**: Make sure MongoDB is running:
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB
brew services start mongodb-community  # macOS
sudo systemctl start mongodb           # Linux
```

### Cohere API Error
```
Error generating embeddings: Unauthorized
```

**Solution**: Check your `.env` file has a valid `COHERE_API_KEY`

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution**: Change the port in `.env`:
```
PORT=3001
```

## Next Steps

1. Explore the codebase structure in `src/`
2. Read the full README.md for detailed documentation
3. Check IMPLEMENTATION_PLAN.md to understand the architecture
4. Experiment with different search queries and tag combinations
