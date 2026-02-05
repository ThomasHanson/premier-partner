import React, { useState, lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, PlusCircle } from 'lucide-react';
import { useTemplates } from '@/hooks/useTemplates';
import { useSearch } from '@/hooks/useSearch';
import { usePagination } from '@/hooks/usePagination';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from "lucide-react"
import TemplateList from './TemplateList';
import SearchBar from '../../SearchBar';
import PaginationControls from '../../PaginationControls';
import { PageHeader } from '../PageHeader';
import { Layout } from '@/lib/designSystem';

// Lazy load modal components
const AddTemplateModal = lazy(() => import('./AddTemplateModal'));

const TemplateManagement = () => {
    const { allTemplates, loading, error, refreshTemplates } = useTemplates();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    // Future:
    // const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    // const [currentEditingTemplate, setCurrentEditingTemplate] = useState<AppTemplate | null>(null);

    // const handleOpenEditModal = (template: AppTemplate) => {
    //     setCurrentEditingTemplate(template);
    //     setIsEditModalOpen(true);
    // };

    // Search and pagination
    const { searchTerm, setSearchTerm, filteredItems, totalItems, filteredCount, clearAll } = useSearch(allTemplates, {
        searchFields: ['name', 'description']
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

    return (
        <div className={Layout.sectionGap}>
            <PageHeader
                icon={FileText}
                iconColor="text-violet-600"
                title="Templates"
                description="Create and manage reusable email templates for faster communication"
                actions={
                    <Button onClick={() => setIsAddModalOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4" /> New Template
                    </Button>
                }
            />

            {error && "( /* ... existing error alert ... */ )"}

            {loading ? (
                <p>Loading templates...</p> // Replace with a proper spinner/skeleton loader
            ) : (
                <>
                    <SearchBar
                        searchTerm={searchTerm}
                        onSearchChange={setSearchTerm}
                        placeholder="Search templates by name or description..."
                        showCount={true}
                        totalCount={totalItems}
                        filteredCount={filteredCount}
                        onClearAll={clearAll}
                    />

                    <TemplateList
                        templates={paginatedItems}
                        // onEdit={handleOpenEditModal} // Future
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
                    <AddTemplateModal
                        isOpen={isAddModalOpen}
                        onOpenChange={setIsAddModalOpen}
                    />
                </Suspense>
            )}
            {/* Future:
            {currentEditingTemplate && (
                <EditTemplateModal // You'd create this component
                    isOpen={isEditModalOpen}
                    onOpenChange={setIsEditModalOpen}
                    templateData={currentEditingTemplate}
                />
            )}
            */}
        </div>
    );
};

export default TemplateManagement;