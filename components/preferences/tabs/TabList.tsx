import React, { useMemo, useState } from 'react';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from '@/components/ui/button';
import { Card, CardContent } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Edit2, Trash2, FileText, Settings, SlidersHorizontal, Star, Mail, Wrench, Package } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import type { TabConfig, UserStoredTabConfig } from 'src/types/tabs';
import type { AppTemplate } from '@/hooks/useTemplates';
import type { AppVariable } from '@/types/variables';
import { useTemplates } from '@/hooks/useTemplates';
import { useVariables } from '@/hooks/useVariables';

// --- Helper Sub-Component for Displaying Tab-Specific Details ---
const TabDetails: React.FC<{ tab: TabConfig; templates: AppTemplate[]; variables: AppVariable[] }> = ({ tab, templates, variables }) => {
    const templateMap = useMemo(() => new Map(templates.map(t => [t.templateId, t.userOverriddenName || t.name])), [templates]);
    const variableMap = useMemo(() => new Map(variables.map(v => [v.id, v.name])), [variables]);

    if (tab.layout === 'email' && tab.baseTemplate) {
        const templateName = templateMap.get(tab.baseTemplate) || 'Unknown Template';
        return (
            <div>
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Base Template</div>
                <span className="text-sm">{templateName}</span>
            </div>
        );
    }
    if (tab.value === 'tracking') {
        const trackingVarName = variableMap.get(tab.trackingVariableId);
        if (trackingVarName) {
            return (
                <div>
                    <div className="text-xs font-medium text-muted-foreground mb-1.5">Parts Table Variable</div>
                    <Badge variant="outline" className="text-xs">{trackingVarName}</Badge>
                </div>
            );
        }
        return (
            <div className="px-3 py-2 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <div className="text-xs font-medium text-amber-700 dark:text-amber-400">⚠️ Parts table needs configuration</div>
                <div className="text-xs text-amber-600 dark:text-amber-500 mt-0.5">Click Configure to set up tracking</div>
            </div>
        );
    }
    if (tab.value === 'claymore') {
        const mappingCount = tab.claymoreMappings?.length || 0;
        if (mappingCount > 0) {
            return (
                <div>
                    <div className="text-xs font-medium text-muted-foreground mb-1.5">Field Mappings</div>
                    <span className="text-sm">{mappingCount} configured</span>
                </div>
            );
        }
        return (
            <div className="px-3 py-2 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <div className="text-xs font-medium text-amber-700 dark:text-amber-400">⚠️ No mappings configured</div>
                <div className="text-xs text-amber-600 dark:text-amber-500 mt-0.5">Click Configure to add mappings</div>
            </div>
        );
    }
    if (tab.value === 'extras') {
        return (
            <div className="text-sm text-muted-foreground">No configuration required</div>
        );
    }
    return <span className="text-sm text-muted-foreground">-</span>;
};

// --- Main Component ---
interface TabListProps {
    tabs: TabConfig[];
    onEditTab: (tab: TabConfig) => void;
    onRemoveTab: (tabId: string) => Promise<void>;
    onUpdateTab: (tabId: string, updates: Partial<UserStoredTabConfig>) => Promise<void>;
}

export const TabList: React.FC<TabListProps> = ({ tabs, onEditTab, onRemoveTab, onUpdateTab }) => {
    const { allTemplates } = useTemplates();
    const { allVariables } = useVariables();
    const [tabToDelete, setTabToDelete] = useState<TabConfig | null>(null);

    const handleToggleEnable = (tab: TabConfig, checked: boolean) => {
        onUpdateTab(tab.value, { isEnabled: checked });
    };

    const handleDeleteClick = (tab: TabConfig) => {
        setTabToDelete(tab);
    };

    const handleDeleteConfirm = async () => {
        if (!tabToDelete) return;
        try {
            await onRemoveTab(tabToDelete.value);
        } catch (error) {
            console.error("Failed to delete tab:", error);
        } finally {
            setTabToDelete(null);
        }
    };

    if (!tabs || tabs.length === 0) {
        return <p className="text-sm text-muted-foreground p-4 text-center">No tabs configured.</p>;
    }

    const getTabIcon = (layout: string) => {
        switch (layout) {
            case 'email': return <Mail className="h-5 w-5" />;
            case 'claymore': return <Wrench className="h-5 w-5" />;
            case 'tracking': return <Package className="h-5 w-5" />;
            default: return <FileText className="h-5 w-5" />;
        }
    };

    const getTabDescription = (layout: string) => {
        switch (layout) {
            case 'email': return 'Compose and send emails using templates';
            case 'claymore': return 'Manage Claymore mappings and configurations';
            case 'tracking': return 'Track shipments and packages';
            default: return 'Custom tab configuration';
        }
    };

    return (
        <TooltipProvider>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {tabs.map((tab) => (
                    <Card key={tab.value} className={`${!tab.isEnabled ? 'opacity-50' : ''} transition-all hover:shadow-md`}>
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${
                                        tab.layout === 'email' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' :
                                        tab.layout === 'claymore' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' :
                                        tab.layout === 'tracking' ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
                                        'bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400'
                                    }`}>
                                        {getTabIcon(tab.layout)}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-semibold text-base">{tab.label}</h3>
                                            {tab.isDefault && (
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                                    </TooltipTrigger>
                                                    <TooltipContent><p>Default Tab</p></TooltipContent>
                                                </Tooltip>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            {getTabDescription(tab.layout)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-2 border-t">
                                    <span className="text-sm text-muted-foreground">Type</span>
                                    <Badge variant="outline">{tab.layout.charAt(0).toUpperCase() + tab.layout.slice(1)}</Badge>
                                </div>

                                <div className="py-2 border-t">
                                    <TabDetails tab={tab} templates={allTemplates} variables={allVariables} />
                                </div>

                                <div className="flex items-center justify-between py-2 border-t">
                                    <span className="text-sm text-muted-foreground">Status</span>
                                    <Switch
                                        checked={tab.isEnabled}
                                        onCheckedChange={(checked) => handleToggleEnable(tab, checked)}
                                        aria-label={`Toggle tab ${tab.label}`}
                                        disabled={tab.isDefault}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-2 mt-4 pt-4 border-t">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => onEditTab(tab)}
                                >
                                    <Settings className="h-4 w-4 mr-2" />
                                    Configure
                                </Button>
                                {tab.isUserDefined && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDeleteClick(tab)}
                                            >
                                                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-red-500" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Delete Tab</p></TooltipContent>
                                    </Tooltip>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <AlertDialog open={!!tabToDelete} onOpenChange={(open) => !open && setTabToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the tab <span className="font-semibold">"{tabToDelete?.label}"</span>.
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm}>Delete Tab</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </TooltipProvider>
    );
};
