import React, { useEffect, useState, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTemplates } from '@/hooks/useTemplates';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Puzzle, Terminal, Blocks, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type { InternalEmailDetails } from '@/config/templateRegistry';
import { MinimalTiptapEditor } from '@/components/minimal-tiptap';
import { TooltipProvider } from '@/components/ui/tooltip';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

const emailListRegex = /^$|^([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(,\s*[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})*$/;
const SLOT_REGEX = /\{\{SLOT:(\w+)\}\}/g;

// Define an enum for content source for type safety
const ContentSource = {
  EDITOR: 'editor',
  UPLOAD: 'upload',
};

// UPDATED SCHEMA: Handles conditional logic for editor vs. upload.
const addTemplateFormSchema = z.object({
    name: z.string().min(3, { message: "Template name must be at least 3 characters." }),
    description: z.string().optional(),
    contentSource: z.nativeEnum(ContentSource).default(ContentSource.EDITOR),
    htmlContent: z.string().optional(),
    htmlFile: z.instanceof(FileList).optional(),
    defaultTargetSlot: z.string().optional(),
    isInternal: z.boolean().default(false).optional(),
    subject: z.string().optional(),
    to: z.string().optional().refine(val => emailListRegex.test(val || ""), { message: "Please enter valid email(s), comma-separated." }),
    cc: z.string().optional().refine(val => emailListRegex.test(val || ""), { message: "Please enter valid CC email(s), comma-separated." }),
    bcc: z.string().optional().refine(val => emailListRegex.test(val || ""), { message: "Please enter valid BCC email(s), comma-separated." }),
}).superRefine((data, ctx) => {
    // Content validation
    if (data.contentSource === ContentSource.EDITOR && (!data.htmlContent || data.htmlContent.length < 15)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Template content must be at least a few characters.", path: ["htmlContent"] });
    }
    if (data.contentSource === ContentSource.UPLOAD && (!data.htmlFile || data.htmlFile.length === 0)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "An HTML file must be uploaded.", path: ["htmlFile"] });
    }
    // Internal email validation
    if (data.isInternal) {
        if (!data.subject || data.subject.trim() === "") { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Subject is required for internal emails.", path: ["subject"] }); }
        if (!data.to || data.to.trim() === "") { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "'To' field is required for internal emails.", path: ["to"] }); }
    }
});

type AddTemplateFormValues = z.infer<typeof addTemplateFormSchema>;

interface AddTemplateModalProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

const AddTemplateModal: React.FC<AddTemplateModalProps> = ({ isOpen, onOpenChange }) => {
    const { addUserUploadedTemplate, allTemplates } = useTemplates();
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [step, setStep] = useState(1); // State for the stepper

    const availableSlots = useMemo(() => {
        // ... (this logic is unchanged)
        const slots: { layoutName: string; value: string; slotName: string }[] = [];
        if (!allTemplates) return slots;
        for (const template of allTemplates) {
            if (template.htmlContent) {
                const matches = [...template.htmlContent.matchAll(SLOT_REGEX)];
                if (matches.length > 0) {
                    matches.forEach(match => {
                        const slotId = match[1];
                        slots.push({
                            layoutName: template.name,
                            value: `${template.templateId}::${slotId}`,
                            slotName: slotId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        });
                    });
                }
            }
        }
        return slots;
    }, [allTemplates]);

    const form = useForm<AddTemplateFormValues>({
        resolver: zodResolver(addTemplateFormSchema),
        defaultValues: {
            name: "",
            description: "",
            contentSource: ContentSource.EDITOR,
            htmlContent: "<p></p>",
            htmlFile: undefined,
            defaultTargetSlot: "",
            isInternal: false,
            subject: "",
            to: "",
            cc: "",
            bcc: "",
        },
    });

    const contentSourceValue = form.watch("contentSource");
    const isInternalValue = form.watch("isInternal");

    const processSubmit = async (data: AddTemplateFormValues) => {
        setFormError(null);
        setIsSubmitting(true);

        const internalEmailDetails: InternalEmailDetails | undefined = data.isInternal ? {
            subject: data.subject!, to: data.to!,
            cc: data.cc || undefined, bcc: data.bcc || undefined,
        } : undefined;

        try {
            await addUserUploadedTemplate({
                name: data.name,
                description: data.description || "",
                htmlContent: data.htmlContent || "", // Will be populated by file reader if needed
                defaultTargetSlot: data.defaultTargetSlot || undefined,
                isInternal: data.isInternal,
                internalEmailDetails,
            });
            form.reset();
            onOpenChange(false);
            setStep(1); // Reset to first step for next time
        } catch (error) {
            console.error("Failed to add template:", error);
            setFormError(error.message || "An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const onSubmit = async (data: AddTemplateFormValues) => {
        if (data.contentSource === ContentSource.UPLOAD && data.htmlFile?.[0]) {
            const file = data.htmlFile[0];
            const reader = new FileReader();
            reader.onload = (e) => {
                const fileContent = e.target?.result as string;
                processSubmit({ ...data, htmlContent: fileContent });
            };
            reader.onerror = () => {
                setFormError("Error reading the uploaded HTML file.");
                setIsSubmitting(false);
            };
            reader.readAsText(file);
        } else {
            processSubmit(data);
        }
    };

    const handleNextStep = async () => {
        // Trigger validation only for the fields in the first step
        const fieldsToValidate: ('name' | 'htmlContent' | 'htmlFile')[] = ['name'];
        if (contentSourceValue === ContentSource.EDITOR) {
            fieldsToValidate.push('htmlContent');
        } else {
            fieldsToValidate.push('htmlFile');
        }
        
        const isValid = await form.trigger(fieldsToValidate);
        if (isValid) {
            setStep(2);
        }
    };
    
    const handleOpenChange = (open: boolean) => {
        if (!isSubmitting) {
            onOpenChange(open);
            if (!open) {
                form.reset();
                setFormError(null);
                setStep(1);
            }
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-4xl h-[85vh] flex flex-col">
                <TooltipProvider>
                    <DialogHeader>
                        <DialogTitle>Add New Template (Step {step} of 2)</DialogTitle>
                        <DialogDescription>
                            {step === 1 ? 'First, provide the core details and content for your template.' : 'Now, configure optional settings for this template.'}
                        </DialogDescription>
                    </DialogHeader>
                    {formError && ( <Alert variant="destructive"><Terminal className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{formError}</AlertDescription></Alert> )}
                    
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 flex-grow min-h-0 flex flex-col overflow-y-auto pr-3">
                        {step === 1 && (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="name-add-template">Template Name*</Label>
                                        <Input id="name-add-template" {...form.register("name")} />
                                        {form.formState.errors.name && <p className="text-xs text-red-500 mt-1">{form.formState.errors.name.message}</p>}
                                    </div>
                                    <div>
                                        <Label htmlFor="description-add-template">Description (Optional)</Label>
                                        <Input id="description-add-template" {...form.register("description")} />
                                    </div>
                                </div>

                                <div>
                                    <Label>Content Source</Label>
                                    <Controller name="contentSource" control={form.control} render={({ field }) => (
                                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex items-center space-x-4 mt-2">
                                            <div className="flex items-center space-x-2"><RadioGroupItem value={ContentSource.EDITOR} id="r1" /><Label htmlFor="r1">Create with Editor</Label></div>
                                            <div className="flex items-center space-x-2"><RadioGroupItem value={ContentSource.UPLOAD} id="r2" /><Label htmlFor="r2">Upload HTML File</Label></div>
                                        </RadioGroup>
                                    )} />
                                </div>
                                
                                {contentSourceValue === ContentSource.EDITOR && (
                                    <div className="flex-grow min-h-0 flex flex-col">
                                        <Label>Template Content*</Label>
                                        <div className="p-3 border rounded-md bg-muted/20 flex items-start gap-3 text-sm my-2">
                                           <Blocks className="h-5 w-5 text-blue-500 mt-0.5 shrink-0" />
                                           <div><span className="font-semibold">Create a Layout:</span> To make this template a layout, add a placeholder like <code>{"{{SLOT:main_content}}"}</code> to the content below.</div>
                                        </div>
                                        <Controller name="htmlContent" control={form.control} render={({ field }) => (
                                            <div className="flex-grow border rounded-md overflow-hidden bg-white dark:bg-background mt-1 min-h-[200px]"><MinimalTiptapEditor value={field.value} onChange={field.onChange} output="html" className="w-full h-full flex flex-col" editable={true} /></div>
                                        )} />
                                        {form.formState.errors.htmlContent && <p className="text-xs text-red-500 mt-1">{form.formState.errors.htmlContent.message}</p>}
                                    </div>
                                )}

                                {contentSourceValue === ContentSource.UPLOAD && (
                                    <div>
                                        <Label htmlFor="htmlFile-add-template">HTML File*</Label>
                                        <Input id="htmlFile-add-template" type="file" accept=".html,text/html" {...form.register("htmlFile")} />
                                        {form.formState.errors.htmlFile && <p className="text-xs text-red-500 mt-1">{form.formState.errors.htmlFile.message as string}</p>}
                                    </div>
                                )}
                            </>
                        )}
                        
                        {step === 2 && (
                            <>
                                {availableSlots.length > 0 && (
                                    <div className="space-y-2 py-2">
                                        <Label htmlFor="target-slot" className="flex items-center gap-2 font-semibold"><Puzzle className="h-5 w-5" /> Target Slot (Optional)</Label>
                                        <Controller name="defaultTargetSlot" control={form.control} render={({ field }) => (
                                            <Select value={field.value || ''} onValueChange={(value) => field.onChange(value === 'none' ? '' : value)}>
                                                <SelectTrigger><SelectValue placeholder="None (Standalone Template)" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">None (Standalone)</SelectItem>
                                                    {availableSlots.map(slot => (<SelectItem key={slot.value} value={slot.value}>{slot.layoutName} &gt; {slot.slotName}</SelectItem>))}
                                                </SelectContent>
                                            </Select>
                                        )} />
                                    </div>
                                )}
                                
                                <div className="flex items-center space-x-2 py-2">
                                    <Controller name="isInternal" control={form.control} render={({ field }) => (<Switch id="isInternal-toggle" checked={field.value} onCheckedChange={field.onChange} />)} />
                                    <Label htmlFor="isInternal-toggle">This is an internal email template</Label>
                                </div>

                                {isInternalValue && (
                                     <div className="space-y-3 p-4 border rounded-md bg-muted/20">
                                         <h4 className="font-semibold">Internal Email Settings</h4>
                                         <div><Label htmlFor="subject-add-template">Subject*</Label><Input id="subject-add-template" {...form.register("subject")} />{form.formState.errors.subject && <p className="text-xs text-red-500 mt-1">{form.formState.errors.subject.message}</p>}</div>
                                         <div><Label htmlFor="to-add-template">To (Recipients)*</Label><Input id="to-add-template" placeholder="email1@example.com" {...form.register("to")} />{form.formState.errors.to && <p className="text-xs text-red-500 mt-1">{form.formState.errors.to.message}</p>}</div>
                                         <div><Label htmlFor="cc-add-template">CC (Optional)</Label><Input id="cc-add-template" placeholder="email3@example.com" {...form.register("cc")} />{form.formState.errors.cc && <p className="text-xs text-red-500 mt-1">{form.formState.errors.cc.message}</p>}</div>
                                         <div><Label htmlFor="bcc-add-template">BCC (Optional)</Label><Input id="bcc-add-template" placeholder="email4@example.com" {...form.register("bcc")} />{form.formState.errors.bcc && <p className="text-xs text-red-500 mt-1">{form.formState.errors.bcc.message}</p>}</div>
                                     </div>
                                )}
                            </>
                        )}

                        <DialogFooter className="pt-4 bg-background sticky bottom-0 -mx-6 px-6 -mb-6 pb-6 border-t">
                            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
                            {step === 1 && (<Button type="button" onClick={handleNextStep}>Next</Button>)}
                            {step === 2 && (<Button type="button" variant="secondary" onClick={() => setStep(1)}>Back</Button>)}
                            {step === 2 && (<Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Add Template</Button>)}
                        </DialogFooter>
                    </form>
                </TooltipProvider>
            </DialogContent>
        </Dialog>
    );
};

export default AddTemplateModal;
