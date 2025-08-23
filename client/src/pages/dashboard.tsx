import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import FileExplorer from "@/components/FileExplorer";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { formatBytes } from "@/lib/fileUtils";

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/documents/stats"],
  });

  const storagePercentage = stats ? Math.round((stats.totalSize / (10 * 1024 * 1024 * 1024)) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <FileExplorer 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          fileTypeFilter={fileTypeFilter}
          onFileTypeChange={setFileTypeFilter}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
        />

        {/* Storage Statistics Card */}
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Storage Overview</h3>
              <i className="fas fa-chart-bar text-gray-400"></i>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="total-files">
                  {statsLoading ? "..." : stats?.totalFiles || 0}
                </div>
                <div className="text-sm text-gray-600">Total Files</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600" data-testid="total-size">
                  {statsLoading ? "..." : formatBytes(stats?.totalSize || 0)}
                </div>
                <div className="text-sm text-gray-600">Used Storage</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-500" data-testid="recent-uploads">
                  {statsLoading ? "..." : stats?.recentUploads || 0}
                </div>
                <div className="text-sm text-gray-600">This Week</div>
              </div>
            </div>
            
            <div className="mt-6">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>Storage Usage</span>
                <span data-testid="storage-percentage">
                  {storagePercentage}% of 10 GB
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${Math.min(storagePercentage, 100)}%` }}
                  data-testid="storage-bar"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
