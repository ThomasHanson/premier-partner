import React, { useState, useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { TooltipProvider } from "@/components/ui/tooltip";
import { Loader2, FileWarning, Blocks, Puzzle } from 'lucide-react';
import type { AppTemplate, UserStoredTemplateConfig } from '@/hooks/useTemplates';
import { useTemplates } from '@/hooks/useTemplates';
import { MinimalTiptapEditor } from '@/components/minimal-tiptap';

const SLOT_REGEX = /\{\{SLOT:(\w+)\}\}/g;

const editTemplateFormSchema = z.object({
    name: z.string().min(2, { message: "Template name must be at least 2 characters." }),
    description: z.string().optional(),
    htmlContent: z.string().min(1, { message: "Template content cannot be empty." }),
    defaultTargetSlot: z.string().optional(),
    subject: z.string().optional(),
    to: z.string().optional(),
    cc: z.string().optional(),
    bcc: z.string().optional(),
});

type EditTemplateFormValues = z.infer<typeof editTemplateFormSchema>;

interface EditTemplateModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    template: AppTemplate | null;
}

const EditTemplateModal: React.FC<EditTemplateModalProps> = ({ isOpen, onOpenChange, template }) => {
    const { allTemplates, updateUserTemplate } = useTemplates();
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const availableSlots = useMemo(() => {
        const slots: { layoutName: string; value: string; slotName: string }[] = [];
        if (!allTemplates) return slots;
        for (const t of allTemplates) {
            if (t.htmlContent) {
                const matches = [...t.htmlContent.matchAll(SLOT_REGEX)];
                if (matches.length > 0) {
                    matches.forEach(match => {
                        const slotId = match[1];
                        slots.push({
                            layoutName: t.name,
                            value: `${t.templateId}::${slotId}`,
                            slotName: slotId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        });
                    });
                }
            }
        }
        return slots;
    }, [allTemplates]);

    const form = useForm<EditTemplateFormValues>({
        resolver: zodResolver(editTemplateFormSchema),
    });

    useEffect(() => {
        if (isOpen && template) {
            form.reset({
                name: template.userOverriddenName || template.name,
                description: template.userOverriddenDescription || template.description || "",
                htmlContent: template.htmlContent || "",
                defaultTargetSlot: template.defaultTargetSlot || "",
                subject: template.internalEmailDetails?.subject || "",
                to: template.internalEmailDetails?.to || "",
                cc: template.internalEmailDetails?.cc || "",
                bcc: template.internalEmailDetails?.bcc || "",
            });
            form.clearErrors();
            setFormError(null);
        }
    }, [isOpen, template, form]);

    const onSubmit = async (data: EditTemplateFormValues) => {
        if (!template) { setFormError("Cannot save: The original template is missing."); return; }
        
        if (template.isInternal) {
            let hasValidationError = false;
            if (!data.subject || data.subject.trim() === "") {
                form.setError("subject", { type: "manual", message: "Subject is required for internal emails." });
                hasValidationError = true;
            }
            if (!data.to || data.to.trim() === "") {
                form.setError("to", { type: "manual", message: "Recipient (To) is required for internal emails." });
                hasValidationError = true;
            }
            if (hasValidationError) return;
        }

        setIsSubmitting(true);
        setFormError(null);

        const payload: UserStoredTemplateConfig = {
            templateId: template.templateId,
            isBundled: !template.isUserDefined,
            isEnabled: template.isEnabled,
            defaultTargetSlot: data.defaultTargetSlot || undefined,
            isInternal: template.isInternal,
            internalEmailDetails: template.isInternal ? { subject: data.subject, to: data.to, cc: data.cc, bcc: data.bcc } : undefined,
            ...(template.isUserDefined
                ? { name: data.name, description: data.description, htmlContent: data.htmlContent }
                : { name: template.name, description: template.description, userOverrides: { name: data.name, description: data.description } }),
        };

        try {
            await updateUserTemplate(payload);
            onOpenChange(false);
        } catch (error: any) {
            setFormError(error.message || "An unexpected error occurred while saving.");
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const isTemplateLayout = useMemo(() => template?.htmlContent ? /\{\{SLOT:\w+\}\}/.test(template.htmlContent) : false, [template]);
    const isCoreContentEditable = template?.isUserDefined ?? false;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && onOpenChange(open)}>
            <DialogContent className="sm:max-w-4xl h-[85vh] flex flex-col">
                <TooltipProvider>
                    <DialogHeader>
                        <DialogTitle>Edit Template: {template?.name}</DialogTitle>
                        <DialogDescription>Modify the properties, content, and slot targeting of this template.</DialogDescription>
                    </DialogHeader>

                    {formError && ( <Alert variant="destructive" className="my-2"><FileWarning className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{formError}</AlertDescription></Alert> )}
                    
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 flex-grow min-h-0 flex flex-col overflow-y-auto pr-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="template-name">Template Name*</Label>
                                <Input id="template-name" {...form.register("name")} disabled={!isCoreContentEditable} />
                                {form.formState.errors.name && <p className="text-xs text-red-500 mt-1">{form.formState.errors.name.message}</p>}
                            </div>
                            <div>
                                <Label htmlFor="template-description">Description</Label>
                                <Input id="template-description" {...form.register("description")} disabled={!isCoreContentEditable} />
                            </div>
                        </div>

                        {!isTemplateLayout && availableSlots.length > 0 && (
                             <div className="space-y-2 py-2">
                                 <Label htmlFor="target-slot-edit" className="flex items-center gap-2 font-semibold"><Puzzle className="h-5 w-5" /> Target Slot</Label>
                                 <Controller
                                     name="defaultTargetSlot"
                                     control={form.control}
                                     render={({ field }) => (
                                         <Select
                                             value={field.value || ''}
                                             onValueChange={(value) => {
                                                 // If user selects the 'none' item, reset field to empty string, otherwise use the selected value.
                                                 field.onChange(value === 'none' ? '' : value);
                                             }}
                                         >
                                             <SelectTrigger id="target-slot-edit"><SelectValue placeholder="None (Standalone Template)" /></SelectTrigger>
                                             <SelectContent>
                                                 {/* Use a non-empty string for the 'None' option to avoid the runtime error */}
                                                 <SelectItem value="none">None (Standalone)</SelectItem>
                                                 {availableSlots.map(slot => (
                                                     <SelectItem key={slot.value} value={slot.value}>{slot.layoutName} &gt; {slot.slotName}</SelectItem>
                                                 ))}
                                             </SelectContent>
                                         </Select>
                                     )}
                                 />
                             </div>
                        )}
                        
                        {isTemplateLayout && (
                             <div className="p-3 border rounded-md bg-muted/20 flex items-start gap-3 text-sm">
                                <Blocks className="h-5 w-5 text-blue-500 mt-0.5 shrink-0" />
                                <div><span className="font-semibold">This is a Layout Template.</span> It provides slots for other templates. You can add or remove slots by editing the content below.</div>
                             </div>
                        )}

                        {template?.isInternal && (
                             <div className="space-y-3 p-4 border rounded-md bg-muted/20">
                                 <h4 className="font-semibold">Internal Email Settings</h4>
                                 <p className="text-xs text-muted-foreground">
                                     When used, this template will pre-fill the subject and recipients.
                                 </p>
                                 <div>
                                     <Label htmlFor="subject">Subject*</Label>
                                     <Input id="subject" {...form.register("subject")} />
                                     {form.formState.errors.subject && <p className="text-xs text-red-500 mt-1">{form.formState.errors.subject.message}</p>}
                                 </div>
                                 <div>
                                     <Label htmlFor="to">To (Recipients)*</Label>
                                     <Input id="to" {...form.register("to")} placeholder="email1@example.com, email2@example.com" />
                                     {form.formState.errors.to && <p className="text-xs text-red-500 mt-1">{form.formState.errors.to.message}</p>}
                                 </div>
                                 <div>
                                     <Label htmlFor="cc">CC</Label>
                                     <Input id="cc" {...form.register("cc")} placeholder="Comma-separated emails" />
                                 </div>
                                 <div>
                                     <Label htmlFor="bcc">BCC</Label>
                                     <Input id="bcc" {...form.register("bcc")} placeholder="Comma-separated emails" />
                                 </div>
                             </div>
                        )}
                        
                        <div className="flex-grow min-h-0 flex flex-col">
                            <Label>Template Content*</Label>
                            <Controller name="htmlContent" control={form.control} render={({ field }) => (
                                <div className="flex-grow border rounded-md overflow-hidden bg-white dark:bg-background mt-1">
                                     <MinimalTiptapEditor value={field.value} onChange={field.onChange} output="html" className="w-full h-full flex flex-col" editorProps={{ attributes: { class: 'prose dark:prose-invert prose-sm sm:prose-base max-w-none p-4 focus:outline-none w-full h-full overflow-y-auto', }, }} editable={isCoreContentEditable} />
                                </div>
                            )} />
                            {form.formState.errors.htmlContent && <p className="text-xs text-red-500 mt-1">{form.formState.errors.htmlContent.message}</p>}
                        </div>

                        <DialogFooter className="pt-4 bg-background sticky bottom-0 -mx-6 px-6 -mb-6 pb-6 border-t">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
                            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Save Changes</Button>
                        </DialogFooter>
                    </form>
                </TooltipProvider>
            </DialogContent>
        </Dialog>
    );
};

export default EditTemplateModal;
