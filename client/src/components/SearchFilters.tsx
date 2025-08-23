import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, Filter, X, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useQuery } from "@tanstack/react-query";

export interface SearchFiltersData {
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

interface SearchFiltersProps {
  onFiltersChange: (filters: SearchFiltersData) => void;
  initialFilters?: SearchFiltersData;
}

interface FilterOptions {
  departments: string[];
  owners: string[];
  clients: string[];
  dataClassifications: string[];
  tags: string[];
}

export function SearchFilters({ onFiltersChange, initialFilters = {} }: SearchFiltersProps) {
  const [filters, setFilters] = useState<SearchFiltersData>(initialFilters);
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    metadata: true,
    dates: false,
    sorting: false
  });

  const { data: filterOptions, isLoading } = useQuery<FilterOptions>({
    queryKey: ['/api/documents/search-options'],
    enabled: isExpanded
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const updateFilters = (newFilters: Partial<SearchFiltersData>) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);
    onFiltersChange(updatedFilters);
  };

  const handleMultiSelectChange = (
    field: keyof SearchFiltersData,
    value: string,
    checked: boolean
  ) => {
    const currentValues = (filters[field] as string[]) || [];
    let newValues: string[];
    
    if (checked) {
      newValues = [...currentValues, value];
    } else {
      newValues = currentValues.filter(v => v !== value);
    }
    
    updateFilters({ [field]: newValues.length > 0 ? newValues : undefined });
  };

  const handleDateChange = (field: keyof SearchFiltersData, value: string) => {
    updateFilters({ [field]: value ? new Date(value) : undefined });
  };

  const clearAllFilters = () => {
    const clearedFilters: SearchFiltersData = {};
    setFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const getActiveFilterCount = () => {
    return Object.entries(filters).filter(([key, value]) => 
      value !== undefined && 
      (Array.isArray(value) ? value.length > 0 : true)
    ).length;
  };

  const formatDate = (date?: Date) => {
    if (!date) return '';
    return date.toISOString().split('T')[0];
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <Card className="w-full" data-testid="search-filters-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            <CardTitle className="text-lg">Advanced Filters</CardTitle>
            {activeFilterCount > 0 && (
              <Badge variant="secondary" data-testid="active-filters-count">
                {activeFilterCount}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                data-testid="button-clear-filters"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              data-testid="button-toggle-filters"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-4">
          {/* Metadata Filters */}
          <Collapsible open={expandedSections.metadata} onOpenChange={() => toggleSection('metadata')}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-2" data-testid="button-toggle-metadata">
                <span className="font-medium">Metadata Filters</span>
                {expandedSections.metadata ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-2">
              {isLoading ? (
                <div className="text-sm text-gray-500">Loading filter options...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Departments */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Departments</Label>
                    <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-2" data-testid="filter-departments">
                      {filterOptions?.departments.map(dept => (
                        <div key={dept} className="flex items-center space-x-2">
                          <Checkbox
                            id={`dept-${dept}`}
                            checked={(filters.departments || []).includes(dept)}
                            onCheckedChange={(checked) => 
                              handleMultiSelectChange('departments', dept, checked as boolean)
                            }
                            data-testid={`checkbox-department-${dept}`}
                          />
                          <Label htmlFor={`dept-${dept}`} className="text-sm">{dept}</Label>
                        </div>
                      ))}
                      {(!filterOptions?.departments.length) && (
                        <div className="text-xs text-gray-400">No departments found</div>
                      )}
                    </div>
                  </div>

                  {/* Owners */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Owners</Label>
                    <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-2" data-testid="filter-owners">
                      {filterOptions?.owners.map(owner => (
                        <div key={owner} className="flex items-center space-x-2">
                          <Checkbox
                            id={`owner-${owner}`}
                            checked={(filters.owners || []).includes(owner)}
                            onCheckedChange={(checked) => 
                              handleMultiSelectChange('owners', owner, checked as boolean)
                            }
                            data-testid={`checkbox-owner-${owner}`}
                          />
                          <Label htmlFor={`owner-${owner}`} className="text-sm">{owner}</Label>
                        </div>
                      ))}
                      {(!filterOptions?.owners.length) && (
                        <div className="text-xs text-gray-400">No owners found</div>
                      )}
                    </div>
                  </div>

                  {/* Clients */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Clients</Label>
                    <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-2" data-testid="filter-clients">
                      {filterOptions?.clients.map(client => (
                        <div key={client} className="flex items-center space-x-2">
                          <Checkbox
                            id={`client-${client}`}
                            checked={(filters.clients || []).includes(client)}
                            onCheckedChange={(checked) => 
                              handleMultiSelectChange('clients', client, checked as boolean)
                            }
                            data-testid={`checkbox-client-${client}`}
                          />
                          <Label htmlFor={`client-${client}`} className="text-sm">{client}</Label>
                        </div>
                      ))}
                      {(!filterOptions?.clients.length) && (
                        <div className="text-xs text-gray-400">No clients found</div>
                      )}
                    </div>
                  </div>

                  {/* Data Classifications */}
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Data Classification</Label>
                    <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-2" data-testid="filter-classifications">
                      {filterOptions?.dataClassifications.map(classification => (
                        <div key={classification} className="flex items-center space-x-2">
                          <Checkbox
                            id={`class-${classification}`}
                            checked={(filters.dataClassifications || []).includes(classification)}
                            onCheckedChange={(checked) => 
                              handleMultiSelectChange('dataClassifications', classification, checked as boolean)
                            }
                            data-testid={`checkbox-classification-${classification}`}
                          />
                          <Label htmlFor={`class-${classification}`} className="text-sm">{classification}</Label>
                        </div>
                      ))}
                      {(!filterOptions?.dataClassifications.length) && (
                        <div className="text-xs text-gray-400">No classifications found</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tags */}
              <div>
                <Label className="text-sm font-medium mb-2 block">Tags</Label>
                <div className="max-h-32 overflow-y-auto border rounded p-2 space-y-2" data-testid="filter-tags">
                  {filterOptions?.tags.map(tag => (
                    <div key={tag} className="flex items-center space-x-2">
                      <Checkbox
                        id={`tag-${tag}`}
                        checked={(filters.tags || []).includes(tag)}
                        onCheckedChange={(checked) => 
                          handleMultiSelectChange('tags', tag, checked as boolean)
                        }
                        data-testid={`checkbox-tag-${tag}`}
                      />
                      <Label htmlFor={`tag-${tag}`} className="text-sm">#{tag}</Label>
                    </div>
                  ))}
                  {(!filterOptions?.tags.length) && (
                    <div className="text-xs text-gray-400">No tags found</div>
                  )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Date Filters */}
          <Collapsible open={expandedSections.dates} onOpenChange={() => toggleSection('dates')}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-2" data-testid="button-toggle-dates">
                <span className="font-medium flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date Filters
                </span>
                {expandedSections.dates ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Start Date Range */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Start Date Range</Label>
                  <div className="space-y-2">
                    <Input
                      type="date"
                      placeholder="From"
                      value={formatDate(filters.startDateFrom)}
                      onChange={(e) => handleDateChange('startDateFrom', e.target.value)}
                      data-testid="input-start-date-from"
                    />
                    <Input
                      type="date"
                      placeholder="To"
                      value={formatDate(filters.startDateTo)}
                      onChange={(e) => handleDateChange('startDateTo', e.target.value)}
                      data-testid="input-start-date-to"
                    />
                  </div>
                </div>

                {/* Expired Date Range */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Expired Date Range</Label>
                  <div className="space-y-2">
                    <Input
                      type="date"
                      placeholder="From"
                      value={formatDate(filters.expiredDateFrom)}
                      onChange={(e) => handleDateChange('expiredDateFrom', e.target.value)}
                      data-testid="input-expired-date-from"
                    />
                    <Input
                      type="date"
                      placeholder="To"
                      value={formatDate(filters.expiredDateTo)}
                      onChange={(e) => handleDateChange('expiredDateTo', e.target.value)}
                      data-testid="input-expired-date-to"
                    />
                  </div>
                </div>

                {/* Upload Date Range */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Upload Date Range</Label>
                  <div className="space-y-2">
                    <Input
                      type="date"
                      placeholder="From"
                      value={formatDate(filters.uploadedFrom)}
                      onChange={(e) => handleDateChange('uploadedFrom', e.target.value)}
                      data-testid="input-uploaded-date-from"
                    />
                    <Input
                      type="date"
                      placeholder="To"
                      value={formatDate(filters.uploadedTo)}
                      onChange={(e) => handleDateChange('uploadedTo', e.target.value)}
                      data-testid="input-uploaded-date-to"
                    />
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Sorting */}
          <Collapsible open={expandedSections.sorting} onOpenChange={() => toggleSection('sorting')}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-2" data-testid="button-toggle-sorting">
                <span className="font-medium">Sorting Options</span>
                {expandedSections.sorting ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-2">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label className="text-sm font-medium mb-2 block">Sort By</Label>
                  <select
                    value={filters.sortBy || 'uploaded'}
                    onChange={(e) => updateFilters({ sortBy: e.target.value as 'name' | 'size' | 'uploaded' })}
                    className="w-full border rounded px-3 py-2 text-sm"
                    data-testid="select-sort-by"
                  >
                    <option value="uploaded">Upload Date</option>
                    <option value="name">Name</option>
                    <option value="size">File Size</option>
                  </select>
                </div>
                <div className="flex-1">
                  <Label className="text-sm font-medium mb-2 block">Order</Label>
                  <select
                    value={filters.sortOrder || 'desc'}
                    onChange={(e) => updateFilters({ sortOrder: e.target.value as 'asc' | 'desc' })}
                    className="w-full border rounded px-3 py-2 text-sm"
                    data-testid="select-sort-order"
                  >
                    <option value="desc">Newest First</option>
                    <option value="asc">Oldest First</option>
                  </select>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      )}
    </Card>
  );
}