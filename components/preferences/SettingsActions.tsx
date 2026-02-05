import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Upload, Download, Terminal, Loader2, ChevronDown, Settings, SlidersHorizontal, SquareMousePointer, Columns3, FileText } from 'lucide-react';
import { Storage } from "@/lib/storage";

// --- Configuration ---
const settingGroups = [
    { id: 'preferences', label: 'Preferences', icon: <Settings className="mr-2 h-4 w-4" />, keys: ['userPreferences'] },
    { id: 'tabs', label: 'Tab Layout', icon: <Columns3 className="mr-2 h-4 w-4" />, keys: ['userDefinedTabs_v1'] },
    { id: 'buttonsAndCategories', label: 'Buttons & Categories', icon: <SquareMousePointer className="mr-2 h-4 w-4" />, keys: ['userDefinedButtons_v5', 'userDefinedButtonCategories_v3'] },
    { id: 'variablesAndFormatters', label: 'Variables & Formatters', icon: <SlidersHorizontal className="mr-2 h-4 w-4" />, keys: ['userDefinedVariables', 'userDefinedFormatters'] },
    { id: 'templates', label: 'User Templates', icon: <FileText className="mr-2 h-4 w-4" />, keys: ['userDefinedTemplates'] },
];

const SENSITIVE_PREFERENCE_KEYS = ['google_api_key', 'easypost_api_key'];
const storage = new Storage({ area: 'local' });

// --- Helper Function ---
const getTimestamp = () => new Date().toISOString().replace(/[:.]/g, '-');

// --- Main Component ---
const SettingsActions = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [selectedForExport, setSelectedForExport] = useState<Record<string, boolean>>(() =>
        Object.fromEntries(settingGroups.map(g => [g.id, true]))
    );
    const [importData, setImportData] = useState<Record<string, any> | null>(null);
    const [selectedGroupsForImport, setSelectedGroupsForImport] = useState<Record<string, boolean>>({});

    // --- Export Logic ---
    const handleExport = async () => {
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const settingsData: Record<string, any> = {};
            const selectedKeys = settingGroups
                .filter(g => selectedForExport[g.id])
                .flatMap(g => g.keys);

            for (const key of selectedKeys) {
                const data = await storage.get(key);
                
                // ✨ FIX: Use a more robust method for filtering object keys that satisfies TypeScript's type checker.
                if (key === 'userPreferences' && typeof data === 'object' && data !== null && !Array.isArray(data)) {
                    const filteredPrefs = Object.keys(data).reduce((acc, currentKey) => {
                        if (!SENSITIVE_PREFERENCE_KEYS.includes(currentKey)) {
                            acc[currentKey] = data[currentKey];
                        }
                        return acc;
                    }, {} as { [key: string]: any });
                    settingsData[key] = filteredPrefs;
                } else if (key === 'userDefinedButtons_v5' && Array.isArray(data)) {
                    settingsData[key] = data.filter(button => !button.isBundled);
                } else {
                    settingsData[key] = data;
                }
            }
            
            const blob = new Blob([JSON.stringify(settingsData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `premier-partner-backup-${getTimestamp()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            setSuccessMessage("Settings exported successfully!");
        } catch (e: any) {
            console.error("Export failed:", e);
            setError(`Export failed: ${e.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    // --- Import Logic ---
    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const settingsData = JSON.parse(e.target.result as string);
                setImportData(settingsData);
                const foundGroupIds = settingGroups
                    .filter(g => g.keys.some(k => settingsData.hasOwnProperty(k)))
                    .map(g => g.id);
                setSelectedGroupsForImport(Object.fromEntries(foundGroupIds.map(id => [id, true])));
            } catch (err: any) {
                setError(`Import failed: Invalid JSON file. ${err.message}`);
            } finally {
                setIsLoading(false);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };

    const handleConfirmImport = async () => {
        if (!importData) return;
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);
        try {
            const keysToImport = settingGroups
                .filter(g => selectedGroupsForImport[g.id])
                .flatMap(g => g.keys);

            for (const key of keysToImport) {
                if (importData.hasOwnProperty(key)) {
                    const existingData = await storage.get(key);
                    const importedData = importData[key];

                    if (key === 'userPreferences' && typeof existingData === 'object' && existingData !== null && !Array.isArray(existingData) && typeof importedData === 'object' && importedData !== null && !Array.isArray(importedData)) {
                        const mergedData = Object.assign({}, existingData, importedData);
                        await storage.set(key, mergedData);
                    } else if (Array.isArray(importedData)) {
                        const existingArray = Array.isArray(existingData) ? existingData : [];
                        const existingMap = new Map(existingArray.map(item => [item.id || item.buttonId || item.value, item]));
                        importedData.forEach(item => {
                            existingMap.set(item.id || item.buttonId || item.value, item);
                        });
                        await storage.set(key, Array.from(existingMap.values()));
                    } else {
                        await storage.set(key, importedData);
                    }
                }
            }
            setSuccessMessage("Selected settings imported successfully! Please refresh the page to see all changes.");
        } catch (err: any) {
             setError(`Import failed: ${err.message}`);
        } finally {
            setIsLoading(false);
            setImportData(null);
        }
    };

    return (
        <div className="p-4 border rounded-lg">
            <h3 className="text-lg font-medium mb-2">Import & Export Settings</h3>
            <p className="text-sm text-muted-foreground mb-4">
                Export a backup of your settings, or import them from a file. You can choose which categories to include.
            </p>
            
            {error && (<Alert variant="destructive" className="my-4"><Terminal className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>)}
            {successMessage && (<Alert variant="default" className="mb-4 bg-green-50 border-green-300"><AlertTitle>Success</AlertTitle><AlertDescription>{successMessage}</AlertDescription></Alert>)}
            
            <div className="flex items-center space-x-4">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                            Export
                            <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuLabel>Select setting groups to export</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {settingGroups.map(group => (
                            <DropdownMenuCheckboxItem
                                key={group.id}
                                checked={selectedForExport[group.id]}
                                onCheckedChange={checked => setSelectedForExport(prev => ({ ...prev, [group.id]: checked }))}
                            >
                                {group.icon}
                                {group.label}
                            </DropdownMenuCheckboxItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={handleExport}>
                            <Download className="mr-2 h-4 w-4" /> Export Selected
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Button variant="outline" onClick={() => document.getElementById('import-file-input')?.click()} disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    Import From File
                </Button>
                <input type="file" id="import-file-input" accept=".json" className="hidden" onChange={handleFileSelect}/>
            </div>

            <Dialog open={!!importData} onOpenChange={() => setImportData(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Import</DialogTitle>
                        <DialogDescription>
                            Select the setting categories you wish to import. This will overwrite any user-created items with the same name, but will not affect bundled items.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                        {settingGroups
                            .filter(g => g.keys.some(k => importData && importData.hasOwnProperty(k)))
                            .map(group => (
                                <div key={group.id} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`import-${group.id}`}
                                        checked={selectedGroupsForImport[group.id] || false}
                                        onCheckedChange={checked => setSelectedGroupsForImport(prev => ({...prev, [group.id]: !!checked}))}
                                    />
                                    <Label htmlFor={`import-${group.id}`} className="flex items-center">
                                        {group.icon}
                                        {group.label}
                                    </Label>
                                </div>
                            ))
                        }
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setImportData(null)}>Cancel</Button>
                        <Button onClick={handleConfirmImport} disabled={isLoading}>
                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                            Import Selected
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default SettingsActions;
