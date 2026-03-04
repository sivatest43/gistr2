"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIResponseModel = void 0;
const database_1 = require("../config/database");
class AIResponseModel {
    constructor() {
        this.collection = database_1.database.getDb().collection('aiResponses');
    }
    async create(data) {
        const aiResponse = {
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        const result = await this.collection.insertOne(aiResponse);
        return { ...aiResponse, _id: result.insertedId };
    }
    async findById(id) {
        return this.collection.findOne({ _id: id });
    }
    async attachTags(id, tagIds) {
        await this.collection.updateOne({ _id: id }, {
            $addToSet: { tagIds: { $each: tagIds } },
            $set: { updatedAt: new Date() }
        });
    }
    async searchByTags(tagIds, mode, skip, limit) {
        const query = mode === 'and'
            ? { tagIds: { $all: tagIds } }
            : { tagIds: { $in: tagIds } };
        return this.collection
            .find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray();
    }
}
exports.AIResponseModel = AIResponseModel;
