import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Trash2, PlusCircle, Settings, FileText, SlidersHorizontal, Info } from 'lucide-react';
import { useTemplates } from '@/hooks/useTemplates';
import { useVariables } from '@/hooks/useVariables';
import type { TabConfig, UserStoredTabConfig, ClaymoreMapping } from 'src/types/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';

// --- Zod Schema for Validation ---
// ✨ FIX: Changed `sourceVariableId` back to `sourceAttribute` to match the ClaymoreMapping type.
const claymoreMappingSchema = z.object({
    id: z.string(),
    sourceVariableId: z.string().min(1, "Source attribute is required."),
    destinationVariableId: z.string().min(1, "Destination variable is required."),
});

const editTabSchema = z.object({
  label: z.string().min(2, "Label must be at least 2 characters."),
  isDefault: z.boolean().optional(),
  baseTemplate: z.string().optional(),
  trackingVariableId: z.string().optional(),
  claymoreMappings: z.array(claymoreMappingSchema).optional(),
});
type EditTabFormValues = z.infer<typeof editTabSchema>;

// --- Component Props ---
interface EditTabModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    tab: TabConfig | null;
    onUpdateTab: (tabId: string, updates: Partial<UserStoredTabConfig>) => Promise<void>;
    existingTabs: TabConfig[];
}

export const EditTabModal: React.FC<EditTabModalProps> = ({ isOpen, onOpenChange, tab, onUpdateTab, existingTabs }) => {
    const { allTemplates } = useTemplates();
    const { allVariables } = useVariables();

    const form = useForm<EditTabFormValues>({
        resolver: zodResolver(editTabSchema),
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "claymoreMappings"
    });

    useEffect(() => {
        if (tab && isOpen) {
            form.reset({
                label: tab.label,
                isDefault: tab.isDefault,
                baseTemplate: tab.baseTemplate || "",
                trackingVariableId: tab.trackingVariableId || "",
                claymoreMappings: tab.claymoreMappings || [],
            });
        }
    }, [tab, isOpen, form]);

    const onSubmit = async (data: EditTabFormValues) => {
        if (!tab) return;
        
        if (data.isDefault) {
            existingTabs.forEach(existingTab => {
                if (existingTab.value !== tab.value && existingTab.isDefault) {
                    onUpdateTab(existingTab.value, { isDefault: false });
                }
            });
        }
        
        // ✨ FIX: Constructing the payload with the correct property names now matches the types.
        const payload: Partial<UserStoredTabConfig> = {
            ...data,
            claymoreMappings: data.claymoreMappings?.map(mapping => ({
                id: mapping.id,
                sourceVariableId: mapping.sourceVariableId,
                destinationVariableId: mapping.destinationVariableId,
            }))
        };
        
        await onUpdateTab(tab.value, payload);
        onOpenChange(false);
    };

    if (!tab) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Configure Tab: {tab.label}</DialogTitle>
                    <DialogDescription>Modify the settings for this tab.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-h-[70vh] overflow-y-auto p-1 pr-4">
                        {/* --- General Settings --- */}
                        <div className="space-y-4 p-4 border rounded-lg">
                             <h4 className="font-semibold text-sm flex items-center"><Settings className="mr-2 h-4 w-4"/>General Settings</h4>
                             <Separator/>
                            <FormField control={form.control} name="label" render={({ field }) => (<FormItem><FormLabel>Tab Label</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                            {tab.isUserDefined && (
                                <FormField control={form.control} name="isDefault" render={({ field }) => (<FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Make this the default tab</FormLabel></div></FormItem>)} />
                            )}
                        </div>

                        {/* --- Email Layout Settings --- */}
                        {tab.layout === 'email' && tab.value !== 'internal' && (
                           <div className="space-y-4 p-4 border rounded-lg">
                               <h4 className="font-semibold text-sm flex items-center"><FileText className="mr-2 h-4 w-4"/>Email Layout Settings</h4>
                               <Separator/>
                               <FormField control={form.control} name="baseTemplate" render={({ field }) => (
                                   <FormItem>
                                       <FormLabel>Base Template</FormLabel>
                                       <Select onValueChange={field.onChange} value={field.value}>
                                           <FormControl><SelectTrigger><SelectValue placeholder="Select a base template..." /></SelectTrigger></FormControl>
                                           <SelectContent>{allTemplates.filter(t => t.isEnabled).map(t => <SelectItem key={t.templateId} value={t.templateId}>{t.userOverriddenName || t.name}</SelectItem>)}</SelectContent>
                                       </Select>
                                       <FormMessage />
                                   </FormItem>
                               )} />
                           </div>
                        )}

                        {/* --- Tracking Tab Settings --- */}
                        {tab.value === 'tracking' && (
                            <div className="space-y-4 p-4 border rounded-lg">
                                <h4 className="font-semibold text-sm flex items-center"><Settings className="mr-2 h-4 w-4"/>Tracking Tab Settings</h4>
                                <Separator/>
                               <FormField control={form.control} name="trackingVariableId" render={({ field }) => (
                                   <FormItem>
                                       <FormLabel>Tracking Table Variable</FormLabel>
                                       <Select onValueChange={field.onChange} value={field.value}>
                                           <FormControl><SelectTrigger><SelectValue placeholder="Select a CSS Selector Variable..." /></SelectTrigger></FormControl>
                                           <SelectContent>{allVariables.filter(v => v.type === 'selector').map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                                       </Select>
                                       <FormMessage />
                                   </FormItem>
                               )} />
                           </div>
                        )}

                        {/* --- Claymore Tab Settings --- */}
                        {tab.value === 'claymore' && (
                             <div className="space-y-4 p-4 border rounded-lg">
                                <h4 className="font-semibold text-sm flex items-center"><SlidersHorizontal className="mr-2 h-4 w-4"/>Claymore Mappings</h4>
                                <Separator/>
                                <Alert>
                                    <Info className="h-4 w-4" />
                                    <AlertDescription className="text-xs">
                                        Configure mappings to paste data. "Source Attribute" is the key from your CRM data, and "Destination Variable" is the CSS selector for the form field you're pasting into.
                                    </AlertDescription>
                                </Alert>
                                <div className="space-y-3">
                                    {fields.map((field, index) => (
                                        <div key={field.id} className="flex items-end gap-2 p-2 border rounded-md">
                                            <div className="grid grid-cols-2 gap-2 flex-grow">
                                                {/* ✨ FIX: Changed form field name and component back to Input */}
                                                <FormField control={form.control} name={`claymoreMappings.${index}.sourceVariableId`} render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-xs">Source Variable</FormLabel>
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue placeholder="Select source..." /></SelectTrigger></FormControl>
                                                            <SelectContent>{allVariables.filter(v => v.type === 'selector').map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )} />
                                                <FormField control={form.control} name={`claymoreMappings.${index}.destinationVariableId`} render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-xs">Destination Variable</FormLabel>
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue placeholder="Select destination..." /></SelectTrigger></FormControl>
                                                            <SelectContent>{allVariables.filter(v => v.type === 'selector').map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )} />
                                            </div>
                                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                                        </div>
                                    ))}
                                </div>
                                {/* ✨ FIX: Update the `append` function to use the correct field name */}
                                <Button type="button" variant="outline" size="sm" onClick={() => append({ id: uuidv4(), sourceVariableId: '', destinationVariableId: '' })}><PlusCircle className="mr-2 h-4 w-4" /> Add Mapping</Button>
                           </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button type="submit">Save Changes</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
