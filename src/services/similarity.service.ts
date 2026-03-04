import { TagModel } from '../models/Tag';
import { Tag } from '../models/types';
import { cosineSimilarity } from '../utils/similarity';
import { config } from '../config';

export class SimilarityService {
  private tagModel: TagModel;
  private similarityCache: Map<string, { tagId: string; similarity: number }[]>;

  constructor() {
    this.tagModel = new TagModel();
    this.similarityCache = new Map();
  }

  async findSimilarTags(tagNames: string[]): Promise<Tag[]> {
    const tags = await this.tagModel.findByNames(tagNames);
    const tagsWithEmbeddings = tags.filter(tag => tag.embedding && tag.embedding.length > 0);

    if (tagsWithEmbeddings.length === 0) {
      return tags;
    }

    const allTags = await this.tagModel.findAll();
    const similarTagIds = new Set<string>();

    // Add original tags
    tags.forEach(tag => {
      if (tag._id) similarTagIds.add(tag._id.toString());
    });

    // Find similar tags
    for (const searchTag of tagsWithEmbeddings) {
      const cacheKey = searchTag._id!.toString();
      
      let similarTags = this.similarityCache.get(cacheKey);
      
      if (!similarTags) {
        similarTags = [];
        
        for (const candidateTag of allTags) {
          if (
            candidateTag._id?.toString() === searchTag._id?.toString() ||
            !candidateTag.embedding ||
            candidateTag.embedding.length === 0
          ) {
            continue;
          }

          const similarity = cosineSimilarity(searchTag.embedding!, candidateTag.embedding);
          
          if (similarity >= config.semanticSimilarityThreshold) {
            similarTags.push({
              tagId: candidateTag._id!.toString(),
              similarity
            });
          }
        }

        similarTags.sort((a, b) => b.similarity - a.similarity);
        this.similarityCache.set(cacheKey, similarTags);
      }

      similarTags.forEach(item => similarTagIds.add(item.tagId));
    }

    const expandedTags = allTags.filter(tag => 
      tag._id && similarTagIds.has(tag._id.toString())
    );

    return expandedTags;
  }

  clearCache(): void {
    this.similarityCache.clear();
  }
}
