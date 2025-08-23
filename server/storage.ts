import { type User, type InsertUser, type Document, type InsertDocument, type UpdateDocument, users, documents } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocuments(filters?: {
    type?: string;
    searchQuery?: string;
    dateFilter?: string;
    uploadedBy?: string;
  }): Promise<Document[]>;
  updateDocument(id: string, updates: UpdateDocument): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  getDocumentStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    recentUploads: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const [doc] = await db
      .insert(documents)
      .values(document)
      .returning();
    return doc;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    return doc || undefined;
  }

  async getDocuments(filters?: {
    type?: string;
    searchQuery?: string;
    dateFilter?: string;
    uploadedBy?: string;
  }): Promise<Document[]> {
    let query = db.select().from(documents).where(eq(documents.isActive, true));
    
    const results = await query;
    let docs = results;

    if (filters?.type && filters.type !== 'all') {
      docs = docs.filter(doc => {
        const extension = doc.filename.split('.').pop()?.toLowerCase();
        return extension === filters.type;
      });
    }

    if (filters?.searchQuery) {
      const searchQuery = filters.searchQuery.toLowerCase();
      docs = docs.filter(doc => 
        doc.filename.toLowerCase().includes(searchQuery) ||
        doc.originalName.toLowerCase().includes(searchQuery) ||
        doc.department?.toLowerCase().includes(searchQuery) ||
        doc.owner?.toLowerCase().includes(searchQuery) ||
        doc.client?.toLowerCase().includes(searchQuery) ||
        doc.subject?.toLowerCase().includes(searchQuery) ||
        doc.tags?.some(tag => tag.toLowerCase().includes(searchQuery))
      );
    }

    if (filters?.uploadedBy) {
      docs = docs.filter(doc => doc.uploadedBy === filters.uploadedBy);
    }

    if (filters?.dateFilter && filters.dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (filters.dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          break;
      }
      
      docs = docs.filter(doc => doc.uploadedAt && doc.uploadedAt >= filterDate);
    }

    return docs.sort((a, b) => {
      if (a.uploadedAt && b.uploadedAt) {
        return b.uploadedAt.getTime() - a.uploadedAt.getTime();
      }
      return 0;
    });
  }

  async updateDocument(id: string, updates: UpdateDocument): Promise<Document | undefined> {
    const [doc] = await db
      .update(documents)
      .set(updates)
      .where(eq(documents.id, id))
      .returning();
    return doc || undefined;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const [doc] = await db
      .update(documents)
      .set({ isActive: false })
      .where(eq(documents.id, id))
      .returning();
    return !!doc;
  }

  async getDocumentStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    recentUploads: number;
  }> {
    const activeDocs = await db.select().from(documents).where(eq(documents.isActive, true));
    const totalFiles = activeDocs.length;
    const totalSize = activeDocs.reduce((sum, doc) => sum + doc.size, 0);
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentUploads = activeDocs.filter(doc => 
      doc.uploadedAt && doc.uploadedAt >= weekAgo
    ).length;

    return { totalFiles, totalSize, recentUploads };
  }
}

export const storage = new DatabaseStorage();
