import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface Document {
  id: string;
  filename: string;
  originalName: string;
  department?: string | null;
  owner?: string | null;
  client?: string | null;
  subject?: string | null;
  startDate?: Date | null;
  expiredDate?: Date | null;
  expiredDuration?: number | null;
  dataClassification?: string | null;
  tags?: string[] | null;
}

interface DocumentTagEditorProps {
  document: Document | null;
  isOpen: boolean;
  onClose: () => void;
}

// Data classifications are now managed through settings

export default function DocumentTagEditor({ document, isOpen, onClose }: DocumentTagEditorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [metadata, setMetadata] = useState({
    department: document?.department || "",
    owner: document?.owner || "",
    client: document?.client || "",
    subject: document?.subject || "",
    startDate: document?.startDate ? new Date(document.startDate) : undefined,
    expiredDate: document?.expiredDate ? new Date(document.expiredDate) : undefined,
    expiredDuration: document?.expiredDuration || "",
    dataClassification: document?.dataClassification || "",
    tags: document?.tags || [],
  });

  const [newTag, setNewTag] = useState("");

  // Fetch predefined settings
  const { data: departmentSettings } = useQuery({
    queryKey: ['/api/settings/departments'],
    queryFn: async () => {
      const response = await fetch('/api/settings/departments');
      if (!response.ok) throw new Error('Failed to fetch departments');
      return response.json();
    }
  });

  const { data: tagSettings } = useQuery({
    queryKey: ['/api/settings/tags'],
    queryFn: async () => {
      const response = await fetch('/api/settings/tags');
      if (!response.ok) throw new Error('Failed to fetch tags');
      return response.json();
    }
  });

  const { data: dataClassificationSettings } = useQuery({
    queryKey: ['/api/settings/dataClassifications'],
    queryFn: async () => {
      const response = await fetch('/api/settings/dataClassifications');
      if (!response.ok) throw new Error('Failed to fetch data classifications');
      return response.json();
    }
  });

  const updateDocument = useMutation({
    mutationFn: async (updates: any) => {
      const response = await fetch(`/api/documents/${document?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error('Failed to update document');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      toast({ title: "Document updated", description: "Metadata has been saved successfully." });
      onClose();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update document metadata.", variant: "destructive" });
    },
  });

  const handleSave = () => {
    const updates = {
      ...metadata,
      expiredDuration: metadata.expiredDuration ? parseInt(metadata.expiredDuration as string) : null,
      startDate: metadata.startDate?.toISOString() || null,
      expiredDate: metadata.expiredDate?.toISOString() || null,
    };
    updateDocument.mutate(updates);
  };

  const addTag = () => {
    if (newTag.trim() && !metadata.tags.includes(newTag.trim())) {
      setMetadata(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setMetadata(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  if (!document) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-document-tags">
        <DialogHeader>
          <DialogTitle>Edit Document Metadata</DialogTitle>
          <p className="text-sm text-gray-600">{document.originalName}</p>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Department</Label>
              <Select 
                value={metadata.department} 
                onValueChange={(value) => setMetadata(prev => ({ ...prev, department: value }))}
              >
                <SelectTrigger data-testid="select-department">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {(departmentSettings?.values || []).map((dept: string) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                  {(!departmentSettings?.values || departmentSettings.values.length === 0) && (
                    <SelectItem value="no-departments" disabled>
                      No departments defined - Configure in Settings
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="owner">Owner</Label>
              <Input
                id="owner"
                value={metadata.owner}
                onChange={(e) => setMetadata(prev => ({ ...prev, owner: e.target.value }))}
                placeholder="Enter owner"
                data-testid="input-owner"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="client">Client</Label>
              <Input
                id="client"
                value={metadata.client}
                onChange={(e) => setMetadata(prev => ({ ...prev, client: e.target.value }))}
                placeholder="Enter client"
                data-testid="input-client"
              />
            </div>
            <div>
              <Label htmlFor="expiredDuration">Expired Duration (days)</Label>
              <Input
                id="expiredDuration"
                type="number"
                value={metadata.expiredDuration}
                onChange={(e) => setMetadata(prev => ({ ...prev, expiredDuration: e.target.value }))}
                placeholder="Enter duration in days"
                data-testid="input-expired-duration"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="subject">Subject</Label>
            <Textarea
              id="subject"
              value={metadata.subject}
              onChange={(e) => setMetadata(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="Enter subject or description"
              rows={3}
              data-testid="textarea-subject"
            />
          </div>

          {/* Date Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !metadata.startDate && "text-muted-foreground")}
                    data-testid="button-start-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {metadata.startDate ? format(metadata.startDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={metadata.startDate}
                    onSelect={(date) => setMetadata(prev => ({ ...prev, startDate: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Label>Expired Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !metadata.expiredDate && "text-muted-foreground")}
                    data-testid="button-expired-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {metadata.expiredDate ? format(metadata.expiredDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={metadata.expiredDate}
                    onSelect={(date) => setMetadata(prev => ({ ...prev, expiredDate: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Data Classification */}
          <div>
            <Label>Data Classification</Label>
            <Select value={metadata.dataClassification} onValueChange={(value) => setMetadata(prev => ({ ...prev, dataClassification: value }))}>
              <SelectTrigger data-testid="select-data-classification">
                <SelectValue placeholder="Select classification level" />
              </SelectTrigger>
              <SelectContent>
                {(dataClassificationSettings?.values || []).map((classification: string) => (
                  <SelectItem key={classification} value={classification}>
                    {classification}
                  </SelectItem>
                ))}
                {(!dataClassificationSettings?.values || dataClassificationSettings.values.length === 0) && (
                  <SelectItem value="no-classifications" disabled>
                    No classifications defined - Configure in Settings
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Tags */}
          <div>
            <Label>Tags</Label>
            <div className="space-y-3">
              {/* Predefined tags selection */}
              <div>
                <Label className="text-sm text-gray-600">Select from predefined tags:</Label>
                <Select 
                  value="" 
                  onValueChange={(value) => {
                    if (value && !metadata.tags.includes(value)) {
                      setMetadata(prev => ({
                        ...prev,
                        tags: [...prev.tags, value]
                      }));
                    }
                  }}
                >
                  <SelectTrigger data-testid="select-predefined-tag">
                    <SelectValue placeholder="Choose a predefined tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {(tagSettings?.values || [])
                      .filter((tag: string) => !metadata.tags.includes(tag))
                      .map((tag: string) => (
                        <SelectItem key={tag} value={tag}>
                          {tag}
                        </SelectItem>
                      ))}
                    {(tagSettings?.values || []).filter((tag: string) => !metadata.tags.includes(tag)).length === 0 && (
                      <SelectItem value="no-tags" disabled>
                        {(tagSettings?.values || []).length === 0 
                          ? "No tags defined - Configure in Settings"
                          : "All predefined tags already selected"
                        }
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              
              {/* Custom tag input */}
              <div>
                <Label className="text-sm text-gray-600">Or add a custom tag:</Label>
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add a custom tag"
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    data-testid="input-new-tag"
                  />
                  <Button onClick={addTag} size="sm" data-testid="button-add-tag">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Selected tags display */}
              <div>
                <Label className="text-sm text-gray-600">Selected tags:</Label>
                <div className="flex flex-wrap gap-2 mt-2 min-h-[40px] p-2 border rounded-md bg-gray-50">
                  {metadata.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1" data-testid={`tag-${tag}`}>
                      {tag}
                      <button onClick={() => removeTag(tag)} className="ml-1 hover:text-red-500">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  {metadata.tags.length === 0 && (
                    <div className="text-sm text-gray-500">No tags selected</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateDocument.isPending} data-testid="button-save">
            {updateDocument.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}