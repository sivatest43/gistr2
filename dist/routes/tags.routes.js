"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const tag_service_1 = require("../services/tag.service");
const analytics_service_1 = require("../services/analytics.service");
const router = (0, express_1.Router)();
const tagService = new tag_service_1.TagService();
const analyticsService = new analytics_service_1.AnalyticsService();
router.post('/attach', async (req, res) => {
    try {
        const { entityType, entityId, tags } = req.body;
        if (!entityType || !entityId || !tags || !Array.isArray(tags)) {
            return res.status(400).json({
                error: 'Missing required fields: entityType, entityId, tags'
            });
        }
        if (!['source', 'snippet', 'aiResponse'].includes(entityType)) {
            return res.status(400).json({
                error: 'Invalid entityType. Must be: source, snippet, or aiResponse'
            });
        }
        const result = await tagService.attachTags(entityType, entityId, tags);
        res.json({
            success: true,
            entityType,
            entityId,
            attached: result.attached,
            tags: result.tags.map(tag => ({
                id: tag._id,
                name: tag.name,
                usageCount: tag.usageCount
            }))
        });
    }
    catch (error) {
        console.error('Error attaching tags:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Internal server error'
        });
    }
});
router.get('/analytics', async (req, res) => {
    try {
        const { days } = req.query;
        let daysNum;
        if (days) {
            daysNum = parseInt(days, 10);
            if (isNaN(daysNum) || daysNum < 1) {
                return res.status(400).json({ error: 'Invalid days parameter' });
            }
        }
        const analytics = await analyticsService.getTagAnalytics(daysNum);
        res.json(analytics);
    }
    catch (error) {
        console.error('Error getting analytics:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Internal server error'
        });
    }
});
exports.default = router;
