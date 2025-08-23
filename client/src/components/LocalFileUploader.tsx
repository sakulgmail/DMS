import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { X, Upload, Folder, FolderPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface LocalFileUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadComplete: () => void;
}

export default function LocalFileUploader({ isOpen, onClose, onUploadComplete }: LocalFileUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploadFolder, setUploadFolder] = useState("documents");
  const [newFolderName, setNewFolderName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [availableFolders, setAvailableFolders] = useState<string[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Load available folders from backend
  const loadFolders = async () => {
    setIsLoadingFolders(true);
    try {
      const response = await fetch('/api/documents/folders');
      if (response.ok) {
        const data = await response.json();
        setAvailableFolders(data.folders || []);
        // Set default folder if none selected and folders exist
        if (!uploadFolder && data.folders.length > 0) {
          setUploadFolder(data.folders[0]);
        }
      }
    } catch (error) {
      console.error('Error loading folders:', error);
      toast({
        title: "Error",
        description: "Failed to load available folders",
        variant: "destructive",
      });
    } finally {
      setIsLoadingFolders(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadFolders();
    }
  }, [isOpen]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      // Filter for supported file types
      const supportedFiles = Array.from(files).filter(file => {
        const extension = file.name.split('.').pop()?.toLowerCase();
        return ['pdf', 'jpg', 'jpeg', 'png'].includes(extension || '');
      });
      
      if (supportedFiles.length !== files.length) {
        toast({
          title: "Some files filtered out",
          description: "Only PDF, JPG, and PNG files are supported",
          variant: "destructive",
        });
      }
      
      // Create a new FileList-like object with only supported files
      const dt = new DataTransfer();
      supportedFiles.forEach(file => dt.items.add(file));
      setSelectedFiles(dt.files);
    }
  };

  const createNewFolder = async () => {
    if (!newFolderName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a folder name",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch('/api/documents/folders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ folderName: newFolderName.trim() }),
      });

      if (response.ok) {
        const data = await response.json();
        // Reload folders to include the new one
        await loadFolders();
        // Set the new folder as selected
        setUploadFolder(data.folderName);
        setNewFolderName("");
        setShowNewFolderInput(false);
        toast({
          title: "Folder created",
          description: data.message,
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create folder');
      }
    } catch (error) {
      console.error('Error creating folder:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create folder",
        variant: "destructive",
      });
    }
  };

  const handleUpload = async () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to upload",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const totalFiles = selectedFiles.length;
      let completedFiles = 0;

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        
        // Check if file already exists
        const checkResponse = await fetch('/api/documents/check-file-exists', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filename: file.name,
            folder: uploadFolder,
          }),
        });

        if (!checkResponse.ok) {
          throw new Error(`Failed to check if ${file.name} exists`);
        }

        const { exists } = await checkResponse.json();

        // If file exists, ask for confirmation
        if (exists) {
          const confirmed = window.confirm(
            `File "${file.name}" already exists in the ${uploadFolder} folder.\n\nDo you want to overwrite it?`
          );
          
          if (!confirmed) {
            // Skip this file and continue with next
            completedFiles++;
            setUploadProgress((completedFiles / totalFiles) * 100);
            continue;
          }
        }
        
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', uploadFolder);
        formData.append('originalName', file.name);

        // Upload file to local server
        const response = await fetch('/api/documents/upload-local', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        completedFiles++;
        setUploadProgress((completedFiles / totalFiles) * 100);
      }

      toast({
        title: "Upload Complete",
        description: `${completedFiles} file(s) uploaded successfully to ${uploadFolder}`,
      });
      
      onUploadComplete();
      resetForm();
      
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Some files failed to upload",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const resetForm = () => {
    setSelectedFiles(null);
    setUploadFolder("documents");
    setNewFolderName("");
    setShowNewFolderInput(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      resetForm();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Upload Documents to Local Server</DialogTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleClose}
              disabled={isUploading}
              data-testid="button-close-upload"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Folder Selection */}
          <div className="space-y-3">
            <Label>Upload Destination Folder</Label>
            <div className="space-y-2">
              <Select value={uploadFolder} onValueChange={setUploadFolder} disabled={isUploading || isLoadingFolders}>
                <SelectTrigger data-testid="select-upload-folder">
                  <SelectValue placeholder={isLoadingFolders ? "Loading folders..." : "Select folder"} />
                </SelectTrigger>
                <SelectContent>
                  {availableFolders.map(folder => (
                    <SelectItem key={folder} value={folder}>
                      <div className="flex items-center">
                        <Folder className="h-4 w-4 mr-2" />
                        {folder}
                      </div>
                    </SelectItem>
                  ))}
                  {!isLoadingFolders && availableFolders.length === 0 && (
                    <SelectItem value="no-folders" disabled>
                      No folders found - Create one below
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              
              {!showNewFolderInput ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNewFolderInput(true)}
                  disabled={isUploading}
                  data-testid="button-create-folder"
                >
                  <FolderPlus className="h-4 w-4 mr-2" />
                  Create New Folder
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter folder name"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    data-testid="input-new-folder"
                  />
                  <Button onClick={createNewFolder} size="sm" data-testid="button-confirm-folder">
                    Create
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowNewFolderInput(false)}
                    data-testid="button-cancel-folder"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* File Selection */}
          <div className="space-y-3">
            <Label>Select Files</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
                className="hidden"
                disabled={isUploading}
              />
              <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <div className="space-y-2">
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  data-testid="button-select-files"
                >
                  Choose Files
                </Button>
                <p className="text-sm text-gray-600">
                  {selectedFiles && selectedFiles.length > 0 
                    ? `${selectedFiles.length} file(s) selected`
                    : "PDF, JPG, PNG files only"
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Selected Files List */}
          {selectedFiles && selectedFiles.length > 0 && (
            <div className="space-y-2">
              <Label>Selected Files:</Label>
              <div className="max-h-32 overflow-y-auto border rounded p-2 bg-gray-50">
                {Array.from(selectedFiles).map((file, index) => (
                  <div key={index} className="text-sm py-1" data-testid={`selected-file-${index}`}>
                    {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <Label>Upload Progress</Label>
              <Progress value={uploadProgress} />
              <p className="text-sm text-gray-600 text-center">
                {uploadProgress.toFixed(0)}% complete
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            <Button 
              variant="outline" 
              onClick={handleClose}
              disabled={isUploading}
              data-testid="button-cancel-upload"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpload}
              disabled={!selectedFiles || selectedFiles.length === 0 || isUploading}
              data-testid="button-start-upload"
            >
              {isUploading ? "Uploading..." : "Upload Files"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}