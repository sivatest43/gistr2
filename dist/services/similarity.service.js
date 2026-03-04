"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SimilarityService = void 0;
const Tag_1 = require("../models/Tag");
const similarity_1 = require("../utils/similarity");
const config_1 = require("../config");
class SimilarityService {
    constructor() {
        this.tagModel = new Tag_1.TagModel();
        this.similarityCache = new Map();
    }
    async findSimilarTags(tagNames) {
        const tags = await this.tagModel.findByNames(tagNames);
        const tagsWithEmbeddings = tags.filter(tag => tag.embedding && tag.embedding.length > 0);
        if (tagsWithEmbeddings.length === 0) {
            return tags;
        }
        const allTags = await this.tagModel.findAll();
        const similarTagIds = new Set();
        // Add original tags
        tags.forEach(tag => {
            if (tag._id)
                similarTagIds.add(tag._id.toString());
        });
        // Find similar tags
        for (const searchTag of tagsWithEmbeddings) {
            const cacheKey = searchTag._id.toString();
            let similarTags = this.similarityCache.get(cacheKey);
            if (!similarTags) {
                similarTags = [];
                for (const candidateTag of allTags) {
                    if (candidateTag._id?.toString() === searchTag._id?.toString() ||
                        !candidateTag.embedding ||
                        candidateTag.embedding.length === 0) {
                        continue;
                    }
                    const similarity = (0, similarity_1.cosineSimilarity)(searchTag.embedding, candidateTag.embedding);
                    if (similarity >= config_1.config.semanticSimilarityThreshold) {
                        similarTags.push({
                            tagId: candidateTag._id.toString(),
                            similarity
                        });
                    }
                }
                similarTags.sort((a, b) => b.similarity - a.similarity);
                this.similarityCache.set(cacheKey, similarTags);
            }
            similarTags.forEach(item => similarTagIds.add(item.tagId));
        }
        const expandedTags = allTags.filter(tag => tag._id && similarTagIds.has(tag._id.toString()));
        return expandedTags;
    }
    clearCache() {
        this.similarityCache.clear();
    }
}
exports.SimilarityService = SimilarityService;
