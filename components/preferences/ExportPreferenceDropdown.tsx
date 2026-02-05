import React from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { ChevronDown, LayoutTemplate, Settings } from 'lucide-react';
import { useUserPreferences } from '@/hooks/useUserPreferences'; // Adjust the import path as needed

const ExportPreferenceDropdown = () => {
    const { preferences } = useUserPreferences(); // Get preferences from the hook

    // Function to trigger the download
    const downloadPreferences = () => {
        if (preferences) {
            const blob = new Blob([JSON.stringify(preferences, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'userPreferences.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url); // Clean up
        } else {
            console.error("No preferences available to download.");
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button>
                    <span>Export Settings</span>
                    <ChevronDown className="ml-1 h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuItem onClick={downloadPreferences}>
                    <span className="mr-2 text-base">
                        <Settings />
                    </span>
                    Preferences
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { /* Handle Import Logic Here */ }}>
                    <span className="mr-2 text-base">
                        <LayoutTemplate />
                    </span>
                    Buttons & Templates
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default ExportPreferenceDropdown;