"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.embeddingService = exports.EmbeddingService = void 0;
const cohere_ai_1 = require("cohere-ai");
const config_1 = require("../config");
class EmbeddingService {
    constructor() {
        this.client = new cohere_ai_1.CohereClientV2({
            token: config_1.config.cohereApiKey,
        });
    }
    async generateEmbeddings(texts) {
        if (texts.length === 0)
            return [];
        try {
            const response = await this.client.embed({
                texts,
                model: 'embed-english-light-v3.0',
                inputType: 'search_document',
                embeddingTypes: ['float'],
            });
            return response.embeddings?.float || [];
        }
        catch (error) {
            console.error('Error generating embeddings:', error);
            throw error;
        }
    }
    async generateEmbedding(text) {
        const embeddings = await this.generateEmbeddings([text]);
        return embeddings[0] || [];
    }
}
exports.EmbeddingService = EmbeddingService;
exports.embeddingService = new EmbeddingService();
