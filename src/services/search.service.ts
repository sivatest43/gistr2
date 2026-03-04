import { ObjectId } from 'mongodb';
import { SourceModel } from '../models/Source';
import { SnippetModel } from '../models/Snippet';
import { AIResponseModel } from '../models/AIResponse';
import { EntityType } from '../models/types';
import { SimilarityService } from './similarity.service';
import { normalizeTags } from '../utils/normalize';

export class SearchService {
  private sourceModel: SourceModel;
  private snippetModel: SnippetModel;
  private aiResponseModel: AIResponseModel;
  private similarityService: SimilarityService;

  constructor() {
    this.sourceModel = new SourceModel();
    this.snippetModel = new SnippetModel();
    this.aiResponseModel = new AIResponseModel();
    this.similarityService = new SimilarityService();
  }

  async searchEntities(params: {
    entityType?: EntityType;
    tags: string[];
    mode: 'and' | 'or';
    page: number;
    limit: number;
  }) {
    const { entityType, tags, mode, page, limit } = params;
    
    const normalizedTags = normalizeTags(tags);
    
    if (normalizedTags.length === 0) {
      throw new Error('No valid tags provided');
    }

    // Find similar tags (semantic search)
    const expandedTags = await this.similarityService.findSimilarTags(normalizedTags);
    const tagIds = expandedTags.map(tag => tag._id!);

    const skip = (page - 1) * limit;
    const entityTypes: EntityType[] = entityType ? [entityType] : ['source', 'snippet', 'aiResponse'];

    const results = [];

    for (const type of entityTypes) {
      const model = this.getModel(type);
      const entities = await model.searchByTags(tagIds, mode, skip, limit);
      
      results.push(...entities.map(entity => ({
        ...entity,
        entityType: type
      })));
    }

    // Sort by createdAt descending
    results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // Apply pagination to combined results
    const paginatedResults = results.slice(0, limit);

    return {
      results: paginatedResults,
      page,
      limit,
      total: results.length,
      searchTags: normalizedTags,
      expandedTags: expandedTags.map(tag => tag.name),
      semanticExpansion: expandedTags.length > normalizedTags.length
    };
  }

  private getModel(entityType: EntityType) {
    switch (entityType) {
      case 'source':
        return this.sourceModel;
      case 'snippet':
        return this.snippetModel;
      case 'aiResponse':
        return this.aiResponseModel;
      default:
        throw new Error(`Invalid entity type: ${entityType}`);
    }
  }
}
