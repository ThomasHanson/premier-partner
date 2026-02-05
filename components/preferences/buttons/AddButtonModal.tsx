import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MODAL_SIZES, FORM_SPACING, ICON_SIZES, ICON_BUTTON_SPACING } from '@/lib/constants';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Terminal, Loader2, HelpCircle, Zap, FolderTree } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { useButtons } from '@/hooks/useButtons';
import type { ButtonCategoryConfig, AppButton, UserStoredButtonConfig } from 'src/types/buttons';
import type { AppTemplate } from '@/hooks/useTemplates';
import type { TabConfig } from 'src/types/tabs';

const TEMPLATE_ID_NONE_SENTINEL = "__TEMPLATE_ID_NONE_SENTINEL__";
const PARENT_ID_NONE_SENTINEL = "__PARENT_ID_NONE_SENTINEL__";

// ✨ SCHEMA UPDATED: from `category` (string name) to `categoryId` (string ID)
const addButtonFormSchema = z.object({
    name: z.string().min(2, { message: "Button name must be at least 2 characters." }),
    description: z.string().optional(),
    categoryId: z.string().min(1, { message: "Category is required." }),
    templateId: z.string().nullable().optional(),
    icon: z.string().optional(),
    isEnabled: z.boolean().default(true),
    displayOrder: z.number().int().positive().optional().or(z.literal(undefined)),
    buttonType: z.enum(['action', 'group']).default('action'),
    parentId: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
    if (data.buttonType === 'group' && data.parentId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A 'Group' button cannot be a sub-button.", path: ["parentId"] });
    }
});

type AddButtonFormValues = z.infer<typeof addButtonFormSchema>;

interface AddButtonModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    availableCategories: ButtonCategoryConfig[];
    availableTemplates: AppTemplate[];
    allButtonsForParentList: AppButton[];
    allTabs: TabConfig[];
}

const AddButtonModal: React.FC<AddButtonModalProps> = ({
    isOpen, onOpenChange, availableCategories, availableTemplates, allButtonsForParentList, allTabs
}) => {
    const { addUserButton } = useButtons();
    const [formError, setFormError] = useState<string | null>(null);
    const [isCategoryDisabled, setIsCategoryDisabled] = useState(false);

    const form = useForm<AddButtonFormValues>({
        resolver: zodResolver(addButtonFormSchema),
        // ✨ DEFAULTS UPDATED: Use the ID of the first available category.
        defaultValues: { name: "", description: "", categoryId: availableCategories[0]?.id || "", templateId: null, isEnabled: true, buttonType: 'action', parentId: null, },
    });

    const watchedButtonType = form.watch("buttonType");
    const watchedParentId = form.watch("parentId");

    useEffect(() => {
        // ✨ FORM RESET: Also updated to use `categoryId`.
        if (isOpen) {
            form.reset({
                name: "", description: "", categoryId: availableCategories[0]?.id || "", templateId: null, icon: "",
                isEnabled: true, displayOrder: undefined,
                buttonType: 'action', parentId: null,
            });
            setFormError(null);
            setIsCategoryDisabled(false);
        }
    }, [isOpen, availableCategories, form]);

    useEffect(() => {
        const parentButton = allButtonsForParentList.find(btn => btn.buttonId === watchedParentId);
        if (watchedButtonType === 'action' && parentButton) {
            // ✨ PARENT INHERITANCE: Set the `categoryId` based on the parent's `currentCategoryId`.
            form.setValue("categoryId", parentButton.currentCategoryId, { shouldValidate: true });
            setIsCategoryDisabled(true);
        } else {
            setIsCategoryDisabled(false);
        }
    }, [watchedParentId, watchedButtonType, allButtonsForParentList, form]);

    const onSubmit = async (data: AddButtonFormValues) => {
        setFormError(null);
        try {
            // ✨ PAYLOAD: The data object now correctly contains `categoryId`.
            await addUserButton({
                name: data.name,
                description: data.description,
                categoryId: data.categoryId,
                isEnabled: data.isEnabled,
                displayOrder: data.displayOrder,
                buttonType: data.buttonType,
                parentId: data.parentId === PARENT_ID_NONE_SENTINEL ? null : data.parentId,
                templateId: data.templateId === TEMPLATE_ID_NONE_SENTINEL ? null : data.templateId,
            });
            onOpenChange(false);
        } catch (error: any) {
            setFormError(error.message || "An unexpected error occurred.");
        }
    };

    const parentCandidateButtons = useMemo(() => allButtonsForParentList.filter(btn => btn.currentButtonType === 'group'), [allButtonsForParentList]);

    const getTabLabel = (tabValue?: string): string => {
        if (!tabValue) return "Unknown Tab";
        const tabConfig = allTabs.find(t => t.value === tabValue);
        return tabConfig ? tabConfig.label : tabValue;
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className={MODAL_SIZES.LARGE}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-blue-600" />
                        Create New Button
                    </DialogTitle>
                    <DialogDescription>
                        Add a custom button to quickly access templates or perform actions. Buttons appear in their assigned tab category.
                    </DialogDescription>
                </DialogHeader>

                {formError && (
                    <Alert variant="destructive">
                        <Terminal className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}

                <TooltipProvider>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                            {/* Basic Information */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Basic Information</CardTitle>
                                    <CardDescription>Give your button a name and description</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Button Name*</FormLabel>
                                                <FormControl>
                                                    <Input {...field} placeholder="e.g., Send Welcome Email" />
                                                </FormControl>
                                                <FormDescription>
                                                    This name will appear on the button in the interface
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="description"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Description (Optional)</FormLabel>
                                                <FormControl>
                                                    <Textarea {...field} placeholder="Brief description of what this button does..." rows={2} />
                                                </FormControl>
                                                <FormDescription>
                                                    Helps you remember the button's purpose
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>

                            {/* Button Configuration */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <FolderTree className="h-4 w-4" />
                                        Button Configuration
                                    </CardTitle>
                                    <CardDescription>Choose the button type and where it should appear</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="buttonType"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="flex items-center gap-2">
                                                    Button Type
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                                        </TooltipTrigger>
                                                        <TooltipContent className="max-w-xs">
                                                            <p><strong>Action Button:</strong> Performs a single action (like loading a template)</p>
                                                            <p className="mt-1"><strong>Group:</strong> Contains multiple sub-buttons in a dropdown</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="action">Action Button</SelectItem>
                                                        <SelectItem value="group">Group (Dropdown)</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {watchedButtonType === 'action' && (
                                        <FormField
                                            control={form.control}
                                            name="parentId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Parent Group (Optional)</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || PARENT_ID_NONE_SENTINEL}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="None (Top-level)" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value={PARENT_ID_NONE_SENTINEL}>None (Top-level button)</SelectItem>
                                                            {parentCandidateButtons.map(p => (
                                                                <SelectItem key={p.buttonId} value={p.buttonId}>
                                                                    {p.currentName}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormDescription>
                                                        Make this button a sub-item of a group button
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    <FormField
                                        control={form.control}
                                        name="categoryId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Location*</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value} disabled={isCategoryDisabled}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select where this button appears..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {availableCategories.map(c => (
                                                            <SelectItem key={c.id} value={c.id}>
                                                                {getTabLabel(c.tabValue)} → {c.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>
                                                    {isCategoryDisabled
                                                        ? "Location inherited from parent group"
                                                        : "The tab and category where this button will appear"}
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {watchedButtonType === 'action' && (
                                        <FormField
                                            control={form.control}
                                            name="templateId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Email Template (Optional)</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || TEMPLATE_ID_NONE_SENTINEL}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="None" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value={TEMPLATE_ID_NONE_SENTINEL}>None</SelectItem>
                                                            {availableTemplates.map(t => (
                                                                <SelectItem key={t.templateId} value={t.templateId}>
                                                                    {t.userOverriddenName || t.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormDescription>
                                                        Select a template to load when this button is clicked
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    <Separator />

                                    <FormField
                                        control={form.control}
                                        name="isEnabled"
                                        render={({ field }) => (
                                            <FormItem className="flex items-center justify-between rounded-lg border p-3">
                                                <div>
                                                    <FormLabel>Enable Button</FormLabel>
                                                    <FormDescription className="text-xs">
                                                        Disabled buttons won't appear in the interface
                                                    </FormDescription>
                                                </div>
                                                <FormControl>
                                                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>

                            {/* Advanced Options */}
                            <details className="group">
                                <summary className="cursor-pointer text-sm font-medium flex items-center gap-2 hover:text-blue-600">
                                    <span>Advanced Options</span>
                                    <span className="text-xs text-muted-foreground">(Optional)</span>
                                </summary>
                                <Card className="mt-3">
                                    <CardContent className="pt-6">
                                        <FormField
                                            control={form.control}
                                            name="displayOrder"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Display Order</FormLabel>
                                                    <FormControl>
                                                        <Input
                                                            type="number"
                                                            {...field}
                                                            onChange={e => field.onChange(e.target.value ? parseInt(e.target.value, 10) : undefined)}
                                                            placeholder="e.g., 1, 2, 3..."
                                                        />
                                                    </FormControl>
                                                    <FormDescription>
                                                        Lower numbers appear first. Leave blank to use default ordering.
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>
                            </details>

                            <DialogFooter className="sticky bottom-0 bg-background pt-4 border-t">
                                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Create Button
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </TooltipProvider>
            </DialogContent>
        </Dialog>
    );
};

export default AddButtonModal;
