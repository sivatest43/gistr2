"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagService = void 0;
const mongodb_1 = require("mongodb");
const Tag_1 = require("../models/Tag");
const Source_1 = require("../models/Source");
const Snippet_1 = require("../models/Snippet");
const AIResponse_1 = require("../models/AIResponse");
const normalize_1 = require("../utils/normalize");
const embedding_service_1 = require("./embedding.service");
const config_1 = require("../config");
class TagService {
    constructor() {
        this.tagModel = new Tag_1.TagModel();
        this.sourceModel = new Source_1.SourceModel();
        this.snippetModel = new Snippet_1.SnippetModel();
        this.aiResponseModel = new AIResponse_1.AIResponseModel();
    }
    async attachTags(entityType, entityId, tagNames) {
        const normalizedTags = (0, normalize_1.normalizeTags)(tagNames);
        if (normalizedTags.length === 0) {
            throw new Error('No valid tags provided');
        }
        const objectId = new mongodb_1.ObjectId(entityId);
        // Verify entity exists
        const model = this.getModel(entityType);
        const entity = await model.findById(objectId);
        if (!entity) {
            throw new Error(`${entityType} not found`);
        }
        // Find or create tags
        const tags = await this.tagModel.findOrCreate(normalizedTags);
        // Generate embeddings for new tags
        if (config_1.config.cohereApiKey) {
            const tagsWithoutEmbeddings = tags.filter(tag => !tag.embedding);
            if (tagsWithoutEmbeddings.length > 0) {
                const embeddings = await embedding_service_1.embeddingService.generateEmbeddings(tagsWithoutEmbeddings.map(t => t.name));
                for (let i = 0; i < tagsWithoutEmbeddings.length; i++) {
                    await this.tagModel.updateEmbedding(tagsWithoutEmbeddings[i]._id, embeddings[i]);
                }
            }
        }
        const tagIds = tags.map(tag => tag._id);
        // Attach tags to entity (idempotent with $addToSet)
        await model.attachTags(objectId, tagIds);
        // Increment usage counts
        await this.tagModel.incrementUsageCount(tagIds);
        return { tags, attached: tagIds.length };
    }
    getModel(entityType) {
        switch (entityType) {
            case 'source':
                return this.sourceModel;
            case 'snippet':
                return this.snippetModel;
            case 'aiResponse':
                return this.aiResponseModel;
            default:
                throw new Error(`Invalid entity type: ${entityType}`);
        }
    }
}
exports.TagService = TagService;
