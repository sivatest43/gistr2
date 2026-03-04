# Deployment Guide

## Local Development

See [QUICKSTART.md](./QUICKSTART.md) for local setup instructions.

## Production Deployment

### Option 1: Traditional Server (VPS/EC2)

#### Prerequisites
- Ubuntu 20.04+ or similar Linux distribution
- Node.js 18+ installed
- MongoDB 5.0+ installed or MongoDB Atlas account
- Domain name (optional)

#### Steps

1. **Clone and Install**
   ```bash
   git clone <your-repo-url>
   cd gistr
   npm install
   npm run build
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   nano .env
   ```
   
   Set production values:
   ```
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/gistr
   COHERE_API_KEY=your_production_api_key
   ```

3. **Setup MongoDB**
   ```bash
   # Install MongoDB
   wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   
   # Start MongoDB
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

4. **Setup PM2 (Process Manager)**
   ```bash
   npm install -g pm2
   pm2 start dist/index.js --name gistr
   pm2 save
   pm2 startup
   ```

5. **Setup Nginx (Reverse Proxy)**
   ```bash
   sudo apt-get install nginx
   ```
   
   Create `/etc/nginx/sites-available/gistr`:
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
   
   Enable site:
   ```bash
   sudo ln -s /etc/nginx/sites-available/gistr /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

6. **Setup SSL (Optional but Recommended)**
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

### Option 2: Docker Deployment

#### Create Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

#### Create docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - MONGODB_URI=mongodb://mongo:27017/gistr
      - COHERE_API_KEY=${COHERE_API_KEY}
      - PORT=3000
    depends_on:
      - mongo
    restart: unless-stopped

  mongo:
    image: mongo:5.0
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    restart: unless-stopped

volumes:
  mongo-data:
```

#### Deploy

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

### Option 3: Cloud Platforms

#### Heroku

1. **Create Heroku App**
   ```bash
   heroku create gistr-app
   ```

2. **Add MongoDB Atlas**
   ```bash
   heroku addons:create mongolab:sandbox
   ```

3. **Set Environment Variables**
   ```bash
   heroku config:set COHERE_API_KEY=your_api_key
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

#### Railway

1. Create new project on [railway.app](https://railway.app)
2. Connect GitHub repository
3. Add MongoDB plugin
4. Set environment variables in dashboard
5. Deploy automatically on push

#### Render

1. Create new Web Service on [render.com](https://render.com)
2. Connect GitHub repository
3. Set build command: `npm install && npm run build`
4. Set start command: `npm start`
5. Add MongoDB Atlas connection string
6. Set environment variables
7. Deploy

### Option 4: Serverless (AWS Lambda + MongoDB Atlas)

Not recommended for this application due to:
- Long-running embedding generation on startup
- In-memory similarity cache
- Better suited for traditional server deployment

## MongoDB Atlas Setup (Recommended for Production)

1. **Create Account**
   - Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for free tier

2. **Create Cluster**
   - Choose cloud provider (AWS/GCP/Azure)
   - Select region closest to your users
   - Choose M0 (free tier) or higher

3. **Configure Access**
   - Database Access: Create user with read/write permissions
   - Network Access: Add your server's IP or 0.0.0.0/0 (not recommended for production)

4. **Get Connection String**
   - Click "Connect" → "Connect your application"
   - Copy connection string
   - Replace `<password>` with your database user password
   - Set as `MONGODB_URI` in your environment

## Environment Variables

### Required
- `MONGODB_URI`: MongoDB connection string
- `COHERE_API_KEY`: Cohere API key for embeddings

### Optional
- `PORT`: Server port (default: 3000)

## Monitoring & Maintenance

### Health Checks

```bash
# Check if server is running
curl https://your-domain.com/health

# Expected response: {"status":"ok"}
```

### Logs

```bash
# PM2
pm2 logs gistr

# Docker
docker-compose logs -f app

# Heroku
heroku logs --tail
```

### Database Backups

```bash
# Local MongoDB
mongodump --uri="mongodb://localhost:27017/gistr" --out=/backup/$(date +%Y%m%d)

# MongoDB Atlas
# Use Atlas UI: Clusters → ... → Backup
```

### Performance Monitoring

Consider adding:
- **Application Performance Monitoring**: New Relic, Datadog, or Sentry
- **Uptime Monitoring**: UptimeRobot, Pingdom
- **Log Aggregation**: Loggly, Papertrail

## Scaling Considerations

### Horizontal Scaling

Current limitations:
- In-memory similarity cache not shared across instances
- No session management needed (stateless API)

Solutions:
- Add Redis for shared similarity cache
- Use load balancer (Nginx, AWS ALB)
- Deploy multiple instances behind load balancer

### Database Scaling

- **Vertical**: Upgrade MongoDB Atlas tier
- **Horizontal**: Enable sharding (for > 1M entities)
- **Read Replicas**: For read-heavy workloads

### Caching Layer

Add Redis for:
- Similarity cache (shared across instances)
- Search result caching
- Rate limiting

## Security Checklist

- [ ] Use HTTPS (SSL certificate)
- [ ] Set strong MongoDB passwords
- [ ] Restrict MongoDB network access
- [ ] Add API authentication (JWT/API keys)
- [ ] Implement rate limiting
- [ ] Enable CORS with whitelist
- [ ] Keep dependencies updated (`npm audit`)
- [ ] Use environment variables (never commit secrets)
- [ ] Enable MongoDB authentication
- [ ] Regular security audits

## Cost Estimation

### Small Scale (< 10K tags, < 100K entities)

- **MongoDB Atlas**: Free (M0 tier)
- **Cohere API**: Free tier (100 API calls/min)
- **Server**: $5-10/month (DigitalOcean, Linode)
- **Total**: ~$5-10/month

### Medium Scale (10K-100K tags, 100K-1M entities)

- **MongoDB Atlas**: $57/month (M10 tier)
- **Cohere API**: Pay-as-you-go (~$20/month)
- **Server**: $20-40/month (2-4 GB RAM)
- **Total**: ~$100-120/month

### Large Scale (> 100K tags, > 1M entities)

- **MongoDB Atlas**: $200+/month (M30+ tier)
- **Cohere API**: $100+/month
- **Servers**: $200+/month (multiple instances)
- **Vector DB**: $100+/month (Pinecone/Weaviate)
- **Total**: ~$600+/month

## Troubleshooting

### High Memory Usage

- Check similarity cache size
- Consider clearing cache periodically
- Implement cache size limits

### Slow Search Queries

- Verify indexes are being used (`explain()`)
- Check MongoDB Atlas performance metrics
- Consider adding search index (Elasticsearch)

### Embedding Generation Failures

- Check Cohere API key validity
- Verify API rate limits
- Implement retry logic with exponential backoff

## Support

For issues or questions:
1. Check [QUICKSTART.md](./QUICKSTART.md)
2. Review [README.md](./README.md)
3. Check application logs
4. Open GitHub issue
