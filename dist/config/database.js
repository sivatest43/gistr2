"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.database = void 0;
const mongodb_1 = require("mongodb");
const config_1 = require("../config");
class Database {
    constructor() {
        this.client = null;
        this.db = null;
    }
    async connect() {
        if (this.db)
            return this.db;
        try {
            this.client = new mongodb_1.MongoClient(config_1.config.mongoUri);
            await this.client.connect();
            this.db = this.client.db();
            console.log('MongoDB connected successfully');
            return this.db;
        }
        catch (error) {
            console.error('MongoDB connection error:', error);
            throw error;
        }
    }
    getDb() {
        if (!this.db) {
            throw new Error('Database not connected. Call connect() first.');
        }
        return this.db;
    }
    async disconnect() {
        if (this.client) {
            await this.client.close();
            this.client = null;
            this.db = null;
            console.log('MongoDB disconnected');
        }
    }
}
exports.database = new Database();
