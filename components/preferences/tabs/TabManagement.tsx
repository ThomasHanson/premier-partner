import React, { useState, lazy, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Settings2, LayoutGrid } from 'lucide-react';

import { useTabs } from '@/hooks/useTabs';
import { TabList } from './TabList';
import type { TabConfig } from 'src/types/tabs';

// Lazy load modal component
const EditTabModal = lazy(() => import('./EditTabModal').then(module => ({ default: module.EditTabModal })));

const TabManagement = () => {
    // ✨ FIX: Removed `addTab` as it's no longer used.
    const { allTabs, loading, error, updateTab, removeTab } = useTabs();
    
    // ✨ FIX: Removed state for the "Add" modal.
    const [editingTab, setEditingTab] = useState<TabConfig | null>(null);

    const handleEditTab = (tab: TabConfig) => {
        setEditingTab(tab);
    };

    return (
        <div className="space-y-6">
            {/* Professional Page Header */}
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-600/10 rounded-lg">
                        <LayoutGrid className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Tabs</h2>
                        <p className="text-sm text-muted-foreground">
                            Configure and organize the tabs that appear in the extension
                        </p>
                    </div>
                </div>
            </div>

            {error && (
                <Alert variant="destructive">
                    <Terminal className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {loading ? (
                <div className="flex items-center justify-center p-10">
                    <Settings2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="ml-2">Loading tab configurations...</p>
                </div>
            ) : (
                <TabList
                    tabs={allTabs}
                    onEditTab={handleEditTab}
                    onRemoveTab={removeTab}
                    onUpdateTab={updateTab}
                />
            )}

            {/* ✨ FIX: The AddTabModal has been removed from the component. */}

            {editingTab && (
                <Suspense fallback={null}>
                    <EditTabModal
                        isOpen={!!editingTab}
                        onOpenChange={() => setEditingTab(null)}
                        tab={editingTab}
                        onUpdateTab={updateTab}
                        existingTabs={allTabs}
                    />
                </Suspense>
            )}
        </div>
    );
};

export default TabManagement;
