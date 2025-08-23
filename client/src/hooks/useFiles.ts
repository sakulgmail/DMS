import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Document } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface UseFilesFilters {
  searchQuery?: string;
  fileTypeFilter?: string;
  dateFilter?: string;
}

export function useFiles(filters: UseFilesFilters = {}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryKey = [
    "/api/documents",
    filters.searchQuery || "",
    filters.fileTypeFilter || "all",
    filters.dateFilter || "all",
  ];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.searchQuery) params.set("search", filters.searchQuery);
      if (filters.fileTypeFilter && filters.fileTypeFilter !== "all") {
        params.set("type", filters.fileTypeFilter);
      }
      if (filters.dateFilter && filters.dateFilter !== "all") {
        params.set("dateFilter", filters.dateFilter);
      }
      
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
