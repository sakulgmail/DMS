import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Document } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface UseFilesFilters {
  searchQuery?: string;
  fileTypeFilter?: string;
  dateFilter?: string;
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
  sortBy?: 'name' | 'size' | 'uploaded';
  sortOrder?: 'asc' | 'desc';
}

export function useFiles(filters: UseFilesFilters = {}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryKey = [
    "/api/documents",
    filters.searchQuery || "",
    filters.fileTypeFilter || "all",
    filters.dateFilter || "all",
    filters.departments?.join(',') || "",
    filters.owners?.join(',') || "",
    filters.clients?.join(',') || "",
    filters.dataClassifications?.join(',') || "",
    filters.tags?.join(',') || "",
    filters.startDateFrom?.toISOString() || "",
    filters.startDateTo?.toISOString() || "",
    filters.expiredDateFrom?.toISOString() || "",
    filters.expiredDateTo?.toISOString() || "",
    filters.uploadedFrom?.toISOString() || "",
    filters.uploadedTo?.toISOString() || "",
    filters.sortBy || "uploaded",
    filters.sortOrder || "desc"
  ];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams();
      
      // Basic filters
      if (filters.searchQuery) params.set("search", filters.searchQuery);
      if (filters.fileTypeFilter && filters.fileTypeFilter !== "all") {
        params.set("type", filters.fileTypeFilter);
      }
      if (filters.dateFilter && filters.dateFilter !== "all") {
        params.set("dateFilter", filters.dateFilter);
      }
      
      // Advanced filters
      if (filters.departments?.length) params.set("departments", filters.departments.join(','));
      if (filters.owners?.length) params.set("owners", filters.owners.join(','));
      if (filters.clients?.length) params.set("clients", filters.clients.join(','));
      if (filters.dataClassifications?.length) params.set("dataClassifications", filters.dataClassifications.join(','));
      if (filters.tags?.length) params.set("tags", filters.tags.join(','));
      
      // Date range filters
      if (filters.startDateFrom) params.set("startDateFrom", filters.startDateFrom.toISOString());
      if (filters.startDateTo) params.set("startDateTo", filters.startDateTo.toISOString());
      if (filters.expiredDateFrom) params.set("expiredDateFrom", filters.expiredDateFrom.toISOString());
      if (filters.expiredDateTo) params.set("expiredDateTo", filters.expiredDateTo.toISOString());
      if (filters.uploadedFrom) params.set("uploadedFrom", filters.uploadedFrom.toISOString());
      if (filters.uploadedTo) params.set("uploadedTo", filters.uploadedTo.toISOString());
      
      // Sorting
      if (filters.sortBy) params.set("sortBy", filters.sortBy);
      if (filters.sortOrder) params.set("sortOrder", filters.sortOrder);
      
      const response = await fetch(`/api/documents?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch documents");
      }
      return response.json() as Promise<Document[]>;
    },
  });

  const deleteFiles = useMutation({
    mutationFn: async (fileIds: string[]) => {
      const response = await apiRequest("POST", "/api/documents/bulk-delete", {
        ids: fileIds,
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/documents/stats"] });
      toast({
        title: "Files Deleted",
        description: `${data.deletedCount} file(s) deleted successfully`,
      });
    },
    onError: (error) => {
      console.error("Error deleting files:", error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete selected files",
        variant: "destructive",
      });
    },
  });

  const deleteFile = useMutation({
    mutationFn: async (fileId: string) => {
      const response = await apiRequest("DELETE", `/api/documents/${fileId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/documents/stats"] });
      toast({
        title: "File Deleted",
        description: "File deleted successfully",
      });
    },
    onError: (error) => {
      console.error("Error deleting file:", error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete file",
        variant: "destructive",
      });
    },
  });

  return {
    ...query,
    deleteFiles,
    deleteFile,
    isDeletingFiles: deleteFiles.isPending,
  };
}
