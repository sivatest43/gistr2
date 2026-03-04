import { ObjectId } from 'mongodb';

export interface Tag {
  _id?: ObjectId;
  name: string;
  embedding?: number[];
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Source {
  _id?: ObjectId;
  title: string;
  url: string;
  description?: string;
  tagIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Snippet {
  _id?: ObjectId;
  content: string;
  sourceId?: ObjectId;
  tagIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AIResponse {
  _id?: ObjectId;
  question: string;
  answer: string;
  tagIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export type EntityType = 'source' | 'snippet' | 'aiResponse';

export interface Entity {
  _id?: ObjectId;
  tagIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}
