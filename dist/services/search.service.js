"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchService = void 0;
const Source_1 = require("../models/Source");
const Snippet_1 = require("../models/Snippet");
const AIResponse_1 = require("../models/AIResponse");
const similarity_service_1 = require("./similarity.service");
const normalize_1 = require("../utils/normalize");
class SearchService {
    constructor() {
        this.sourceModel = new Source_1.SourceModel();
        this.snippetModel = new Snippet_1.SnippetModel();
        this.aiResponseModel = new AIResponse_1.AIResponseModel();
        this.similarityService = new similarity_service_1.SimilarityService();
    }
    async searchEntities(params) {
        const { entityType, tags, mode, page, limit } = params;
        const normalizedTags = (0, normalize_1.normalizeTags)(tags);
        if (normalizedTags.length === 0) {
            throw new Error('No valid tags provided');
        }
        // Find similar tags (semantic search)
        const expandedTags = await this.similarityService.findSimilarTags(normalizedTags);
        const tagIds = expandedTags.map(tag => tag._id);
        const skip = (page - 1) * limit;
        const entityTypes = entityType ? [entityType] : ['source', 'snippet', 'aiResponse'];
        const results = [];
        for (const type of entityTypes) {
            const model = this.getModel(type);
            const entities = await model.searchByTags(tagIds, mode, skip, limit);
            results.push(...entities.map(entity => ({
                ...entity,
                entityType: type
            })));
        }
        // Sort by createdAt descending
        results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        // Apply pagination to combined results
        const paginatedResults = results.slice(0, limit);
        return {
            results: paginatedResults,
            page,
            limit,
            total: results.length,
            searchTags: normalizedTags,
            expandedTags: expandedTags.map(tag => tag.name),
            semanticExpansion: expandedTags.length > normalizedTags.length
        };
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
exports.SearchService = SearchService;
