import { type User, type InsertUser, type Document, type InsertDocument, type UpdateDocument } from "@shared/schema";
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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private documents: Map<string, Document>;

  constructor() {
    this.users = new Map();
    this.documents = new Map();
    
    // Create a default user for demo purposes
    const defaultUser: User = {
      id: "user-1",
      username: "admin",
      password: "password",
      name: "John Doe",
      email: "john.doe@example.com",
      createdAt: new Date(),
    };
    this.users.set(defaultUser.id, defaultUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      email: insertUser.email ?? null,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const id = randomUUID();
    const doc: Document = {
      ...document,
      id,
      uploadedAt: new Date(),
      isActive: true,
      client: document.client ?? null,
      department: document.department ?? null,
      owner: document.owner ?? null,
      subject: document.subject ?? null,
      startDate: document.startDate ?? null,
      expiredDate: document.expiredDate ?? null,
      dataClassification: document.dataClassification ?? null,
      tags: document.tags ?? null,
      uploadedBy: document.uploadedBy ?? null,
    };
    this.documents.set(id, doc);
    return doc;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getDocuments(filters?: {
    type?: string;
    searchQuery?: string;
    dateFilter?: string;
    uploadedBy?: string;
  }): Promise<Document[]> {
    let docs = Array.from(this.documents.values()).filter(doc => doc.isActive);

    if (filters?.type && filters.type !== 'all') {
      docs = docs.filter(doc => {
        const extension = doc.filename.split('.').pop()?.toLowerCase();
        return extension === filters.type;
      });
    }

    if (filters?.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      docs = docs.filter(doc => 
        doc.filename.toLowerCase().includes(query) ||
        doc.originalName.toLowerCase().includes(query)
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
    const doc = this.documents.get(id);
    if (!doc) return undefined;

    const updatedDoc = { ...doc, ...updates };
    this.documents.set(id, updatedDoc);
    return updatedDoc;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const doc = this.documents.get(id);
    if (!doc) return false;

    // Soft delete
    const updatedDoc = { ...doc, isActive: false };
    this.documents.set(id, updatedDoc);
    return true;
  }

  async getDocumentStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    recentUploads: number;
  }> {
    const activeDocs = Array.from(this.documents.values()).filter(doc => doc.isActive);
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

export const storage = new MemStorage();
