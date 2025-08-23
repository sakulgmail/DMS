import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { insertDocumentSchema, updateDocumentSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { promisify } from "util";

const mkdirAsync = promisify(fs.mkdir);
const accessAsync = promisify(fs.access);

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Set up local file storage directory
  const uploadsDir = path.join(process.cwd(), 'uploads');
  
  // Ensure uploads directory exists
  try {
    await accessAsync(uploadsDir);
  } catch {
    await mkdirAsync(uploadsDir, { recursive: true });
  }

  // Configure multer for local file uploads
  const storage_multer = multer.diskStorage({
    destination: async (req, file, cb) => {
      // Default to documents folder, will be moved after upload if needed
      const folderPath = path.join(uploadsDir, 'temp');
      
      try {
        await accessAsync(folderPath);
      } catch {
        await mkdirAsync(folderPath, { recursive: true });
      }
      
      cb(null, folderPath);
    },
    filename: (req, file, cb) => {
      // Use original filename to preserve naming and allow OS duplicate detection
      cb(null, file.originalname);
    }
  });

  const upload = multer({ 
    storage: storage_multer,
    limits: { 
      fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Only PDF, JPG, and PNG files are allowed'));
      }
    }
  });

  // Check if file exists endpoint
  app.post("/api/documents/check-file-exists", async (req, res) => {
    try {
      const { filename, folder } = req.body;
      
      if (!filename || !folder) {
        return res.status(400).json({ error: "Filename and folder are required" });
      }
      
      const filePath = path.join(uploadsDir, folder, filename);
      const exists = fs.existsSync(filePath);
      
      res.json({ exists });
    } catch (error) {
      console.error("Error checking file existence:", error);
      res.status(500).json({ error: "Failed to check file existence" });
    }
  });

  // Local file upload endpoint
  app.post("/api/documents/upload-local", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const folder = req.body.folder || 'documents';
      const filename = req.file.filename; // This is now the original filename
      const originalName = req.file.originalname;
      
      // Move file from temp to correct folder
      const tempFilePath = req.file.path;
      const targetFolderPath = path.join(uploadsDir, folder);
      const targetFilePath = path.join(targetFolderPath, filename);
      
      // Ensure target folder exists
      try {
        await accessAsync(targetFolderPath);
      } catch {
        await mkdirAsync(targetFolderPath, { recursive: true });
      }
      
      // Move file to correct location
      fs.renameSync(tempFilePath, targetFilePath);
      
      // Create local file path for serving
      const localPath = `/local-files/${folder}/${filename}`;

      // Create document record in storage
      const document = await storage.createDocument({
        filename: filename,
        originalName: originalName,
        mimeType: req.file.mimetype,
        size: req.file.size,
        objectPath: localPath,
        uploadedBy: "user-1", // Default user for demo
      });

      res.status(201).json({
        success: true,
        document,
        message: `File uploaded to ${folder} folder`
      });
    } catch (error) {
      console.error("Local upload error:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Update document metadata endpoint
  app.put("/api/documents/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Convert date strings back to Date objects if they exist
      if (updates.startDate) {
        updates.startDate = new Date(updates.startDate);
      }
      if (updates.expiredDate) {
        updates.expiredDate = new Date(updates.expiredDate);
      }

      const document = await storage.updateDocument(id, updates);
      
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      res.json({
        success: true,
        document,
        message: "Document metadata updated successfully"
      });
    } catch (error) {
      console.error("Error updating document:", error);
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  // Serve local files
  app.get("/local-files/:folder/:filename", (req, res) => {
    const { folder, filename } = req.params;
    // Normalize path for cross-platform compatibility
    const filePath = path.resolve(path.join(uploadsDir, folder, filename));
    


    // Handle preflight OPTIONS request
    if (req.method === 'OPTIONS') {
      res.set({
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, Content-Range, Content-Length',
      });
      return res.status(200).end();
    }
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "File not found" });
    }

    // Set appropriate headers
    const stat = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    
    // Enhanced MIME type detection for cross-platform compatibility
    let contentType = 'application/octet-stream';
    switch (ext) {
      case '.pdf':
        contentType = 'application/pdf';
        break;
      case '.jpg':
      case '.jpeg':
        contentType = 'image/jpeg';
        break;
      case '.png':
        contentType = 'image/png';
        break;
      default:
        contentType = 'application/octet-stream';
    }


    // Set headers for proper PDF viewing (Windows compatible)
    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Content-Length': stat.size.toString(),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Range, Content-Length',
      'X-Content-Type-Options': 'nosniff',
      'Last-Modified': stat.mtime.toUTCString(),
    };

    // For PDFs, ensure they display inline in browser
    if (ext === '.pdf') {
      headers['Content-Disposition'] = `inline; filename="${filename}"`;
      headers['X-Frame-Options'] = 'SAMEORIGIN';
      // Additional headers for Windows PDF viewing
      headers['X-Accel-Buffering'] = 'no';
      headers['X-Sendfile-Type'] = 'X-Accel-Redirect';
    }

    res.set(headers);

    // Handle range requests for PDFs
    const range = req.headers.range;
    if (range && ext === '.pdf') {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunksize = (end - start) + 1;
      
      res.status(206);
      res.set({
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': chunksize.toString(),
      });
      
      const stream = fs.createReadStream(filePath, { start, end });
      stream.pipe(res);
    } else {
      // Stream the entire file
      const stream = fs.createReadStream(filePath);
      stream.on('error', (err) => {
        console.error('File stream error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Error streaming file' });
        }
      });
      stream.pipe(res);
    }
  });

  // Get available folders (including nested subfolders)
  app.get("/api/documents/folders", async (req, res) => {
    try {
      const folders: string[] = [];
      
      // Recursive function to scan all directories
      const scanDirectory = (currentPath: string, relativePath: string = '') => {
        try {
          const items = fs.readdirSync(currentPath, { withFileTypes: true });
          
          for (const item of items) {
            if (item.isDirectory()) {
              const folderPath = relativePath ? `${relativePath}/${item.name}` : item.name;
              folders.push(folderPath);
              
              // Recursively scan subdirectories
              const fullPath = path.join(currentPath, item.name);
              scanDirectory(fullPath, folderPath);
            }
          }
        } catch (error) {
          // Skip directories we can't read
          console.warn(`Cannot read directory: ${currentPath}`, error);
        }
      };
      
      scanDirectory(uploadsDir);
      
      // Sort folders alphabetically
      folders.sort();
      
      res.json({ folders });
    } catch (error) {
      console.error("Error getting folders:", error);
      res.json({ folders: [] });
    }
  });

  // Create new folder
  app.post("/api/documents/folders", async (req, res) => {
    try {
      const { folderName } = req.body;
      
      if (!folderName || !folderName.trim()) {
        return res.status(400).json({ error: "Folder name is required" });
      }

      const sanitizedFolderName = folderName.trim().replace(/[<>:"/\\|?*]/g, '');
      if (!sanitizedFolderName) {
        return res.status(400).json({ error: "Invalid folder name" });
      }

      const folderPath = path.join(uploadsDir, sanitizedFolderName);
      
      try {
        await mkdirAsync(folderPath, { recursive: true });
        res.json({ 
          success: true, 
          folderName: sanitizedFolderName,
          message: `Folder '${sanitizedFolderName}' created successfully` 
        });
      } catch (error) {
        if ((error as any).code === 'EEXIST') {
          return res.status(409).json({ error: "Folder already exists" });
        }
        throw error;
      }
    } catch (error) {
      console.error("Error creating folder:", error);
      res.status(500).json({ error: "Failed to create folder" });
    }
  });
  
  // Serve public objects (uploaded files)
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Get upload URL for file upload
  app.post("/api/documents/upload-url", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Create document after upload
  app.post("/api/documents", async (req, res) => {
    try {
      const validation = insertDocumentSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Invalid document data", 
          details: validation.error.issues 
        });
      }

      const document = await storage.createDocument(validation.data);
      
      // Set object ACL policy for the uploaded file
      if (document.objectPath) {
        const objectStorageService = new ObjectStorageService();
        await objectStorageService.trySetObjectEntityAclPolicy(
          document.objectPath,
          {
            owner: document.uploadedBy || "anonymous",
            visibility: "public",
          }
        );
      }

      res.status(201).json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  // Get documents with filtering
  app.get("/api/documents", async (req, res) => {
    try {
      const { 
        search, type, dateFilter, uploadedBy,
        departments, owners, clients, dataClassifications, tags,
        startDateFrom, startDateTo, expiredDateFrom, expiredDateTo,
        uploadedFrom, uploadedTo, sortBy, sortOrder
      } = req.query;
      
      const filters = {
        searchQuery: search as string,
        type: type as string,
        dateFilter: dateFilter as string,
        uploadedBy: uploadedBy as string,
        departments: departments ? (departments as string).split(',') : undefined,
        owners: owners ? (owners as string).split(',') : undefined,
        clients: clients ? (clients as string).split(',') : undefined,
        dataClassifications: dataClassifications ? (dataClassifications as string).split(',') : undefined,
        tags: tags ? (tags as string).split(',') : undefined,
        startDateFrom: startDateFrom ? new Date(startDateFrom as string) : undefined,
        startDateTo: startDateTo ? new Date(startDateTo as string) : undefined,
        expiredDateFrom: expiredDateFrom ? new Date(expiredDateFrom as string) : undefined,
        expiredDateTo: expiredDateTo ? new Date(expiredDateTo as string) : undefined,
        uploadedFrom: uploadedFrom ? new Date(uploadedFrom as string) : undefined,
        uploadedTo: uploadedTo ? new Date(uploadedTo as string) : undefined,
        sortBy: (sortBy as 'name' | 'size' | 'uploaded' | 'modified') || 'uploaded',
        sortOrder: (sortOrder as 'asc' | 'desc') || 'desc'
      };

      const documents = await storage.getDocuments(filters);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  // Get search filter options (must be before the single document route)
  app.get("/api/documents/search-options", async (req, res) => {
    try {
      const options = await storage.getSearchFilterOptions();
      res.json(options);
    } catch (error) {
      console.error("Error fetching search options:", error);
      res.status(500).json({ error: "Failed to fetch search options" });
    }
  });

  // Get single document
  app.get("/api/documents/:id", async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json(document);
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  // Update document
  app.put("/api/documents/:id", async (req, res) => {
    try {
      const validation = updateDocumentSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Invalid update data", 
          details: validation.error.issues 
        });
      }

      const document = await storage.updateDocument(req.params.id, validation.data);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      
      res.json(document);
    } catch (error) {
      console.error("Error updating document:", error);
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const success = await storage.deleteDocument(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  // Get document statistics
  app.get("/api/documents/stats", async (req, res) => {
    try {
      const stats = await storage.getDocumentStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Bulk delete documents
  app.post("/api/documents/bulk-delete", async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids)) {
        return res.status(400).json({ error: "Invalid document IDs" });
      }

      const results = await Promise.all(
        ids.map(id => storage.deleteDocument(id))
      );
      
      const deletedCount = results.filter(Boolean).length;
      res.json({ deletedCount, total: ids.length });
    } catch (error) {
      console.error("Error bulk deleting documents:", error);
      res.status(500).json({ error: "Failed to delete documents" });
    }
  });

  // Settings routes
  app.get("/api/settings", async (req, res) => {
    try {
      const allSettings = await storage.getSettings();
      res.json(allSettings);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.get("/api/settings/:category", async (req, res) => {
    try {
      const setting = await storage.getSettingsByCategory(req.params.category);
      if (!setting) {
        return res.json({ category: req.params.category, values: [] });
      }
      res.json(setting);
    } catch (error) {
      console.error("Error fetching setting:", error);
      res.status(500).json({ error: "Failed to fetch setting" });
    }
  });

  app.put("/api/settings/:category", async (req, res) => {
    try {
      const { values } = req.body;
      if (!Array.isArray(values)) {
        return res.status(400).json({ error: "Values must be an array" });
      }
      
      const setting = await storage.updateSettings(req.params.category, values);
      res.json(setting);
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ error: "Failed to update setting" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
