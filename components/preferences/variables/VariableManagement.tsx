import React, { useState, lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PlusCircle, Terminal, Settings2, Database } from 'lucide-react';

import { useVariables } from '@/hooks/useVariables';
import { useSearch } from '@/hooks/useSearch';
import { usePagination } from '@/hooks/usePagination';
import type { AppVariable } from '@/types/variables';
import { VariableList } from './VariableList';
import SearchBar from '../../SearchBar';
import PaginationControls from '../../PaginationControls';

// Lazy load modal components
const AddVariableModal = lazy(() => import('./AddVariableModal').then(module => ({ default: module.AddVariableModal })));
const EditVariableModal = lazy(() => import('./EditVariableModal').then(module => ({ default: module.EditVariableModal })));

const VariableManagement = () => {
  const { allVariables, loading: variablesLoading, error: variablesError } = useVariables();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVariable, setEditingVariable] = useState<AppVariable | null>(null);

  // Search and pagination
  const { searchTerm, setSearchTerm, filteredItems, totalItems, filteredCount, clearAll } = useSearch(allVariables, {
    searchFields: ['name', 'description', 'selector']
  });

  const {
    paginatedItems,
    currentPage,
    pageSize,
    totalPages,
    startIndex,
    endIndex,
    hasNextPage,
    hasPreviousPage,
    setCurrentPage,
    changePageSize,
    nextPage,
    previousPage
  } = usePagination(filteredItems, {
    initialPageSize: 20
  });

  const handleEditVariable = (variable: AppVariable) => {
    setEditingVariable(variable);
  };

  const handleCloseEditModal = () => {
    setEditingVariable(null);
  };

  return (
    <div className="space-y-6">
      {/* Professional Page Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-600/10 rounded-lg">
              <Database className="h-5 w-5 text-violet-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Variables</h2>
              <p className="text-sm text-muted-foreground">
                Define dynamic data fields and automation rules for your workflows
              </p>
            </div>
          </div>
          <Button onClick={() => setIsAddModalOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> New Variable
          </Button>
        </div>
      </div>

      {variablesError && (
        <Alert variant="destructive">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Error Loading Variables</AlertTitle>
            <AlertDescription>{variablesError}</AlertDescription>
        </Alert>
      )}

      {variablesLoading ? (
        <div className="flex items-center justify-center p-10">
          <Settings2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="ml-2">Loading variables...</p>
        </div>
      ) : (
        <>
          <SearchBar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search variables by name, description, or selector..."
            showCount={true}
            totalCount={totalItems}
            filteredCount={filteredCount}
            onClearAll={clearAll}
          />

          <VariableList
            variables={paginatedItems}
            onEditVariable={handleEditVariable}
          />

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filteredCount}
            startIndex={startIndex}
            endIndex={endIndex}
            hasNextPage={hasNextPage}
            hasPreviousPage={hasPreviousPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={changePageSize}
            onNextPage={nextPage}
            onPreviousPage={previousPage}
          />
        </>
      )}

      {isAddModalOpen && (
        <Suspense fallback={null}>
          <AddVariableModal
            isOpen={isAddModalOpen}
            onOpenChange={setIsAddModalOpen}
          />
        </Suspense>
      )}

      {editingVariable && (
        <Suspense fallback={null}>
          <EditVariableModal
            isOpen={!!editingVariable}
            onOpenChange={(isOpen) => {
              if (!isOpen) handleCloseEditModal();
            }}
            variable={editingVariable}
          />
        </Suspense>
      )}
    </div>
  );
};

export default VariableManagement;
