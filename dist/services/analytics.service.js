"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const Tag_1 = require("../models/Tag");
const database_1 = require("../config/database");
class AnalyticsService {
    constructor() {
        this.tagModel = new Tag_1.TagModel();
    }
    async getTagAnalytics(days) {
        const db = database_1.database.getDb();
        let dateFilter = {};
        if (days) {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);
            dateFilter = { createdAt: { $gte: startDate } };
        }
        // Get all tags with their usage counts
        const tags = await this.tagModel.findAll();
        // Aggregate usage by entity type
        const collections = ['sources', 'snippets', 'aiResponses'];
        const tagBreakdown = new Map();
        for (const tag of tags) {
            const breakdown = {
                tagId: tag._id,
                tagName: tag.name,
                totalUsage: tag.usageCount,
                byEntityType: {},
                createdAt: tag.createdAt
            };
            for (const collectionName of collections) {
                const count = await db.collection(collectionName).countDocuments({
                    tagIds: tag._id,
                    ...dateFilter
                });
                const entityType = collectionName.replace(/s$/, '');
                breakdown.byEntityType[entityType] = count;
            }
            tagBreakdown.set(tag._id.toString(), breakdown);
        }
        // Convert to array and sort by usage
        const analytics = Array.from(tagBreakdown.values())
            .sort((a, b) => b.totalUsage - a.totalUsage);
        return {
            tags: analytics,
            totalTags: analytics.length,
            period: days ? `last ${days} days` : 'all time'
        };
    }
}
exports.AnalyticsService = AnalyticsService;
