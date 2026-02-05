import React, { useState, useMemo, lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PlusCircle, Terminal, ListFilter, Settings2, SquareMousePointer } from 'lucide-react';
import { PageHeader } from '../PageHeader';
import { Layout } from '@/lib/designSystem';

// --- Patched Imports ---
// The '~' path alias was causing build errors. I've converted the imports
// to use relative paths, assuming a standard project structure.
import { useButtons } from '../../../hooks/useButtons';
import { useTemplates } from '../../../hooks/useTemplates';
import { useTabs } from '../../../hooks/useTabs';
import { useSearch } from '../../../hooks/useSearch';
import { usePagination } from '../../../hooks/usePagination';
import ButtonList from './ButtonList';
import type { AppButton } from '../../../types/buttons';
import SearchBar from '../../SearchBar';
import PaginationControls from '../../PaginationControls';

// Lazy load modal components for better performance
const AddButtonModal = lazy(() => import('./AddButtonModal'));
const EditButtonModal = lazy(() => import('./EditButtonModal'));
const CategoryManager = lazy(() => import('./CategoryManager'));

const ButtonManagement = () => {
  // The useButtons hook is now the single source of truth for button data and actions.
  const {
    allButtons,
    userCategories,
    loading: buttonsLoading,
    error: buttonsError,
    addCategory,
    renameUserCategory,
    removeUserCategory,
    updateButtonOrder, // <-- We now get the update function here.
    getChildButtons,  // <-- We also get this function to pass down.
    updateUserButton, // <-- Pass down for editing/toggling
    removeUserButton, // <-- Pass down for deleting
  } = useButtons();

  console.log(allButtons);

  const { allTemplates, loading: templatesLoading } = useTemplates();
  const { allTabs, loading: tabsLoading, error: tabsError } = useTabs();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingButton, setEditingButton] = useState<AppButton | null>(null);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);

  const isLoading = buttonsLoading || templatesLoading || tabsLoading;
  const error = buttonsError || tabsError;

  // Search and pagination
  const { searchTerm, setSearchTerm, filteredItems, totalItems, filteredCount, clearAll } = useSearch(allButtons, {
    searchFields: ['currentName', 'buttonId', 'currentCategory']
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

  const handleEditButtonClick = (button: AppButton) => {
    setEditingButton(button);
  };

  const handleCloseEditModal = () => {
    setEditingButton(null);
  };

  const sortedCategories = useMemo(() => {
    return [...userCategories].sort((a, b) => {
      if (a.tabValue && b.tabValue && a.tabValue !== b.tabValue) {
        return a.tabValue.localeCompare(b.tabValue);
      }
      return a.name.localeCompare(b.name);
    });
  }, [userCategories]);

  const availableTemplatesForMapping = useMemo(() => {
    return allTemplates
      .filter(t => t.isEnabled)
      .sort((a, b) => (a.userOverriddenName || a.name).localeCompare(b.userOverriddenName || b.name));
  }, [allTemplates]);

  return (
    <div className={Layout.sectionGap}>
      <PageHeader
        icon={SquareMousePointer}
        iconColor="text-emerald-600"
        title="Buttons"
        description="Create and organize custom action buttons for your workflow"
        actions={
          <>
            <Button variant="outline" onClick={() => setIsCategoryManagerOpen(true)}>
              <ListFilter className="mr-2 h-4 w-4" /> Categories
            </Button>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> New Button
            </Button>
          </>
        }
      />

      {error && ( <Alert variant="destructive"><Terminal className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert> )}

      {isLoading ? (
        <div className="flex items-center justify-center p-10">
          <Settings2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="ml-2">Loading configurations...</p>
        </div>
      ) : (
        <>
          <SearchBar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            placeholder="Search buttons by name, ID, or category..."
            showCount={true}
            totalCount={totalItems}
            filteredCount={filteredCount}
            onClearAll={clearAll}
          />

          {/* All necessary data and functions are now passed down as props to ButtonList.
              This avoids redundant hook calls and centralizes state management. */}
          <ButtonList
            allButtons={paginatedItems}
            userCategories={userCategories}
            onEditButtonClick={handleEditButtonClick}
            allTabs={allTabs}
            updateButtonOrder={updateButtonOrder}
            getChildButtons={getChildButtons}
            updateUserButton={updateUserButton}
            removeUserButton={removeUserButton}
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
          <AddButtonModal
            isOpen={isAddModalOpen}
            onOpenChange={setIsAddModalOpen}
            availableCategories={sortedCategories}
            availableTemplates={availableTemplatesForMapping}
            allButtonsForParentList={allButtons}
            allTabs={allTabs}
          />
        </Suspense>
      )}

      {editingButton && (
        <Suspense fallback={null}>
          <EditButtonModal
            isOpen={!!editingButton}
            onOpenChange={(isOpen) => { if (!isOpen) handleCloseEditModal(); }}
            buttonToEdit={editingButton}
            availableCategories={sortedCategories}
            availableTemplates={availableTemplatesForMapping}
            allButtonsForParentList={allButtons}
            allTabs={allTabs}
          />
        </Suspense>
      )}

      {isCategoryManagerOpen && (
        <Suspense fallback={null}>
          <CategoryManager
            isOpen={isCategoryManagerOpen}
            onOpenChange={setIsCategoryManagerOpen}
            categories={userCategories}
            addCategory={addCategory as any}
            renameCategory={renameUserCategory}
            deleteCategory={removeUserCategory}
            allTabs={allTabs}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ButtonManagement;
