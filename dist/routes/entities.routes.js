"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const search_service_1 = require("../services/search.service");
const router = (0, express_1.Router)();
const searchService = new search_service_1.SearchService();
router.get('/search', async (req, res) => {
    try {
        const { entityType, tags, mode = 'or', page = '1', limit = '20' } = req.query;
        if (!tags) {
            return res.status(400).json({ error: 'Missing required parameter: tags' });
        }
        const tagArray = typeof tags === 'string' ? tags.split(',') : [];
        if (tagArray.length === 0) {
            return res.status(400).json({ error: 'No valid tags provided' });
        }
        if (mode !== 'and' && mode !== 'or') {
            return res.status(400).json({ error: 'Invalid mode. Must be: and or or' });
        }
        if (entityType && !['source', 'snippet', 'aiResponse'].includes(entityType)) {
            return res.status(400).json({
                error: 'Invalid entityType. Must be: source, snippet, or aiResponse'
            });
        }
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        if (isNaN(pageNum) || pageNum < 1) {
            return res.status(400).json({ error: 'Invalid page number' });
        }
        if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
            return res.status(400).json({ error: 'Invalid limit (must be 1-100)' });
        }
        const result = await searchService.searchEntities({
            entityType: entityType,
            tags: tagArray,
            mode: mode,
            page: pageNum,
            limit: limitNum
        });
        res.json(result);
    }
    catch (error) {
        console.error('Error searching entities:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Internal server error'
        });
    }
});
exports.default = router;
