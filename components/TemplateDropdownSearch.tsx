import React, { useState, useMemo } from 'react';
import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { AppButton } from '@/types/buttons';
import { Analytics } from '@/lib/analytics';

// --- Component Interfaces ---
interface ButtonItemPassedFromEmailLayout { id: string; name: string; appButton: AppButton; }
interface CategoryGroupForSearch { category: string; buttons: ButtonItemPassedFromEmailLayout[]; }

interface TemplateDropdownSearchProps {
    buttonData: CategoryGroupForSearch[];
    selectedValueId: string | null;
    onButtonSelect: (buttonId: string | null) => void;
}

interface InternalSearchableItem {
    id: string;
    name: string;
    category: string;
    hasTemplate: boolean;
}

export const TemplateDropdownSearch: React.FC<TemplateDropdownSearchProps> = ({ buttonData, selectedValueId, onButtonSelect }) => {
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const searchableItems: InternalSearchableItem[] = useMemo(() => {
        if (!buttonData) return [];
        return buttonData.flatMap((categoryGroup) =>
            categoryGroup.buttons.map((buttonItem) => ({
                id: buttonItem.appButton.buttonId,
                name: buttonItem.appButton.currentName,
                category: categoryGroup.category,
                hasTemplate: !!buttonItem.appButton.currentTemplateId,
            }))
        );
    }, [buttonData]);

    const displayedValue = useMemo(() => {
        if (!selectedValueId) return "";
        const selectedItem = searchableItems.find(item => item.id === selectedValueId);
        return selectedItem?.name || "";
    }, [selectedValueId, searchableItems]);

    const handleSelect = (selectedButtonId: string | null) => {
        // CHANGE 1: Implement toggle functionality
        // If the user clicks the currently selected item, it deselects it.
        if (selectedValueId === selectedButtonId) {
            onButtonSelect(null);
        } else {
            onButtonSelect(selectedButtonId);

            // Track button click for single-choice selection
            if (selectedButtonId) {
                const selectedItem = searchableItems.find(item => item.id === selectedButtonId);
                if (selectedItem) {
                    Analytics.trackButtonClick(selectedItem.name, selectedItem.id);
                }
            }
        }
        setOpen(false);
        setSearchTerm("");
    };

    const groupedFilteredItems = useMemo(() => {
        const filteredItems = searchTerm
            ? searchableItems.filter(item => 
                item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                item.category.toLowerCase().includes(searchTerm.toLowerCase()))
            : searchableItems;

        const groups: Record<string, InternalSearchableItem[]> = {};
        filteredItems.forEach(item => {
            if (!groups[item.category]) {
                groups[item.category] = [];
            }
            groups[item.category].push(item);
        });
        for (const categoryKey in groups) {
            groups[categoryKey].sort((a, b) => a.name.localeCompare(b.name));
        }
        return Object.entries(groups).sort((a,b) => a[0].localeCompare(b[0]));
    }, [searchableItems, searchTerm]);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                {/* CHANGE 2: Adjusted width to be flexible within its container */}
                <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between text-sm">
                    <span className="truncate">{displayedValue || "Select template..."}</span>
                    <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent side="bottom" align="start" className="w-[--radix-popover-trigger-width] p-0">
                <Command shouldFilter={false}>
                    <CommandInput placeholder="Search template..." value={searchTerm} onValueChange={setSearchTerm} />
                    <CommandList>
                        <CommandEmpty>No template found.</CommandEmpty>
                        {groupedFilteredItems.map(([categoryName, itemsInCategory]) => (
                            itemsInCategory.length > 0 && (
                                <CommandGroup key={categoryName} heading={categoryName}>
                                    {itemsInCategory.map((item) => (
                                        <CommandItem
                                            key={item.id}
                                            value={item.id}
                                            onSelect={() => handleSelect(item.id)}
                                            disabled={!item.hasTemplate}
                                            className={!item.hasTemplate ? 'text-muted-foreground' : ''}
                                        >
                                            <CheckIcon className={cn("mr-2 h-4 w-4", selectedValueId === item.id ? "opacity-100" : "opacity-0")} />
                                            {item.name}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )
                        ))}
                        {groupedFilteredItems.length > 0 && <CommandSeparator />}
                        <CommandItem onSelect={() => handleSelect(null)} className="text-xs text-muted-foreground justify-center cursor-pointer">
                            Clear selection
                        </CommandItem>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
};
