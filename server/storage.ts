import { type User, type InsertUser, type Document, type InsertDocument, type UpdateDocument, type Settings, type InsertSettings, type UpdateSettings, users, documents, settings } from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, gte, lte, inArray, sql, desc, asc, isNull } from "drizzle-orm";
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
    departments?: string[];
    owners?: string[];
    clients?: string[];
    dataClassifications?: string[];
    tags?: string[];
    startDateFrom?: Date;
    startDateTo?: Date;
    expiredDateFrom?: Date;
    expiredDateTo?: Date;
    uploadedFrom?: Date;
    uploadedTo?: Date;
    sortBy?: 'name' | 'size' | 'uploaded' | 'modified';
    sortOrder?: 'asc' | 'desc';
  }): Promise<Document[]>;
  updateDocument(id: string, updates: UpdateDocument): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  getDocumentStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    recentUploads: number;
  }>;
  
  getSearchFilterOptions(): Promise<{
    departments: string[];
    owners: string[];
    clients: string[];
    dataClassifications: string[];
    tags: string[];
  }>;
  
  getSettings(): Promise<Settings[]>;
  getSettingsByCategory(category: string): Promise<Settings | undefined>;
  updateSettings(category: string, values: string[]): Promise<Settings>;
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
    departments?: string[];
    owners?: string[];
    clients?: string[];
    dataClassifications?: string[];
    tags?: string[];
    startDateFrom?: Date;
    startDateTo?: Date;
    expiredDateFrom?: Date;
    expiredDateTo?: Date;
    uploadedFrom?: Date;
    uploadedTo?: Date;
    sortBy?: 'name' | 'size' | 'uploaded' | 'modified';
    sortOrder?: 'asc' | 'desc';
  }): Promise<Document[]> {
    // Build WHERE conditions
    const whereConditions = [eq(documents.isActive, true)];

    // Full-text search across multiple fields
    if (filters?.searchQuery && filters.searchQuery.trim()) {
      const searchTerm = `%${filters.searchQuery.toLowerCase()}%`;
      whereConditions.push(
        or(
          like(sql`LOWER(${documents.filename})`, searchTerm),
          like(sql`LOWER(${documents.originalName})`, searchTerm),
          like(sql`LOWER(COALESCE(${documents.department}, ''))`, searchTerm),
          like(sql`LOWER(COALESCE(${documents.owner}, ''))`, searchTerm),
          like(sql`LOWER(COALESCE(${documents.client}, ''))`, searchTerm),
          like(sql`LOWER(COALESCE(${documents.subject}, ''))`, searchTerm),
          like(sql`LOWER(COALESCE(${documents.dataClassification}, ''))`, searchTerm),
          sql`EXISTS (
            SELECT 1 FROM unnest(COALESCE(${documents.tags}, ARRAY[]::text[])) AS tag 
            WHERE LOWER(tag) LIKE ${searchTerm}
          )`
        )!
      );
    }

    // File type filter
    if (filters?.type && filters.type !== 'all') {
      const extension = `.${filters.type}`;
      whereConditions.push(like(sql`LOWER(${documents.filename})`, `%${extension}`));
    }

    // Array-based filters
    if (filters?.departments && filters.departments.length > 0) {
      whereConditions.push(inArray(documents.department, filters.departments));
    }

    if (filters?.owners && filters.owners.length > 0) {
      whereConditions.push(inArray(documents.owner, filters.owners));
    }

    if (filters?.clients && filters.clients.length > 0) {
      whereConditions.push(inArray(documents.client, filters.clients));
    }

    if (filters?.dataClassifications && filters.dataClassifications.length > 0) {
      whereConditions.push(inArray(documents.dataClassification, filters.dataClassifications));
    }

    // Tag-based filtering
    if (filters?.tags && filters.tags.length > 0) {
      whereConditions.push(
        sql`${documents.tags} && ${sql.raw(`'{${filters.tags.join(',')}}'::text[]`)}`
      );
    }

    // Date range filters
    if (filters?.startDateFrom) {
      whereConditions.push(gte(documents.startDate, filters.startDateFrom));
    }
    if (filters?.startDateTo) {
      whereConditions.push(lte(documents.startDate, filters.startDateTo));
    }

    if (filters?.expiredDateFrom) {
      whereConditions.push(gte(documents.expiredDate, filters.expiredDateFrom));
    }
    if (filters?.expiredDateTo) {
      whereConditions.push(lte(documents.expiredDate, filters.expiredDateTo));
    }

    if (filters?.uploadedFrom) {
      whereConditions.push(gte(documents.uploadedAt, filters.uploadedFrom));
    }
    if (filters?.uploadedTo) {
      whereConditions.push(lte(documents.uploadedAt, filters.uploadedTo));
    }

    // Legacy date filter support
    if (filters?.dateFilter && filters.dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (filters.dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          whereConditions.push(gte(documents.uploadedAt, filterDate));
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          whereConditions.push(gte(documents.uploadedAt, filterDate));
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          whereConditions.push(gte(documents.uploadedAt, filterDate));
          break;
      }
    }

    if (filters?.uploadedBy) {
      whereConditions.push(eq(documents.uploadedBy, filters.uploadedBy));
    }

    // Build and execute the query
    const baseQuery = db.select().from(documents);
    
    let queryToExecute;
    if (whereConditions.length > 0) {
      queryToExecute = baseQuery.where(and(...whereConditions));
    } else {
      queryToExecute = baseQuery;
    }

    // Execute query and sort in memory for now
    const results = await queryToExecute;
    
    // Apply sorting
    const sortBy = filters?.sortBy || 'uploaded';
    const sortOrder = filters?.sortOrder || 'desc';
    
    results.sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (sortBy) {
        case 'name':
          aVal = a.originalName || '';
          bVal = b.originalName || '';
          break;
        case 'size':
          aVal = a.size;
          bVal = b.size;
          break;
        case 'uploaded':
        default:
          aVal = a.uploadedAt?.getTime() || 0;
          bVal = b.uploadedAt?.getTime() || 0;
          break;
      }
      
      if (sortOrder === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    });

    return results;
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

  async getSearchFilterOptions(): Promise<{
    departments: string[];
    owners: string[];
    clients: string[];
    dataClassifications: string[];
    tags: string[];
  }> {
    const activeDocs = await db.select().from(documents).where(eq(documents.isActive, true));

    const departmentSet = new Set(activeDocs
      .map(doc => doc.department)
      .filter((dept): dept is string => dept !== null && dept !== undefined && dept.trim() !== '')
    );
    const departments = Array.from(departmentSet).sort();

    const ownerSet = new Set(activeDocs
      .map(doc => doc.owner)
      .filter((owner): owner is string => owner !== null && owner !== undefined && owner.trim() !== '')
    );
    const owners = Array.from(ownerSet).sort();

    const clientSet = new Set(activeDocs
      .map(doc => doc.client)
      .filter((client): client is string => client !== null && client !== undefined && client.trim() !== '')
    );
    const clients = Array.from(clientSet).sort();

    // Get data classifications from both documents and settings
    const docClassificationSet = new Set(activeDocs
      .map(doc => doc.dataClassification)
      .filter((classification): classification is string => classification !== null && classification !== undefined && classification.trim() !== '')
    );
    
    // Also get predefined classifications from settings
    const settingsClassifications = await this.getSettingsByCategory('dataClassifications');
    const predefinedClassifications = settingsClassifications?.values || [];
    
    // Combine both sources
    const allClassifications = new Set([...Array.from(docClassificationSet), ...predefinedClassifications]);
    const dataClassifications = Array.from(allClassifications).sort();

    const allTags = activeDocs
      .flatMap(doc => doc.tags || [])
      .filter((tag): tag is string => tag !== null && tag !== undefined && tag.trim() !== '');
    const tagSet = new Set(allTags);
    const tags = Array.from(tagSet).sort();

    return { departments, owners, clients, dataClassifications, tags };
  }

  async getSettings(): Promise<Settings[]> {
    return await db.select().from(settings);
  }

  async getSettingsByCategory(category: string): Promise<Settings | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.category, category));
    return setting || undefined;
  }

  async updateSettings(category: string, values: string[]): Promise<Settings> {
    // First try to update existing setting
    const existing = await this.getSettingsByCategory(category);
    
    if (existing) {
      const [updated] = await db
        .update(settings)
        .set({ 
          values, 
          updatedAt: new Date() 
        })
        .where(eq(settings.category, category))
        .returning();
      return updated;
    } else {
      // Create new setting if it doesn't exist
      const [created] = await db
        .insert(settings)
        .values({ 
          category, 
          values 
        })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
