import { CohereClientV2 } from 'cohere-ai';
import { config } from '../config';

export class EmbeddingService {
  private client: CohereClientV2;

  constructor() {
    this.client = new CohereClientV2({
      token: config.cohereApiKey,
    });
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    try {
      const response = await this.client.embed({
        texts,
        model: 'embed-english-light-v3.0',
        inputType: 'search_document',
        embeddingTypes: ['float'],
      });

      return response.embeddings?.float || [];
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw error;
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const embeddings = await this.generateEmbeddings([text]);
    return embeddings[0] || [];
  }
}

export const embeddingService = new EmbeddingService();
