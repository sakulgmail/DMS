import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  Home, 
  Search, 
  Grid3x3, 
  List, 
  Plus, 
  CloudUpload,
  Eye,
  Download,
  Tags,
  Trash2,
  FileText,
  Image,
  Edit,
  Building,
  User,
  Settings
} from "lucide-react";
import FileUploadModal from "./FileUploadModal";
import { SearchFilters, type SearchFiltersData } from "./SearchFilters";
import { SearchHighlight } from "./SearchHighlight";
import DocumentTagEditor from "./DocumentTagEditor";
import SettingsModal from "./SettingsModal";
import { useFiles } from "@/hooks/useFiles";
import { formatBytes, formatDate, getFileIcon } from "@/lib/fileUtils";

interface FileExplorerProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  fileTypeFilter: string;
  onFileTypeChange: (type: string) => void;
  dateFilter: string;
  onDateFilterChange: (filter: string) => void;
}

export default function FileExplorer({
  searchQuery,
  onSearchChange,
  fileTypeFilter,
  onFileTypeChange,
  dateFilter,
  onDateFilterChange,
}: FileExplorerProps) {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [editingDocument, setEditingDocument] = useState<any>(null);
  const [showTagEditor, setShowTagEditor] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<SearchFiltersData>({});
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const { 
    data: files, 
    isLoading, 
    refetch,
    deleteFiles,
    isDeletingFiles
  } = useFiles({
    searchQuery,
    fileTypeFilter,
    dateFilter,
    ...advancedFilters,
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFiles(new Set(files?.map(f => f.id) || []));
    } else {
      setSelectedFiles(new Set());
    }
  };

  const handleSelectFile = (fileId: string, checked: boolean) => {
    const newSelected = new Set(selectedFiles);
    if (checked) {
      newSelected.add(fileId);
    } else {
      newSelected.delete(fileId);
    }
    setSelectedFiles(newSelected);
  };

  const handleBulkDelete = async () => {
    if (selectedFiles.size === 0) return;
    
    try {
      await deleteFiles.mutateAsync(Array.from(selectedFiles));
      setSelectedFiles(new Set());
    } catch (error) {
      console.error("Error deleting files:", error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    setShowUploadModal(true);
  };

  const handleViewFile = (file: any) => {
    // Create absolute URL for proper PDF viewing
    const baseUrl = window.location.origin;
    const absoluteUrl = `${baseUrl}${file.objectPath}`;
    window.open(absoluteUrl, '_blank');
  };

  const handleDownloadFile = (file: any) => {
    // Create download link
    const link = document.createElement('a');
    link.href = file.objectPath;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleEditTags = (file: any) => {
    setEditingDocument(file);
    setShowTagEditor(true);
  };

  const handleCloseTagEditor = () => {
    setShowTagEditor(false);
    setEditingDocument(null);
  };

  return (
    <Card className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Toolbar Section */}
      <div className="border-b border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center text-sm text-gray-600" data-testid="breadcrumb">
            <Home className="h-4 w-4 mr-2" />
            <span className="after:content-['/'] after:mx-2 after:text-gray-400">Documents</span>
            <span className="after:content-['/'] after:mx-2 after:text-gray-400">Uploads</span>
            <span className="text-gray-900 font-medium">Current Folder</span>
          </nav>
          
          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center bg-gray-50 rounded-md p-1">
              <Button
                variant="ghost"
                size="sm"
                className={`p-2 ${viewMode === "grid" ? "bg-white shadow-sm text-primary" : "text-gray-600"}`}
                onClick={() => setViewMode("grid")}
                data-testid="button-grid-view"
              >
                <Grid3x3 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`p-2 ${viewMode === "list" ? "bg-white shadow-sm text-primary" : "text-gray-600"}`}
                onClick={() => setViewMode("list")}
                data-testid="button-list-view"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            
            <Button 
              className="bg-primary hover:bg-blue-700"
              onClick={() => setShowUploadModal(true)}
              data-testid="button-upload"
            >
              <Plus className="h-4 w-4 mr-2" />
              Upload Files
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => setShowSettingsModal(true)}
              data-testid="button-settings"
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>
      </div>

      {/* Filter and Search Section */}
      <div className="border-b border-gray-200 p-4 bg-gray-50">
        <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search files by name, department, owner, client, subject..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              data-testid="input-search"
            />
          </div>
          
          {/* File Type Filter */}
          <div className="sm:w-48">
            <Select value={fileTypeFilter} onValueChange={onFileTypeChange}>
              <SelectTrigger data-testid="select-file-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Files</SelectItem>
                <SelectItem value="pdf">PDF Documents</SelectItem>
                <SelectItem value="jpg">JPG Images</SelectItem>
                <SelectItem value="png">PNG Images</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Date Filter */}
          <div className="sm:w-48">
            <Select value={dateFilter} onValueChange={onDateFilterChange}>
              <SelectTrigger data-testid="select-date-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="p-4 bg-white border-b border-gray-200">
        <SearchFilters 
          onFiltersChange={setAdvancedFilters}
          initialFilters={advancedFilters}
        />
      </div>

      {/* File Upload Area */}
      <div className="p-4 bg-blue-50 border-b border-gray-200">
        <div 
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 cursor-pointer ${
            dragOver ? "border-primary bg-blue-100" : "border-blue-300 hover:bg-gray-50"
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => setShowUploadModal(true)}
          data-testid="drop-zone"
        >
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <CloudUpload className="text-primary h-8 w-8" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">Drop files here to upload</h3>
              <p className="text-sm text-gray-600 mt-1">or click to browse files</p>
              <p className="text-xs text-gray-500 mt-2">Supports PDF, JPG, PNG files up to 10MB each</p>
            </div>
          </div>
        </div>
      </div>

      {/* File List */}
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="text-gray-500">Loading files...</div>
          </div>
        ) : !files || files.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-gray-500">No files found</div>
            <p className="text-sm text-gray-400 mt-1">Upload some files to get started</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-700 w-12">
                  <Checkbox
                    checked={selectedFiles.size === files.length && files.length > 0}
                    onCheckedChange={handleSelectAll}
                    data-testid="checkbox-select-all"
                  />
                </th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Name</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Type</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Size</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Modified</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Metadata</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-gray-50" data-testid={`row-file-${file.id}`}>
                  <td className="py-3 px-4">
                    <Checkbox
                      checked={selectedFiles.has(file.id)}
                      onCheckedChange={(checked) => handleSelectFile(file.id, checked as boolean)}
                      data-testid={`checkbox-file-${file.id}`}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center">
                      {getFileIcon(file.mimeType)}
                      <div className="ml-3">
                        <div className="font-medium text-gray-900" data-testid={`text-filename-${file.id}`}>
                          <SearchHighlight text={file.originalName} highlight={searchQuery} />
                        </div>
                        <div className="text-sm text-gray-500">
                          {file.filename.includes('.') && formatDate(file.uploadedAt)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    <Badge variant="secondary">
                      {file.mimeType.split('/')[1]?.toUpperCase() || 'FILE'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600" data-testid={`text-size-${file.id}`}>
                    {formatBytes(file.size)}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600" data-testid={`text-modified-${file.id}`}>
                    {formatDate(file.uploadedAt)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col space-y-1">
                      {file.department && (
                        <div className="text-xs text-gray-600">
                          <Building className="inline h-3 w-3 mr-1" />
                          <SearchHighlight text={file.department} highlight={searchQuery} />
                        </div>
                      )}
                      {file.owner && (
                        <div className="text-xs text-gray-600">
                          <User className="inline h-3 w-3 mr-1" />
                          <SearchHighlight text={file.owner} highlight={searchQuery} />
                        </div>
                      )}
                      {file.client && (
                        <div className="text-xs text-gray-600">
                          <User className="inline h-3 w-3 mr-1" />
                          <SearchHighlight text={file.client} highlight={searchQuery} />
                        </div>
                      )}
                      {file.tags && file.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {file.tags.slice(0, 3).map((tag: string, index: number) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              <SearchHighlight text={tag} highlight={searchQuery} />
                            </Badge>
                          ))}
                          {file.tags.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{file.tags.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                      {file.dataClassification && (
                        <Badge 
                          variant={file.dataClassification === 'Confidential' ? 'destructive' : 
                                  file.dataClassification === 'Internal' ? 'default' : 'secondary'} 
                          className="text-xs w-fit"
                        >
                          <SearchHighlight text={file.dataClassification} highlight={searchQuery} />
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-8 w-8 text-gray-400 hover:text-blue-600"
                        onClick={() => handleViewFile(file)}
                        data-testid={`button-view-${file.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-8 w-8 text-gray-400 hover:text-green-600"
                        onClick={() => handleDownloadFile(file)}
                        data-testid={`button-download-${file.id}`}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-8 w-8 text-gray-400 hover:text-yellow-600"
                        onClick={() => handleEditTags(file)}
                        data-testid={`button-edit-tags-${file.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-8 w-8 text-gray-400 hover:text-red-600"
                        data-testid={`button-delete-${file.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Bottom Action Bar */}
      {selectedFiles.size > 0 && (
        <div className="border-t border-gray-200 px-4 py-3 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600" data-testid="text-selected-count">
                {selectedFiles.size} files selected
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                data-testid="button-bulk-download"
              >
                <Download className="h-4 w-4 mr-1" />
                Download Selected
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="text-red-600 hover:text-red-800"
                onClick={handleBulkDelete}
                disabled={isDeletingFiles}
                data-testid="button-bulk-delete"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                {isDeletingFiles ? "Deleting..." : "Delete Selected"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <FileUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onUploadComplete={() => {
          refetch();
          setShowUploadModal(false);
        }}
      />

      <DocumentTagEditor
        document={editingDocument}
        isOpen={showTagEditor}
        onClose={handleCloseTagEditor}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />
    </Card>
  );
}
