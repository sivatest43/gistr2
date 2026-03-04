"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const config_1 = require("./config");
const database_1 = require("./config/database");
const indexes_1 = require("./config/indexes");
const seed_service_1 = require("./services/seed.service");
const init_service_1 = require("./services/init.service");
const tags_routes_1 = __importDefault(require("./routes/tags.routes"));
const entities_routes_1 = __importDefault(require("./routes/entities.routes"));
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
app.use('/tags', tags_routes_1.default);
app.use('/entities', entities_routes_1.default);
// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});
const startServer = async () => {
    try {
        await database_1.database.connect();
        await (0, indexes_1.createIndexes)();
        // Check if database is empty and seed if needed
        const db = database_1.database.getDb();
        const tagsCount = await db.collection('tags').countDocuments();
        if (tagsCount === 0) {
            console.log('Database is empty, seeding...');
            await (0, seed_service_1.seedDatabase)();
        }
        await (0, init_service_1.initializeEmbeddings)();
        app.listen(config_1.config.port, () => {
            console.log(`Server running on port ${config_1.config.port}`);
        });
        process.on('SIGINT', async () => {
            console.log('\nShutting down gracefully...');
            await database_1.database.disconnect();
            process.exit(0);
        });
    }
    catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};
startServer();
exports.default = app;
