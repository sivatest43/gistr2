import express, { Request, Response } from 'express';
import { config } from './config';
import { database } from './config/database';
import { createIndexes } from './config/indexes';
import { seedDatabase } from './services/seed.service';
import { initializeEmbeddings } from './services/init.service';
import tagsRoutes from './routes/tags.routes';
import entitiesRoutes from './routes/entities.routes';

const app = express();

app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.use('/tags', tagsRoutes);
app.use('/entities', entitiesRoutes);

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const startServer = async () => {
  try {
    await database.connect();
    await createIndexes();
    
    // Check if database is empty and seed if needed
    const db = database.getDb();
    const tagsCount = await db.collection('tags').countDocuments();
    
    if (tagsCount === 0) {
      console.log('Database is empty, seeding...');
      await seedDatabase();
    }
    
    await initializeEmbeddings();
    
    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
    });

    process.on('SIGINT', async () => {
      console.log('\nShutting down gracefully...');
      await database.disconnect();
      process.exit(0);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
