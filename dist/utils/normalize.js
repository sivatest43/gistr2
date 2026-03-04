"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeTags = void 0;
const normalizeTags = (tags) => {
    const normalized = tags
        .map(tag => tag.trim().toLowerCase())
        .filter(tag => tag.length > 0);
    return [...new Set(normalized)];
};
exports.normalizeTags = normalizeTags;
