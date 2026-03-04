"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagModel = void 0;
const database_1 = require("../config/database");
class TagModel {
    constructor() {
        this.collection = database_1.database.getDb().collection('tags');
    }
    async findOrCreate(tagNames) {
        const tags = [];
        for (const name of tagNames) {
            const result = await this.collection.findOneAndUpdate({ name }, {
                $setOnInsert: {
                    name,
                    usageCount: 0,
                    createdAt: new Date(),
                },
                $set: {
                    updatedAt: new Date(),
                },
            }, { upsert: true, returnDocument: 'after' });
            if (result) {
                tags.push(result);
            }
        }
        return tags;
    }
    async incrementUsageCount(tagIds) {
        await this.collection.updateMany({ _id: { $in: tagIds } }, { $inc: { usageCount: 1 } });
    }
    async findByIds(tagIds) {
        return this.collection.find({ _id: { $in: tagIds } }).toArray();
    }
    async findByNames(names) {
        return this.collection.find({ name: { $in: names } }).toArray();
    }
    async findAll() {
        return this.collection.find({}).toArray();
    }
    async updateEmbedding(tagId, embedding) {
        await this.collection.updateOne({ _id: tagId }, { $set: { embedding, updatedAt: new Date() } });
    }
}
exports.TagModel = TagModel;
