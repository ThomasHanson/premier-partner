import React, { useState, useEffect, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Terminal, Edit3, Trash, Plus, Save, X, Loader2 } from 'lucide-react';
import type { ButtonCategoryConfig } from 'src/types/buttons';
import type { TabConfig } from 'src/types/tabs';

const TAB_NONE_SENTINEL = "__NONE_OR_INVALID_TAB__";

interface CategoryManagerProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    categories: ButtonCategoryConfig[];
    addCategory: (categoryName: string, tabValue: string) => Promise<void>; 
    renameCategory: (categoryId: string, newName: string, newTabValue: string) => Promise<void>; 
    deleteCategory: (categoryId: string) => Promise<void>;
    allTabs: TabConfig[];
}

const CategoryManager: React.FC<CategoryManagerProps> = ({
    isOpen, onOpenChange, categories, addCategory, renameCategory, deleteCategory, allTabs
}) => {
    const emailLayoutTabs = useMemo(() => {
        return allTabs.filter(tab => tab.layout === 'email');
    }, [allTabs]);

    const getDefaultEmailTabValue = () => {
        const defaultEmailTab = emailLayoutTabs.find(t => t.isDefault);
        return defaultEmailTab?.value || emailLayoutTabs[0]?.value || "";
    };

    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryTabValue, setNewCategoryTabValue] = useState<string>(getDefaultEmailTabValue());
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [editingCategoryName, setEditingCategoryName] = useState("");
    const [editingCategoryTabValue, setEditingCategoryTabValue] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const userDefinedCategories = useMemo(() => 
        categories.filter(c => c.isUserDefined).sort((a,b) => a.name.localeCompare(b.name)),
    [categories]);

    const bundledCategories = useMemo(() =>
        categories.filter(c => !c.isUserDefined).sort((a,b) => a.name.localeCompare(b.name)),
    [categories]);

    useEffect(() => {
        if (isOpen) {
            setError(null);
            setNewCategoryName("");
            setNewCategoryTabValue(getDefaultEmailTabValue());
            setEditingCategoryId(null);
            setEditingCategoryName("");
            setEditingCategoryTabValue("");
        }
    }, [isOpen, emailLayoutTabs]);

    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) {
            setError("New category name cannot be empty.");
            return;
        }
        if (!newCategoryTabValue || newCategoryTabValue === TAB_NONE_SENTINEL || !emailLayoutTabs.some(t => t.value === newCategoryTabValue)) {
            setError("A valid email layout tab must be selected.");
            return;
        }
        setIsProcessing(true);
        setError(null);
        try {
            await addCategory(newCategoryName, newCategoryTabValue);
            setNewCategoryName("");
            setNewCategoryTabValue(getDefaultEmailTabValue());
        } catch (e: any) {
            setError(e.message || "An error occurred while adding the category.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleStartEdit = (category: ButtonCategoryConfig) => {
        setEditingCategoryId(category.id);
        setEditingCategoryName(category.name);
        const isValidEmailTab = emailLayoutTabs.some(t => t.value === category.tabValue);
        setEditingCategoryTabValue(isValidEmailTab ? category.tabValue : (getDefaultEmailTabValue() || TAB_NONE_SENTINEL));
        setError(null);
    };

    const handleSaveEdit = async () => {
        if (!editingCategoryId || !editingCategoryName.trim()) {
            setError("Category name cannot be empty for editing.");
            return;
        }
        if (!editingCategoryTabValue || editingCategoryTabValue === TAB_NONE_SENTINEL || !emailLayoutTabs.some(t => t.value === editingCategoryTabValue)) {
            setError("A valid email layout tab must be selected for the category.");
            return;
        }
        setIsProcessing(true);
        setError(null);
        try {
            await renameCategory(editingCategoryId, editingCategoryName, editingCategoryTabValue);
            setEditingCategoryId(null);
            setEditingCategoryName("");
            setEditingCategoryTabValue("");
        } catch (e: any) {
            setError(e.message || "An error occurred while renaming the category.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDeleteCategory = async (categoryId: string) => {
        const categoryToDelete = userDefinedCategories.find(cat => cat.id === categoryId);
        if (!categoryToDelete) {
            setError("Category not found or cannot be deleted.");
            return;
        }
        if (window.confirm(`Are you sure you want to delete the category "${categoryToDelete.name}"? This action cannot be undone and might affect buttons using this category.`)) {
            setIsProcessing(true);
            setError(null);
            try {
                await deleteCategory(categoryId);
                if (editingCategoryId === categoryId) {
                    setEditingCategoryId(null);
                }
            } catch (e: any) {
                setError(e.message || "An error occurred while deleting the category.");
            } finally {
                setIsProcessing(false);
            }
        }
    };

    const getTabLabel = (tabValue: string | undefined): string => {
        if (!tabValue) return "N/A";
        const tab = allTabs.find(t => t.value === tabValue);
        return tab ? tab.label : "Invalid Tab";
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Manage Button Categories</DialogTitle>
                    <DialogDescription>
                        Add, rename, or delete custom categories. Categories can only be assigned to Email Layout tabs.
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <Alert variant="destructive" className="my-4">
                        <Terminal className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <div className="space-y-6 py-2">
                    {/* Add New Category Section */}
                    <div>
                        <h4 className="text-md font-medium mb-2">Add New Category</h4>
                        <div className="space-y-3 p-3 border rounded-md">
                            <div>
                                <Label htmlFor="new-category-name">Category Name*</Label>
                                <Input
                                    id="new-category-name"
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    placeholder="Enter new category name"
                                    disabled={isProcessing}
                                    className="mt-1"
                                />
                            </div>
                            <div>
                                <Label htmlFor="new-category-tab">Assign to Tab* (Email Layouts Only)</Label>
                                <Select
                                    value={newCategoryTabValue}
                                    onValueChange={setNewCategoryTabValue}
                                    disabled={isProcessing || emailLayoutTabs.length === 0}
                                >
                                    <SelectTrigger id="new-category-tab" className="mt-1">
                                        <SelectValue placeholder="Select an email tab..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {emailLayoutTabs.length === 0 ? (
                                            <SelectItem value="no-email-tabs" disabled>No email layout tabs available</SelectItem>
                                        ) : (
                                            emailLayoutTabs.map(tab => (
                                                <SelectItem key={tab.value} value={tab.value}>
                                                    {tab.label}
                                                </SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button 
                                onClick={handleAddCategory} 
                                disabled={isProcessing || !newCategoryName.trim() || !newCategoryTabValue || newCategoryTabValue === TAB_NONE_SENTINEL || emailLayoutTabs.length === 0} 
                                className="w-full"
                            >
                                {isProcessing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                                Add Category
                            </Button>
                        </div>
                    </div>

                    {/* Existing Categories Section */}
                    <div className="space-y-2">
                        <h4 className="text-md font-medium text-muted-foreground">Your Custom Categories</h4>
                        {userDefinedCategories.length === 0 && !isProcessing ? (
                            <p className="text-xs text-muted-foreground p-3 border rounded-md text-center">You haven't added any custom categories yet.</p>
                        ) : (
                            <ScrollArea className="h-[200px] pr-3">
                                {userDefinedCategories.map((cat) => (
                                    <div key={cat.id} className="p-3 border rounded-md mb-2 space-y-2">
                                        {editingCategoryId === cat.id ? (
                                            <>
                                                <div>
                                                    <Label htmlFor={`edit-cat-name-${cat.id}`}>Name</Label>
                                                    <Input
                                                        id={`edit-cat-name-${cat.id}`}
                                                        value={editingCategoryName}
                                                        onChange={(e) => setEditingCategoryName(e.target.value)}
                                                        className="h-8 mt-1"
                                                        disabled={isProcessing}
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor={`edit-cat-tab-${cat.id}`}>Tab (Email Layouts Only)</Label>
                                                    <Select
                                                        value={editingCategoryTabValue}
                                                        onValueChange={setEditingCategoryTabValue}
                                                        disabled={isProcessing || emailLayoutTabs.length === 0}
                                                    >
                                                        <SelectTrigger id={`edit-cat-tab-${cat.id}`} className="mt-1 h-8">
                                                            <SelectValue placeholder="Select an email tab..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {emailLayoutTabs.length === 0 ? (
                                                                <SelectItem value="no-email-tabs-edit" disabled>No email layout tabs available</SelectItem>
                                                            ) : (
                                                                emailLayoutTabs.map(tab => (
                                                                    <SelectItem key={tab.value} value={tab.value}>
                                                                        {tab.label}
                                                                    </SelectItem>
                                                                ))
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex items-center space-x-2 pt-2">
                                                    <Button onClick={handleSaveEdit} size="sm" disabled={isProcessing || !editingCategoryName.trim() || !editingCategoryTabValue || editingCategoryTabValue === TAB_NONE_SENTINEL || emailLayoutTabs.length === 0}>
                                                        {isProcessing && editingCategoryId === cat.id ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
                                                        Save
                                                    </Button>
                                                    <Button onClick={() => setEditingCategoryId(null)} size="sm" variant="ghost" disabled={isProcessing}>
                                                        <X className="h-4 w-4 mr-1" /> Cancel
                                                    </Button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <span className="text-sm font-medium">{cat.name}</span>
                                                    <p className="text-xs text-muted-foreground">
                                                        Tab: {getTabLabel(cat.tabValue)}
                                                    </p>
                                                </div>
                                                <div className="flex items-center space-x-1">
                                                    <Button onClick={() => handleStartEdit(cat)} size="icon" variant="ghost" className="h-7 w-7" disabled={isProcessing}>
                                                        <Edit3 className="h-4 w-4" />
                                                    </Button>
                                                    <Button onClick={() => handleDeleteCategory(cat.id)} size="icon" variant="ghost" className="h-7 w-7" disabled={isProcessing}>
                                                        <Trash className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </ScrollArea>
                        )}
                    </div>
                                        
                    {/* Bundled Categories (Read-only) */}
                    {bundledCategories.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-sm font-medium text-muted-foreground">Bundled Categories (Read-only)</h4>
                            <ScrollArea className="h-[100px] pr-3">
                                {bundledCategories.map((cat) => (
                                    <div key={cat.id} className="p-3 border rounded-md mb-2 text-sm text-muted-foreground">
                                        <span className="font-medium">{cat.name}</span>
                                        <p className="text-xs">Tab: {getTabLabel(cat.tabValue)}</p>
                                    </div>
                                ))}
                            </ScrollArea>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={isProcessing}>Close</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default CategoryManager;
