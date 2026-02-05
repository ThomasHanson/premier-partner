/**
 * Search Bar Component
 *
 * Reusable search input with filters
 */

import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, X, Filter } from 'lucide-react';

interface FilterOption {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

interface SearchBarProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  placeholder?: string;
  filters?: FilterOption[];
  activeFilters?: Record<string, any>;
  onFilterChange?: (key: string, value: any) => void;
  onClearAll?: () => void;
  showCount?: boolean;
  totalCount?: number;
  filteredCount?: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchTerm,
  onSearchChange,
  placeholder = 'Search...',
  filters = [],
  activeFilters = {},
  onFilterChange,
  onClearAll,
  showCount = false,
  totalCount = 0,
  filteredCount = 0,
}) => {
  const hasActiveFilters = Object.keys(activeFilters).some(
    key => activeFilters[key] !== null && activeFilters[key] !== undefined && activeFilters[key] !== ''
  );
  const hasSearch = searchTerm.trim().length > 0;
  const hasAnyActive = hasActiveFilters || hasSearch;

  return (
    <div className="space-y-3">
      {/* Main search bar */}
      <div className="flex items-center gap-2">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="pl-9 pr-9"
          />
          {hasSearch && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
              onClick={() => onSearchChange('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Filter dropdowns */}
        {filters.map(filter => (
          <Select
            key={filter.key}
            value={activeFilters[filter.key] || ''}
            onValueChange={(value) => onFilterChange?.(filter.key, value || null)}
          >
            <SelectTrigger className="w-[180px]">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                <SelectValue placeholder={filter.label} />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All {filter.label}</SelectItem>
              {filter.options.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}

        {/* Clear all button */}
        {hasAnyActive && (
          <Button
            variant="outline"
            size="sm"
            onClick={onClearAll}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Active filter badges and count */}
      <div className="flex items-center justify-between">
        {/* Active filters */}
        {hasAnyActive && (
          <div className="flex items-center gap-2 flex-wrap">
            {hasSearch && (
              <Badge variant="secondary" className="gap-1">
                Search: "{searchTerm}"
                <button
                  onClick={() => onSearchChange('')}
                  className="ml-1 hover:bg-background/20 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}

            {Object.entries(activeFilters).map(([key, value]) => {
              if (!value) return null;

              const filter = filters.find(f => f.key === key);
              if (!filter) return null;

              const option = filter.options.find(o => o.value === value);
              if (!option) return null;

              return (
                <Badge key={key} variant="secondary" className="gap-1">
                  {filter.label}: {option.label}
                  <button
                    onClick={() => onFilterChange?.(key, null)}
                    className="ml-1 hover:bg-background/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              );
            })}
          </div>
        )}

        {/* Count */}
        {showCount && (
          <p className="text-sm text-muted-foreground ml-auto">
            {hasAnyActive ? (
              <>
                Showing <span className="font-medium">{filteredCount}</span> of{' '}
                <span className="font-medium">{totalCount}</span>
              </>
            ) : (
              <>
                <span className="font-medium">{totalCount}</span> total
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
