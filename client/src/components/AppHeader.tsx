import { Bell, ChevronDown, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppHeader() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <FolderOpen className="text-primary text-2xl mr-3" />
            <h1 className="text-xl font-semibold text-gray-900" data-testid="app-title">
              Document Management System
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className="p-2 text-gray-500 hover:text-gray-700"
              data-testid="notifications-button"
            >
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium" data-testid="user-initials">
                  JD
                </span>
              </div>
              <span className="text-sm font-medium text-gray-700" data-testid="user-name">
                John Doe
              </span>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
