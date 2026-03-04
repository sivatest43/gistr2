import { TagModel } from '../models/Tag';
import { embeddingService } from './embedding.service';
import { config } from '../config';

export const initializeEmbeddings = async (): Promise<void> => {
  if (!config.cohereApiKey) {
    console.log('Skipping embedding generation: COHERE_API_KEY not set');
    return;
  }

  try {
    const tagModel = new TagModel();
    const tags = await tagModel.findAll();
    const tagsWithoutEmbeddings = tags.filter(tag => !tag.embedding);

    if (tagsWithoutEmbeddings.length === 0) {
      console.log('All tags already have embeddings');
      return;
    }

    console.log(`Generating embeddings for ${tagsWithoutEmbeddings.length} tags...`);

    const batchSize = 96;
    for (let i = 0; i < tagsWithoutEmbeddings.length; i += batchSize) {
      const batch = tagsWithoutEmbeddings.slice(i, i + batchSize);
      const tagNames = batch.map(tag => tag.name);
      
      const embeddings = await embeddingService.generateEmbeddings(tagNames);

      for (let j = 0; j < batch.length; j++) {
        if (batch[j]._id) {
          await tagModel.updateEmbedding(batch[j]._id!, embeddings[j]);
        }
      }

      console.log(`Processed ${Math.min(i + batchSize, tagsWithoutEmbeddings.length)}/${tagsWithoutEmbeddings.length} tags`);
    }

    console.log('Embedding generation complete');
  } catch (error) {
    console.error('Error initializing embeddings:', error);
  }
};
