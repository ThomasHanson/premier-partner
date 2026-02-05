import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Wand2 } from 'lucide-react';
import { useVariables } from '@/hooks/useVariables';
import { useFormatters } from '@/hooks/useFormatters';
import { BuiltInFormatter, type AppVariable, type VariableType } from '@/types/variables';
import { preferenceKeys as PREFERENCE_KEYS_FROM_HOOK } from '@/hooks/useUserPreferences';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const editVariableFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters.").regex(/^[A-Z0-9_]+$/, "Name must be uppercase alphanumeric and underscores (e.g., MY_VARIABLE)."),
  description: z.string().optional(),
  type: z.enum(['static', 'selector', 'preference', 'formatted'], { required_error: "Type is required." }),
  staticValue: z.string().optional(),
  selector: z.string().optional(),
  action: z.enum(['getText', 'click', 'scrollIntoView']).optional(),
  preferenceKey: z.string().optional(),
  sourceVariableId: z.string().optional(),
  dependsOn: z.string().nullable().optional(),
  isEnabled: z.boolean().default(true),
  formatterConfigType: z.enum(['built-in', 'user-defined']).optional(),
  formatterConfigKey: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.type === 'static' && (!data.staticValue || data.staticValue.trim() === "")) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Static Value is required for static type variables.", path: ["staticValue"] });}
    if (data.type === 'selector' && (!data.selector || data.selector.trim() === "")) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CSS Selector is required for selector type variables.", path: ["selector"] }); }
    if (data.type === 'selector' && !data.action) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Action is required for selector type variables.", path: ["action"] }); }
    if (data.type === 'preference' && !data.preferenceKey) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Preference Key is required for preference type variables.", path: ["preferenceKey"] }); }
    if (data.type === 'formatted' && !data.sourceVariableId) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A Source Variable is required for formatted type.", path: ["sourceVariableId"] }); }
    if (data.type === 'formatted' && !data.formatterConfigKey) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A Formatter is required for formatted type.", path: ["formatterConfigKey"] }); }
});

type EditVariableFormValues = z.infer<typeof editVariableFormSchema>;
interface EditVariableModalProps { isOpen: boolean; onOpenChange: (isOpen: boolean) => void; variable: AppVariable | null; }

export const EditVariableModal: React.FC<EditVariableModalProps> = ({ isOpen, onOpenChange, variable }) => {
    const { updateVariable, allVariables } = useVariables();
    const { allFormatters } = useFormatters();
    const [formError, setFormError] = useState<string | null>(null);

    const sourceableVariables = allVariables.filter(v => v.id !== variable?.id && (v.type !== 'selector' || v.action === 'getText'));
    const dependencySteps = allVariables.filter(v => v.id !== variable?.id && v.type === 'selector');

    const form = useForm<EditVariableFormValues>({ resolver: zodResolver(editVariableFormSchema) });

    useEffect(() => {
        if (variable && isOpen) {
            form.reset({
                name: variable.name,
                description: variable.description || "",
                type: variable.type,
                isEnabled: variable.isEnabled,
                staticValue: variable.staticValue || "",
                selector: variable.selector || "",
                action: variable.action,
                preferenceKey: variable.preferenceKey as string,
                sourceVariableId: variable.sourceVariableId,
                dependsOn: variable.dependsOn || 'none',
                formatterConfigType: variable.formatterConfig?.type,
                formatterConfigKey: variable.formatterConfig?.key,
            });
            setFormError(null);
        }
    }, [variable, isOpen, form]);

    const selectedType = form.watch("type");
    const selectedFormatterType = form.watch("formatterConfigType");

    const onSubmit = async (data: EditVariableFormValues) => {
        if (!variable) return;
        setFormError(null);
        try {
            const variablePayload: Omit<AppVariable, 'id' | 'lastModified'> = {
                name: data.name,
                description: data.description,
                type: data.type,
                isEnabled: data.isEnabled,
                dependsOn: data.dependsOn === 'none' ? null : data.dependsOn,
                staticValue: data.type === 'static' ? data.staticValue : undefined,
                selector: data.type === 'selector' ? data.selector : undefined,
                action: data.type === 'selector' ? data.action : undefined,
                preferenceKey: data.type === 'preference' ? data.preferenceKey as any : undefined,
                sourceVariableId: data.type === 'formatted' ? data.sourceVariableId : undefined,
                formatterConfig: data.type === 'formatted' && data.formatterConfigType && data.formatterConfigKey
                    ? { type: data.formatterConfigType, key: data.formatterConfigKey as any }
                    : undefined,
            };
            await updateVariable(variable.id, variablePayload);
            onOpenChange(false);
        } catch (error) {
            console.error("Failed to update variable:", error);
            setFormError(error.message || "An unexpected error occurred.");
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !form.formState.isSubmitting && onOpenChange(open)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit Variable: {variable?.name}</DialogTitle>
                    <DialogDescription>Modify the properties of this variable or action step.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-3">
                    {formError && (<Alert variant="destructive"><Terminal className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{formError}</AlertDescription></Alert>)}
                    <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="type" render={({ field }) => (<FormItem><FormLabel>Type</FormLabel><FormControl><RadioGroup onValueChange={field.onChange} value={field.value} className="grid grid-cols-2 gap-2 mt-1">
                        <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="static" /></FormControl><FormLabel>Static</FormLabel></FormItem>
                        <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="selector" /></FormControl><FormLabel>CSS Selector</FormLabel></FormItem>
                        <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="preference" /></FormControl><FormLabel>Preference</FormLabel></FormItem>
                        <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="formatted" /></FormControl><FormLabel>Formatted</FormLabel></FormItem>
                    </RadioGroup></FormControl><FormMessage /></FormItem>)} />

                    {selectedType === 'static' && <FormField control={form.control} name="staticValue" render={({ field }) => (<FormItem><FormLabel>Static Value</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />}
                    {selectedType === 'selector' && (<div className="space-y-4"><FormField control={form.control} name="selector" render={({ field }) => (<FormItem><FormLabel>CSS Selector</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="action" render={({ field }) => (<FormItem><FormLabel>Action</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="getText">Get Text</SelectItem><SelectItem value="click">Click</SelectItem><SelectItem value="scrollIntoView">Scroll</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} /></div>)}
                    {selectedType === 'preference' && <FormField control={form.control} name="preferenceKey" render={({ field }) => (<FormItem><FormLabel>Preference Key</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{(PREFERENCE_KEYS_FROM_HOOK as string[]).map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />}
                    
                    {selectedType === 'formatted' && (
                        <div className="space-y-4 p-4 border bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-2"><Wand2/><h4 className="font-semibold">Formatting</h4></div>
                            <FormField control={form.control} name="sourceVariableId" render={({ field }) => (<FormItem><FormLabel>Source Variable</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select source..."/></SelectTrigger></FormControl><SelectContent>{sourceableVariables.map(v=><SelectItem key={v.id} value={v.id}>{`{{${v.name}}}`}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="formatterConfigType" render={({ field }) => (<FormItem><FormLabel>Formatter Type</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select type..."/></SelectTrigger></FormControl><SelectContent><SelectItem value="built-in">Built-in</SelectItem><SelectItem value="user-defined">User-defined</SelectItem></SelectContent></Select></FormItem>)} />
                            {selectedFormatterType && <FormField control={form.control} name="formatterConfigKey" render={({ field }) => (<FormItem><FormLabel>Formatter</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select formatter..."/></SelectTrigger></FormControl><SelectContent>
                                {selectedFormatterType === 'built-in' && Object.values(BuiltInFormatter).map(f=><SelectItem key={f} value={f}>{f.replace(/-/g, ' ')}</SelectItem>)}
                                {selectedFormatterType === 'user-defined' && allFormatters.map(f=><SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                            </SelectContent></Select><FormMessage /></FormItem>)} />}
                        </div>
                    )}

                    {selectedType !== 'static' && (
                        <FormField control={form.control} name="dependsOn" render={({ field }) => (<FormItem><FormLabel>Run After (Dependency)</FormLabel><Select onValueChange={field.onChange} value={field.value || 'none'}><FormControl><SelectTrigger><SelectValue placeholder="No dependency" /></SelectTrigger></FormControl><SelectContent><SelectItem value="none">No dependency</SelectItem>{dependencySteps.map(v => (<SelectItem key={v.id} value={v.id}>{`{{${v.name}}}`}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)} />
                    )}
                    <FormField control={form.control} name="description" render={({ field }) => (<FormItem><FormLabel>Description (Optional)</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={form.formState.isSubmitting}>Cancel</Button>
                        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving..." : "Save Changes"}</Button>
                    </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
