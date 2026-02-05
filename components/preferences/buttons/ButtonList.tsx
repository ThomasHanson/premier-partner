import React, { useMemo, useState } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragStartEvent,
    DragOverlay,
    useDroppable,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button as UiButton } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Edit2, Trash2, GripVertical, CornerDownRight, ChevronRight, ChevronDown, Package, FileText, Link2 } from 'lucide-react';
import type { AppButton, ButtonCategoryConfig } from 'src/types/buttons';
import type { TabConfig } from 'src/types/tabs';
import { useTemplates } from '@/hooks/useTemplates';

// Row component that is both sortable and a potential drop zone
const SortableAndDroppableRow = ({ row, children, isDragging }: { row: { button: AppButton }, children: (listeners: any) => React.ReactNode, isDragging: boolean }) => {
    const { button } = row;
    const {
        attributes,
        listeners,
        setNodeRef: setSortableNodeRef,
        transform,
        transition,
        active,
    } = useSortable({ 
        id: button.buttonId,
        data: { button },
    });
    
    const isDragSourceAction = active?.data.current?.button.currentButtonType === 'action';
    const { isOver, setNodeRef: setDroppableNodeRef } = useDroppable({
        id: button.buttonId,
        disabled: button.currentButtonType !== 'group' || !isDragSourceAction,
    });

    const setNodeRef = (node: HTMLElement | null) => {
        setSortableNodeRef(node);
        setDroppableNodeRef(node);
    };
    
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        // When dragging, make the original item invisible. It still takes up space, which prevents layout shifts.
        opacity: isDragging ? 0 : 1, 
    };

    return (
        <TableRow 
            ref={setNodeRef} 
            style={style} 
            {...attributes} 
            data-over={isOver ? 'true' : undefined}
            className="transition-colors data-[over=true]:bg-blue-100 dark:data-[over=true]:bg-blue-900/50"
        >
            {children(listeners)}
        </TableRow>
    );
};

// ✨ UPDATED: This component now correctly finds tab labels using categoryId.
const ItemPreview = ({ button, allTabs, userCategories }: { button: AppButton, allTabs: TabConfig[], userCategories: ButtonCategoryConfig[] }) => {
    const getTabLabel = () => {
        // Find the category object using the button's currentCategoryId
        const category = userCategories.find(c => c.id === button.currentCategoryId);
        if (!category?.tabValue) return "Unknown Tab";
        const tab = allTabs.find(t => t.value === category.tabValue);
        return tab ? tab.label : category.tabValue;
    };
    
    return (
        <Table className="bg-white dark:bg-slate-900 border-2 border-blue-500 rounded-lg shadow-2xl">
            <TableBody>
                <TableRow>
                     <TableCell className="p-2 touch-none">
                        <GripVertical className="h-5 w-5 text-muted-foreground" />
                    </TableCell>
                    <TableCell className="font-medium pl-4 w-[300px]">
                        <span>{button.currentName}</span>
                    </TableCell>
                    <TableCell className="w-[180px]">
                        <div className="flex flex-col text-xs">
                            <span className="font-medium">{getTabLabel()}</span>
                            {/* ✨ Use currentCategoryName for display, which was hydrated in useButtons */}
                            <span className="text-muted-foreground">{button.currentCategory}</span>
                        </div>
                    </TableCell>
                     <TableCell>...</TableCell>
                    <TableCell className="w-[100px]">
                         <Badge variant={button.isUserDefined ? "secondary" : "outline"}>{button.isUserDefined ? 'User' : 'Bundled'}</Badge>
                    </TableCell>
                    <TableCell className="w-[80px]">
                         <Switch checked={button.isEnabled} />
                    </TableCell>
                    <TableCell className="text-right w-[120px] space-x-1">
                        <UiButton variant="outline" size="icon" className="h-7 w-7"><Edit2 className="h-3.5 w-3.5" /></UiButton>
                        <UiButton variant="destructive" size="icon" className="h-7 w-7"><Trash2 className="h-3.5 w-3.5" /></UiButton>
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    )
}

interface ButtonListProps {
    allButtons: AppButton[];
    userCategories: ButtonCategoryConfig[];
    onEditButtonClick: (button: AppButton) => void;
    allTabs: TabConfig[];
    updateButtonOrder: (orderUpdates: { buttonId: string; displayOrder: number }[]) => Promise<void>;
    getChildButtons: (parentId: string) => AppButton[];
    updateUserButton: (buttonId: string, updates: any) => Promise<void>;
    removeUserButton: (buttonId: string) => Promise<void>;
}

export const ButtonList: React.FC<ButtonListProps> = ({
    allButtons,
    userCategories,
    onEditButtonClick,
    allTabs,
    updateButtonOrder,
    getChildButtons,
    updateUserButton,
    removeUserButton
}) => {
    const { getTemplateById } = useTemplates();
    const [buttonToDelete, setButtonToDelete] = useState<AppButton | null>(null);
    const [activeDragItem, setActiveDragItem] = useState<AppButton | null>(null);
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const button = allButtons.find(b => b.buttonId === active.id);
        if (button) {
            setActiveDragItem(button);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        setActiveDragItem(null); 
        const { active, over } = event;

        if (!over || active.id === over.id) return;
        
        const activeButton = active.data.current?.button as AppButton;
        const overButton = allButtons.find(b => b.buttonId === over.id);

        if (!activeButton || !overButton) {
            console.error("Draggable item data is missing.");
            return;
        }

        // ✨ UPDATED: Reparenting logic now passes categoryId
        if (
            activeButton.currentButtonType === 'action' &&
            overButton.currentButtonType === 'group' &&
            activeButton.currentParentId !== overButton.buttonId
        ) {
             const payload = { 
                parentId: overButton.buttonId, 
                // Set the categoryId based on the new parent's ID
                categoryId: overButton.currentCategoryId 
            };
            // updateUserButton is smart enough to handle userOverrides vs. direct properties
            updateUserButton(activeButton.buttonId, payload).catch(err => console.error("Failed to reparent button:", err));
            return;
        }

        // This re-ordering logic remains correct as it only deals with order
        if (activeButton.currentParentId === overButton.currentParentId) {
            const parentId = activeButton.currentParentId;
            const itemsInScope = allButtons
                .filter(b => b.currentParentId === parentId)
                .sort((a, b) => (a.currentDisplayOrder ?? Infinity) - (b.currentDisplayOrder ?? Infinity));
            
            const oldIndex = itemsInScope.findIndex(item => item.buttonId === active.id);
            const newIndex = itemsInScope.findIndex(item => item.buttonId === over.id);

            if (oldIndex === -1 || newIndex === -1) return;
            
            const reorderedItems = arrayMove(itemsInScope, oldIndex, newIndex);
            const orderUpdates = reorderedItems.map((button, index) => ({
                buttonId: button.buttonId,
                displayOrder: index,
            }));
            
            updateButtonOrder(orderUpdates).catch(error => {
                console.error("Failed to update button order:", error);
            });
            return;
        }
        
        console.warn("Invalid move attempted.");
    };

    const handleToggleEnable = async (button: AppButton, checked: boolean) => {
        await updateUserButton(button.buttonId, { isEnabled: checked });
    };

    const handleDeleteConfirm = async () => {
        if (!buttonToDelete) return;
        try {
            await removeUserButton(buttonToDelete.buttonId);
        } catch (error) {
            console.error("Failed to delete button:", error);
        } finally {
            setButtonToDelete(null);
        }
    };

    const toggleGroupCollapse = (buttonId: string) => {
        setCollapsedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(buttonId)) {
                newSet.delete(buttonId);
            } else {
                newSet.add(buttonId);
            }
            return newSet;
        });
    };
    
    // ✨ UPDATED: This logic now correctly finds the Tab for each row using a map by ID and handles collapsing
    const displayRows = useMemo(() => {
        const rows: { button: AppButton; indentLevel: number; categoryTabValue?: string; childCount?: number }[] = [];
        const categoryMapById = new Map(userCategories.map(cat => [cat.id, cat]));

        const processButtonAndChildren = (button: AppButton, indentLevel: number) => {
            const category = categoryMapById.get(button.currentCategoryId);
            const children = button.currentButtonType === 'group' ? getChildButtons(button.buttonId) : [];
            const childCount = children.length;

            rows.push({ button, indentLevel, categoryTabValue: category?.tabValue, childCount });

            // Only add children if the group is not collapsed
            if (button.currentButtonType === 'group' && !collapsedGroups.has(button.buttonId)) {
                children
                    .sort((a, b) => (a.currentDisplayOrder ?? Infinity) - (b.currentDisplayOrder ?? Infinity))
                    .forEach(child => processButtonAndChildren(child, indentLevel + 1));
            }
        };
        const topLevelButtons = allButtons.filter(b => !b.currentParentId)
            .sort((a, b) => (a.currentDisplayOrder ?? Infinity) - (b.currentDisplayOrder ?? Infinity));

        topLevelButtons.forEach(button => processButtonAndChildren(button, 0));
        return rows;
    }, [allButtons, getChildButtons, userCategories, collapsedGroups]);

    const getTabLabel = (tabValue?: string): string => {
        if (!tabValue) return "Unknown Tab";
        const tabConfig = allTabs.find(t => t.value === tabValue);
        return tabConfig ? tabConfig.label : tabValue;
    };

    if (!allButtons || allButtons.length === 0) {
        return <p className="text-center text-muted-foreground py-8">No buttons configured. Add one to get started!</p>;
    }

    return (
        <>
            <DndContext 
                sensors={sensors} 
                collisionDetection={closestCenter} 
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveDragItem(null)}
            >
                <SortableContext items={displayRows.map(r => r.button.buttonId)} strategy={verticalListSortingStrategy}>
                    <TooltipProvider>
                        <Table>
                            <TableCaption>Drag to reorder. Drag an action button onto a group to move it inside. Click chevron to expand/collapse groups.</TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-8"></TableHead>
                                    <TableHead className="w-[300px]">Name</TableHead>
                                    <TableHead className="w-[180px]">Location</TableHead>
                                    <TableHead>Template</TableHead>
                                    <TableHead className="w-[100px]">Origin</TableHead>
                                    <TableHead className="w-[80px]">Status</TableHead>
                                    <TableHead className="text-right w-[120px]">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {displayRows.map(({ button, indentLevel, categoryTabValue, childCount }) => {
                                    const isGroup = button.currentButtonType === 'group';
                                    const hasChildren = childCount && childCount > 0;
                                    const isCollapsed = collapsedGroups.has(button.buttonId);

                                    return (
                                        <SortableAndDroppableRow
                                            key={button.buttonId}
                                            row={{ button }}
                                            isDragging={activeDragItem?.buttonId === button.buttonId}
                                        >
                                            {(listeners) => (
                                                <>
                                                    <TableCell className="cursor-grab p-2 touch-none">
                                                        <GripVertical className="h-5 w-5 text-muted-foreground" {...listeners}/>
                                                    </TableCell>
                                                    <TableCell
                                                        className={`font-medium ${indentLevel > 0 ? 'pl-8' : 'pl-4'}`}
                                                        style={{
                                                            borderLeft: indentLevel > 0 ? '3px solid hsl(var(--primary) / 0.3)' : undefined,
                                                            backgroundColor: isGroup && hasChildren ? 'hsl(var(--muted) / 0.3)' : undefined
                                                        }}
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            {isGroup && hasChildren && (
                                                                <UiButton
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-5 w-5 p-0"
                                                                    onClick={() => toggleGroupCollapse(button.buttonId)}
                                                                >
                                                                    {isCollapsed ? (
                                                                        <ChevronRight className="h-4 w-4" />
                                                                    ) : (
                                                                        <ChevronDown className="h-4 w-4" />
                                                                    )}
                                                                </UiButton>
                                                            )}
                                                            {indentLevel > 0 && (
                                                                <div className="flex items-center">
                                                                    <div className="w-2 h-px bg-slate-300 dark:bg-slate-600 mr-1" />
                                                                    <CornerDownRight size={14} className="text-slate-400" />
                                                                </div>
                                                            )}
                                                            {isGroup && hasChildren && (
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <div className="flex items-center">
                                                                            <Package className="h-4 w-4 mr-2 text-blue-500" />
                                                                        </div>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <p>Group with {childCount} button{childCount > 1 ? 's' : ''}</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            )}
                                                            <span className="flex items-center gap-2">
                                                                {button.currentName}
                                                                {isGroup && hasChildren && (
                                                                    <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                                                                        {childCount}
                                                                    </Badge>
                                                                )}
                                                            </span>
                                                        </div>
                                                        {button.currentDescription && (<p className="text-xs text-muted-foreground truncate max-w-xs ml-7">{button.currentDescription}</p>)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col text-xs">
                                                            <span className="font-medium">{getTabLabel(categoryTabValue)}</span>
                                                            {/* ✨ Use currentCategory for display, which is the name */}
                                                            <span className="text-muted-foreground">{button.currentCategory}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {button.currentTemplateId ? (() => {
                                                            const template = getTemplateById(button.currentTemplateId);
                                                            if (template) {
                                                                return (
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <div className="flex items-center gap-2 text-sm cursor-help">
                                                                                <Link2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                                                                                <FileText className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                                                                                <span className="text-violet-700 dark:text-violet-300 font-medium truncate max-w-[150px]">
                                                                                    {template.userOverriddenName || template.name}
                                                                                </span>
                                                                            </div>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p className="text-xs">This button loads the "{template.userOverriddenName || template.name}" template</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                );
                                                            }
                                                            return (
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Badge variant="destructive" className="text-xs">
                                                                            Template not found
                                                                        </Badge>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>
                                                                        <p className="text-xs">The template ID "{button.currentTemplateId}" doesn't exist</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            );
                                                        })() : (
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Badge variant="outline" className="text-xs text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700">
                                                                        ⚠️ No template mapped
                                                                    </Badge>
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p className="text-xs">Click Edit to assign a template to this button</p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={button.isUserDefined ? "secondary" : "outline"}>{button.isUserDefined ? 'User' : 'Bundled'}</Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex justify-center">
                                                            <Switch checked={button.isEnabled} onCheckedChange={(checked) => handleToggleEnable(button, checked)} />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right space-x-1">
                                                        <UiButton variant="outline" size="icon" className="h-7 w-7" onClick={() => onEditButtonClick(button)}><Edit2 className="h-3.5 w-3.5" /></UiButton>
                                                        <UiButton variant="destructive" size="icon" className="h-7 w-7" onClick={() => setButtonToDelete(button)} disabled={!button.isUserDefined}><Trash2 className="h-3.5 w-3.5" /></UiButton>
                                                    </TableCell>
                                                </>
                                            )}
                                        </SortableAndDroppableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TooltipProvider>
                </SortableContext>
                
                <DragOverlay dropAnimation={null}>
                    {activeDragItem ? (
                        <ItemPreview 
                            button={activeDragItem} 
                            allTabs={allTabs}
                            userCategories={userCategories}
                        />
                    ) : null}
                </DragOverlay>

            </DndContext>
            
            <AlertDialog open={!!buttonToDelete} onOpenChange={(open) => !open && setButtonToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the button "{buttonToDelete?.currentName}". 
                            {buttonToDelete && getChildButtons(buttonToDelete.buttonId).length > 0 && ` It has ${getChildButtons(buttonToDelete.buttonId).length} child button(s) which will also be deleted.`}
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm}>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default ButtonList;
