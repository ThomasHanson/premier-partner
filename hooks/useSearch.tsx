/**
 * Search and Filter Hook
 *
 * Provides search and filter functionality for lists
 */

import { useState, useMemo } from 'react';

export interface UseSearchOptions<T> {
  searchFields: (keyof T)[];
  caseSensitive?: boolean;
  debounceMs?: number;
}

export function useSearch<T extends Record<string, any>>(
  items: T[],
  options: UseSearchOptions<T>
) {
  const {
    searchFields,
    caseSensitive = false,
  } = options;

  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<Record<string, any>>({});

  // Search filtering
  const searchedItems = useMemo(() => {
    if (!searchTerm.trim()) return items;

    const term = caseSensitive ? searchTerm : searchTerm.toLowerCase();

    return items.filter(item => {
      return searchFields.some(field => {
        const value = item[field];
        if (value === null || value === undefined) return false;

        const stringValue = String(value);
        const searchValue = caseSensitive ? stringValue : stringValue.toLowerCase();

        return searchValue.includes(term);
      });
    });
  }, [items, searchTerm, searchFields, caseSensitive]);

  // Additional filtering
  const filteredItems = useMemo(() => {
    if (Object.keys(filters).length === 0) return searchedItems;

    return searchedItems.filter(item => {
      return Object.entries(filters).every(([key, value]) => {
        if (value === null || value === undefined || value === '') return true;

        const itemValue = item[key];

        // Handle boolean filters
        if (typeof value === 'boolean') {
          return itemValue === value;
        }

        // Handle array filters (multiple selection)
        if (Array.isArray(value)) {
          if (value.length === 0) return true;
          return value.includes(itemValue);
        }

        // Handle string/number filters
        return String(itemValue) === String(value);
      });
    });
  }, [searchedItems, filters]);

  const setFilter = (key: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const removeFilter = (key: string) => {
    setFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[key];
      return newFilters;
    });
  };

  const clearFilters = () => {
    setFilters({});
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  const clearAll = () => {
    clearSearch();
    clearFilters();
  };

  const hasActiveFilters = Object.keys(filters).length > 0 || searchTerm.trim().length > 0;

  return {
    // Filtered data
    filteredItems,
    originalItems: items,

    // Search
    searchTerm,
    setSearchTerm,
    clearSearch,

    // Filters
    filters,
    setFilter,
    removeFilter,
    clearFilters,

    // Combined actions
    clearAll,
    hasActiveFilters,

    // Stats
    totalItems: items.length,
    filteredCount: filteredItems.length,
    isFiltered: filteredItems.length < items.length,
  };
}

export default useSearch;
