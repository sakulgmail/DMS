import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Setting {
  id: string;
  category: string;
  values: string[];
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [departmentInput, setDepartmentInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [ownerInput, setOwnerInput] = useState("");
  const [clientInput, setClientInput] = useState("");
  const [dataClassificationInput, setDataClassificationInput] = useState("");
  
  // Fetch settings
  const { data: departments, isLoading: loadingDepartments } = useQuery({
    queryKey: ['/api/settings/departments'],
    queryFn: async () => {
      const response = await fetch('/api/settings/departments');
      if (!response.ok) throw new Error('Failed to fetch departments');
      return response.json();
    }
  });

  const { data: tags, isLoading: loadingTags } = useQuery({
    queryKey: ['/api/settings/tags'],
    queryFn: async () => {
      const response = await fetch('/api/settings/tags');
      if (!response.ok) throw new Error('Failed to fetch tags');
      return response.json();
    }
  });

  const { data: owners, isLoading: loadingOwners } = useQuery({
    queryKey: ['/api/settings/owners'],
    queryFn: async () => {
      const response = await fetch('/api/settings/owners');
      if (!response.ok) throw new Error('Failed to fetch owners');
      return response.json();
    }
  });

  const { data: clients, isLoading: loadingClients } = useQuery({
    queryKey: ['/api/settings/clients'],
    queryFn: async () => {
      const response = await fetch('/api/settings/clients');
      if (!response.ok) throw new Error('Failed to fetch clients');
      return response.json();
    }
  });

  const { data: dataClassifications, isLoading: loadingDataClassifications } = useQuery({
    queryKey: ['/api/settings/dataClassifications'],
    queryFn: async () => {
      const response = await fetch('/api/settings/dataClassifications');
      if (!response.ok) throw new Error('Failed to fetch data classifications');
      return response.json();
    }
  });

  // Update settings mutation
  const updateSetting = useMutation({
    mutationFn: async ({ category, values }: { category: string; values: string[] }) => {
      const response = await fetch(`/api/settings/${category}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values }),
      });
      if (!response.ok) throw new Error('Failed to update setting');
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/settings/${variables.category}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/documents/search-options'] });
      toast({ 
        title: "Settings updated", 
        description: `${variables.category} options have been saved.` 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to update settings.", 
        variant: "destructive" 
      });
    },
  });

  const handleAddItem = (category: string, value: string, setter: (value: string) => void) => {
    if (!value.trim()) return;
    
    let currentValues: string[] = [];
    switch (category) {
      case 'departments':
        currentValues = departments?.values || [];
        break;
      case 'tags':
        currentValues = tags?.values || [];
        break;
      case 'owners':
        currentValues = owners?.values || [];
        break;
      case 'clients':
        currentValues = clients?.values || [];
        break;
      case 'dataClassifications':
        currentValues = dataClassifications?.values || [];
        break;
    }

    if (!currentValues.includes(value.trim())) {
      updateSetting.mutate({ 
        category, 
        values: [...currentValues, value.trim()] 
      });
      setter("");
    }
  };

  const handleRemoveItem = (category: string, valueToRemove: string) => {
    let currentValues: string[] = [];
    switch (category) {
      case 'departments':
        currentValues = departments?.values || [];
        break;
      case 'tags':
        currentValues = tags?.values || [];
        break;
      case 'owners':
        currentValues = owners?.values || [];
        break;
      case 'clients':
        currentValues = clients?.values || [];
        break;
      case 'dataClassifications':
        currentValues = dataClassifications?.values || [];
        break;
    }

    updateSetting.mutate({ 
      category, 
      values: currentValues.filter(v => v !== valueToRemove) 
    });
  };

  const renderSettingsTab = (
    category: string, 
    data: Setting | undefined, 
    isLoading: boolean,
    inputValue: string,
    setInputValue: (value: string) => void,
    label: string
  ) => (
    <div className="space-y-4">
      <div>
        <Label htmlFor={`${category}-input`}>Add New {label}</Label>
        <div className="flex gap-2 mt-2">
          <Input
            id={`${category}-input`}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={`Enter ${label.toLowerCase()}`}
            onKeyPress={(e) => e.key === 'Enter' && handleAddItem(category, inputValue, setInputValue)}
            data-testid={`input-${category}`}
          />
          <Button 
            onClick={() => handleAddItem(category, inputValue, setInputValue)}
            size="sm" 
            disabled={!inputValue.trim()}
            data-testid={`button-add-${category}`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <div>
        <Label>Current {label}s</Label>
        <div className="flex flex-wrap gap-2 mt-2 min-h-[60px] p-3 border rounded-md bg-gray-50">
          {isLoading ? (
            <div className="text-sm text-gray-500">Loading...</div>
          ) : (
            (data?.values || []).map((value, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {value}
                <button 
                  onClick={() => handleRemoveItem(category, value)}
                  className="ml-1 hover:text-red-500"
                  data-testid={`remove-${category}-${value}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))
          )}
          {!isLoading && (!data?.values || data.values.length === 0) && (
            <div className="text-sm text-gray-500">No {label.toLowerCase()}s defined yet</div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-settings">
        <DialogHeader>
          <DialogTitle>Metadata Settings</DialogTitle>
          <p className="text-sm text-gray-600">
            Define predefined values for document metadata fields
          </p>
        </DialogHeader>

        <Tabs defaultValue="departments" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
            <TabsTrigger value="owners">Owners</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
            <TabsTrigger value="dataClassifications">Classifications</TabsTrigger>
          </TabsList>
          
          <TabsContent value="departments" className="mt-6">
            {renderSettingsTab("departments", departments, loadingDepartments, departmentInput, setDepartmentInput, "Department")}
          </TabsContent>
          
          <TabsContent value="tags" className="mt-6">
            {renderSettingsTab("tags", tags, loadingTags, tagInput, setTagInput, "Tag")}
          </TabsContent>
          
          <TabsContent value="owners" className="mt-6">
            {renderSettingsTab("owners", owners, loadingOwners, ownerInput, setOwnerInput, "Owner")}
          </TabsContent>
          
          <TabsContent value="clients" className="mt-6">
            {renderSettingsTab("clients", clients, loadingClients, clientInput, setClientInput, "Client")}
          </TabsContent>
          
          <TabsContent value="dataClassifications" className="mt-6">
            {renderSettingsTab("dataClassifications", dataClassifications, loadingDataClassifications, dataClassificationInput, setDataClassificationInput, "Data Classification")}
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button onClick={onClose} data-testid="button-close-settings">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}