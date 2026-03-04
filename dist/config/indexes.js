"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createIndexes = void 0;
const database_1 = require("../config/database");
const createIndexes = async () => {
    console.log('Creating indexes...');
    const db = database_1.database.getDb();
    // Tags collection indexes
    await db.collection('tags').createIndex({ name: 1 }, { unique: true });
    await db.collection('tags').createIndex({ createdAt: 1 });
    // Sources collection indexes
    await db.collection('sources').createIndex({ tagIds: 1, createdAt: -1 });
    await db.collection('sources').createIndex({ createdAt: -1 });
    // Snippets collection indexes
    await db.collection('snippets').createIndex({ tagIds: 1, createdAt: -1 });
    await db.collection('snippets').createIndex({ sourceId: 1 });
    await db.collection('snippets').createIndex({ createdAt: -1 });
    // AIResponses collection indexes
    await db.collection('aiResponses').createIndex({ tagIds: 1, createdAt: -1 });
    await db.collection('aiResponses').createIndex({ createdAt: -1 });
    console.log('Indexes created successfully');
};
exports.createIndexes = createIndexes;
