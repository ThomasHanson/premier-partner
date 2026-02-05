import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { Terminal, Edit3, Trash, Plus, Save, X, Loader2, Wand2 } from 'lucide-react';
import type { UserDefinedFormatter } from '@//types/variables';
import { useFormatters } from '@/hooks/useFormatters';

// --- Zod Schema for Formatter Validation ---
const formatterSchema = z.object({
    name: z.string().min(3, "Name must be at least 3 characters."),
    pattern: z.string().min(1, "Regex pattern cannot be empty.").refine(val => {
        try { new RegExp(val); return true; } catch { return false; }
    }, { message: "Invalid regular expression pattern." }),
    flags: z.string().regex(/^[gimuy]*$/, "Flags must be a combination of 'g', 'i', 'm', 'u', 'y'.").optional(),
    replacement: z.string().optional(),
});
type FormatterFormValues = z.infer<typeof formatterSchema>;

interface FormatterManagerProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

export const FormatterManager: React.FC<FormatterManagerProps> = ({ isOpen, onOpenChange }) => {
    const { allFormatters, addFormatter, updateFormatter, removeFormatter, loading } = useFormatters();
    
    const [editingFormatterId, setEditingFormatterId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const sortedFormatters = useMemo(() => 
        [...allFormatters].sort((a, b) => a.name.localeCompare(b.name)),
    [allFormatters]);
    
    const addForm = useForm<FormatterFormValues>({
        resolver: zodResolver(formatterSchema),
        defaultValues: { name: "", pattern: "", flags: "", replacement: "" },
    });

    const editForm = useForm<FormatterFormValues>({
        resolver: zodResolver(formatterSchema),
    });

    useEffect(() => {
        if (!isOpen) {
            setError(null);
            setEditingFormatterId(null);
            addForm.reset();
            editForm.reset();
        }
    }, [isOpen, addForm, editForm]);

    const handleAddFormatter = async (data: FormatterFormValues) => {
        setError(null);
        try {
            // ✨ FIX: Explicitly create a payload that matches the expected type.
            // Zod's resolver ensures `name` and `pattern` are present and valid here.
            const payload: Omit<UserDefinedFormatter, 'id'> = {
                name: data.name,
                pattern: data.pattern,
                type: 'regex',
                flags: data.flags,
                replacement: data.replacement,
            };
            await addFormatter(payload);
            addForm.reset();
        } catch (e: any) {
            setError(e.message || "An error occurred while adding the formatter.");
        }
    };

    const handleStartEdit = (formatter: UserDefinedFormatter) => {
        setEditingFormatterId(formatter.id);
        editForm.reset({
            name: formatter.name,
            pattern: formatter.pattern,
            flags: formatter.flags || "",
            replacement: formatter.replacement || "",
        });
        setError(null);
    };

    const handleSaveEdit = async (data: FormatterFormValues) => {
        if (!editingFormatterId) return;
        setError(null);
        try {
            // ✨ FIX: Apply the same explicit payload creation for the update function.
            const payload: Omit<UserDefinedFormatter, 'id'> = {
                name: data.name,
                pattern: data.pattern,
                type: 'regex',
                flags: data.flags,
                replacement: data.replacement,
            };
            await updateFormatter(editingFormatterId, payload);
            setEditingFormatterId(null);
            editForm.reset();
        } catch (e: any) {
            setError(e.message || "An error occurred while updating the formatter.");
        }
    };
    
    const handleDeleteFormatter = async (formatterId: string) => {
        setError(null);
        try {
            await removeFormatter(formatterId);
        } catch (e: any) {
            setError(e.message || "An error occurred while deleting the formatter.");
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Manage Custom Formatters</DialogTitle>
                    <DialogDescription>
                        Add, edit, or delete your custom regex-based formatters.
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <Alert variant="destructive" className="my-4">
                        <Terminal className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-2 gap-6 py-2">
                    {/* Add New Formatter Section */}
                    <div className="space-y-4">
                        <h4 className="text-lg font-medium">Add New Formatter</h4>
                        <Form {...addForm}>
                            <form onSubmit={addForm.handleSubmit(handleAddFormatter)} className="space-y-4 p-4 border rounded-lg">
                                <FormField control={addForm.control} name="name" render={({ field }) => (
                                    <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} placeholder="e.g., Trim Whitespace" /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={addForm.control} name="pattern" render={({ field }) => (
                                    <FormItem><FormLabel>Regex Pattern</FormLabel><FormControl><Textarea {...field} placeholder="^\\s+|\\s+$" rows={2} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={addForm.control} name="replacement" render={({ field }) => (
                                    <FormItem><FormLabel>Replacement (Optional)</FormLabel><FormControl><Input {...field} placeholder="Leave empty for validation" /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={addForm.control} name="flags" render={({ field }) => (
                                    <FormItem><FormLabel>Flags (Optional)</FormLabel><FormControl><Input {...field} placeholder="e.g., g, i, gi" /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <Button type="submit" disabled={loading} className="w-full">
                                    {addForm.formState.isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                                    Add Formatter
                                </Button>
                            </form>
                        </Form>
                    </div>

                    {/* Existing Formatters Section */}
                    <div className="space-y-4">
                        <h4 className="text-lg font-medium">Your Custom Formatters</h4>
                        <ScrollArea className="h-[400px] p-1 border rounded-lg">
                            {sortedFormatters.length === 0 ? (
                                <p className="text-sm text-muted-foreground p-4 text-center">No custom formatters defined yet.</p>
                            ) : (
                                <div className="space-y-2 p-3">
                                {sortedFormatters.map((formatter) => (
                                    <div key={formatter.id} className="p-3 border rounded-md">
                                        {editingFormatterId === formatter.id ? (
                                            <Form {...editForm}>
                                                <form onSubmit={editForm.handleSubmit(handleSaveEdit)} className="space-y-3">
                                                    <FormField control={editForm.control} name="name" render={({ field }) => (<FormItem><FormLabel className="text-xs">Name</FormLabel><FormControl><Input {...field} className="h-8" /></FormControl><FormMessage /></FormItem>)}/>
                                                    <FormField control={editForm.control} name="pattern" render={({ field }) => (<FormItem><FormLabel className="text-xs">Pattern</FormLabel><FormControl><Textarea {...field} rows={2} /></FormControl><FormMessage /></FormItem>)}/>
                                                    <FormField control={editForm.control} name="replacement" render={({ field }) => (<FormItem><FormLabel className="text-xs">Replacement</FormLabel><FormControl><Input {...field} className="h-8" /></FormControl><FormMessage /></FormItem>)}/>
                                                    <FormField control={editForm.control} name="flags" render={({ field }) => (<FormItem><FormLabel className="text-xs">Flags</FormLabel><FormControl><Input {...field} className="h-8" /></FormControl><FormMessage /></FormItem>)}/>
                                                    <div className="flex items-center space-x-2 pt-2">
                                                        <Button type="submit" size="sm" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save</Button>
                                                        <Button onClick={() => setEditingFormatterId(null)} size="sm" variant="ghost" disabled={loading}><X className="h-4 w-4 mr-1" />Cancel</Button>
                                                    </div>
                                                </form>
                                            </Form>
                                        ) : (
                                            <div className="flex items-start justify-between">
                                                <div className="flex-grow">
                                                    <p className="text-sm font-medium flex items-center"><Wand2 className="h-4 w-4 mr-2 text-purple-500" />{formatter.name}</p>
                                                    <p className="text-xs text-muted-foreground font-mono truncate" title={formatter.pattern}>/{formatter.pattern}/{formatter.flags}</p>
                                                </div>
                                                <div className="flex items-center space-x-1 shrink-0">
                                                    <Button onClick={() => handleStartEdit(formatter)} size="icon" variant="ghost" className="h-7 w-7" disabled={loading}><Edit3 className="h-4 w-4" /></Button>
                                                    <Button onClick={() => handleDeleteFormatter(formatter.id)} size="icon" variant="ghost" className="h-7 w-7" disabled={loading}><Trash className="h-4 w-4 text-red-500" /></Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={loading}>Close</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
