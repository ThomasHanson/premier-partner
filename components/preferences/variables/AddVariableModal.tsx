import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Terminal, Wand2, ExternalLink, Variable, Settings2, HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useVariables } from '@/hooks/useVariables';
import { useFormatters } from '@/hooks/useFormatters';
import { BuiltInFormatter, type AppVariable, type VariableType } from '@/types/variables';
import { preferenceKeys as PREFERENCE_KEYS_FROM_HOOK } from '@/hooks/useUserPreferences';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from 'sonner';
import { MODAL_SIZES } from '@/lib/constants';

const addVariableFormSchema = z.object({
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

type AddVariableFormValues = z.infer<typeof addVariableFormSchema>;
interface AddVariableModalProps { isOpen: boolean; onOpenChange: (isOpen: boolean) => void; }

export const AddVariableModal: React.FC<AddVariableModalProps> = ({ isOpen, onOpenChange }) => {
    const { addVariable, allVariables } = useVariables();
    const { allFormatters } = useFormatters();
    const [formError, setFormError] = useState<string | null>(null);
    const [waitingForCrossTabSelection, setWaitingForCrossTabSelection] = useState(false);

    const sourceableVariables = allVariables.filter(v => v.type !== 'selector' || v.action === 'getText');
    const dependencySteps = allVariables.filter(v => v.type === 'selector');

    const form = useForm<AddVariableFormValues>({
        resolver: zodResolver(addVariableFormSchema),
        defaultValues: { name: "", description: "", type: "static", isEnabled: true, },
    });

    const selectedType = form.watch("type");
    const selectedFormatterType = form.watch("formatterConfigType");

    useEffect(() => {
        const isNotType = (type: VariableType) => selectedType !== type;
        if (isNotType('static')) form.setValue('staticValue', undefined);
        if (isNotType('selector')) { form.setValue('selector', undefined); form.setValue('action', undefined); }
        if (isNotType('preference')) form.setValue('preferenceKey', undefined);
        if (isNotType('formatted')) { form.setValue('sourceVariableId', undefined); form.setValue('formatterConfigType', undefined); form.setValue('formatterConfigKey', undefined); }
        if (selectedType === 'static') form.setValue('dependsOn', null);
    }, [selectedType, form]);

    useEffect(() => {
        form.setValue('formatterConfigKey', undefined);
    }, [selectedFormatterType, form]);

    // Listen for cross-tab element selection
    useEffect(() => {
        const handleMessage = (message: any) => {
            if (message.action === 'cross-tab-element-selected' && waitingForCrossTabSelection) {
                const element = message.element;
                if (element?.selector) {
                    form.setValue('selector', element.selector);
                    setWaitingForCrossTabSelection(false);
                    toast.success('Element selected from another tab!');
                    hideAllBadges();
                }
            }
        };

        chrome.runtime.onMessage.addListener(handleMessage);
        return () => {
            chrome.runtime.onMessage.removeListener(handleMessage);
        };
    }, [waitingForCrossTabSelection, form]);

    // Hide badges when modal closes or component unmounts
    useEffect(() => {
        if (!isOpen && waitingForCrossTabSelection) {
            hideAllBadges();
            setWaitingForCrossTabSelection(false);
        }
    }, [isOpen, waitingForCrossTabSelection]);

    const showAllBadges = async () => {
        try {
            const tabs = await chrome.tabs.query({ currentWindow: true });
            tabs.forEach(tab => {
                if (tab.id) {
                    chrome.tabs.sendMessage(tab.id, { name: "show-cross-tab-badge" }).catch(() => {});
                }
            });
        } catch (error) {
            console.error('Error showing badges:', error);
        }
    };

    const hideAllBadges = async () => {
        try {
            const tabs = await chrome.tabs.query({ currentWindow: true });
            tabs.forEach(tab => {
                if (tab.id) {
                    chrome.tabs.sendMessage(tab.id, { name: "hide-cross-tab-badge" }).catch(() => {});
                }
            });
        } catch (error) {
            console.error('Error hiding badges:', error);
        }
    };

    const startCrossTabPicking = async () => {
        setWaitingForCrossTabSelection(true);
        await showAllBadges();
        toast.info('Click the badge in any tab to select an element', { duration: 5000 });
    };

    const cancelCrossTabPicking = async () => {
        setWaitingForCrossTabSelection(false);
        await hideAllBadges();
        toast.info('Element selection cancelled');
    };

    const onSubmit = async (data: AddVariableFormValues) => {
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
            await addVariable(variablePayload);
            form.reset();
            onOpenChange(false);
        } catch (error) {
            console.error("Failed to add variable:", error);
            setFormError(error.message || "An unexpected error occurred.");
        }
    };

    const handleOpenChange = (open: boolean) => {
        if (!form.formState.isSubmitting) {
            onOpenChange(open);
            if (!open) {
                form.reset();
                setFormError(null);
                if (waitingForCrossTabSelection) {
                    hideAllBadges();
                    setWaitingForCrossTabSelection(false);
                }
            }
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className={MODAL_SIZES.LARGE}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Variable className="h-5 w-5 text-blue-600" />
                        Create New Variable
                    </DialogTitle>
                    <DialogDescription>
                        Define a static value, CSS selector action, user preference, or formatted variable to use throughout the application.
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
                                    <CardDescription>Name and describe your variable</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <FormField control={form.control} name="name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Variable Name*</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="MY_VARIABLE" className="font-mono" />
                                            </FormControl>
                                            <FormDescription>
                                                Use uppercase letters, numbers, and underscores (e.g., CUSTOMER_NAME)
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <FormField control={form.control} name="description" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description (Optional)</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} placeholder="Describe what this variable or step does..." rows={2} />
                                            </FormControl>
                                            <FormDescription>
                                                Helps you remember the variable's purpose
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </CardContent>
                            </Card>

                            {/* Variable Type & Configuration */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <Settings2 className="h-4 w-4" />
                                        Variable Type & Configuration
                                    </CardTitle>
                                    <CardDescription>Choose the type and configure how this variable gets its value</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <FormField control={form.control} name="type" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="flex items-center gap-2">
                                                Variable Type*
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                                    </TooltipTrigger>
                                                    <TooltipContent className="max-w-xs">
                                                        <p><strong>Static:</strong> Fixed value that doesn't change</p>
                                                        <p className="mt-1"><strong>CSS Selector:</strong> Extracts or interacts with page elements</p>
                                                        <p className="mt-1"><strong>Preference:</strong> Uses a user setting value</p>
                                                        <p className="mt-1"><strong>Formatted:</strong> Transforms another variable's value</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </FormLabel>
                                            <FormControl>
                                                <RadioGroup onValueChange={field.onChange} value={field.value} className="grid grid-cols-2 gap-3 mt-2">
                                                    <Label htmlFor="type-static-add" className="flex items-center space-x-2 rounded-lg border p-3 cursor-pointer hover:bg-accent">
                                                        <FormControl><RadioGroupItem value="static" id="type-static-add" /></FormControl>
                                                        <span className="text-sm font-medium">Static Value</span>
                                                    </Label>
                                                    <Label htmlFor="type-selector-add" className="flex items-center space-x-2 rounded-lg border p-3 cursor-pointer hover:bg-accent">
                                                        <FormControl><RadioGroupItem value="selector" id="type-selector-add" /></FormControl>
                                                        <span className="text-sm font-medium">CSS Selector</span>
                                                    </Label>
                                                    <Label htmlFor="type-preference-add" className="flex items-center space-x-2 rounded-lg border p-3 cursor-pointer hover:bg-accent">
                                                        <FormControl><RadioGroupItem value="preference" id="type-preference-add" /></FormControl>
                                                        <span className="text-sm font-medium">Preference</span>
                                                    </Label>
                                                    <Label htmlFor="type-formatted-add" className="flex items-center space-x-2 rounded-lg border p-3 cursor-pointer hover:bg-accent">
                                                        <FormControl><RadioGroupItem value="formatted" id="type-formatted-add" /></FormControl>
                                                        <span className="text-sm font-medium">Formatted</span>
                                                    </Label>
                                                </RadioGroup>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <Separator />

                                    {/* Static Type Configuration */}
                                    {selectedType === 'static' && (
                                        <FormField control={form.control} name="staticValue" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Static Value*</FormLabel>
                                                <FormControl>
                                                    <Textarea {...field} placeholder="Enter your fixed value here..." rows={3} />
                                                </FormControl>
                                                <FormDescription>
                                                    This value will be used every time the variable is referenced
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    )}

                                    {/* Selector Type Configuration */}
                                    {selectedType === 'selector' && (
                                        <div className="space-y-4">
                                            <FormField control={form.control} name="selector" render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>CSS Selector*</FormLabel>
                                                    <div className="space-y-2">
                                                        <FormControl>
                                                            <Input {...field} placeholder="e.g., #customer-name" className="font-mono text-sm" />
                                                        </FormControl>
                                                        <div className="flex gap-2">
                                                            {!waitingForCrossTabSelection ? (
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={startCrossTabPicking}
                                                                    className="w-full"
                                                                >
                                                                    <ExternalLink className="mr-2 h-4 w-4" />
                                                                    Pick from Another Tab
                                                                </Button>
                                                            ) : (
                                                                <div className="w-full space-y-2">
                                                                    <Alert className="bg-primary/10 border-primary py-2">
                                                                        <AlertDescription className="text-xs">
                                                                            <strong>Waiting for selection...</strong> Click the badge in any tab to select an element.
                                                                        </AlertDescription>
                                                                    </Alert>
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        size="sm"
                                                                        onClick={cancelCrossTabPicking}
                                                                        className="w-full"
                                                                    >
                                                                        Cancel Selection
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <FormDescription>
                                                        The CSS selector to target an element on the page
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )} />
                                            <FormField control={form.control} name="action" render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Action*</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select action..." />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="getText">Get Text - Extract text content</SelectItem>
                                                            <SelectItem value="click">Click - Click the element</SelectItem>
                                                            <SelectItem value="scrollIntoView">Scroll - Scroll element into view</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormDescription>
                                                        What to do with the selected element
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )} />
                                        </div>
                                    )}

                                    {/* Preference Type Configuration */}
                                    {selectedType === 'preference' && (
                                        <FormField control={form.control} name="preferenceKey" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Preference Key*</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a preference..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {(PREFERENCE_KEYS_FROM_HOOK as string[]).map(k => (
                                                            <SelectItem key={k} value={k}>{k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>
                                                    The user setting to use as this variable's value
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    )}

                                    {/* Formatted Type Configuration */}
                                    {selectedType === 'formatted' && (
                                        <div className="space-y-4 p-4 border bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Sparkles className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                                <h4 className="font-semibold text-purple-900 dark:text-purple-100">Formatting Configuration</h4>
                                            </div>
                                            <FormField control={form.control} name="sourceVariableId" render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Source Variable*</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select source variable..." />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {sourceableVariables.map(v => (
                                                                <SelectItem key={v.id} value={v.id}>{`{{${v.name}}}`}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormDescription>
                                                        The variable to transform
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )} />
                                            <FormField control={form.control} name="formatterConfigType" render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Formatter Type*</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select formatter type..." />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="built-in">Built-in Formatter</SelectItem>
                                                            <SelectItem value="user-defined">User-defined Formatter</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )} />
                                            {selectedFormatterType && (
                                                <FormField control={form.control} name="formatterConfigKey" render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Formatter*</FormLabel>
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select formatter..." />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {selectedFormatterType === 'built-in' && Object.values(BuiltInFormatter).map(f => (
                                                                    <SelectItem key={f} value={f}>{f.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>
                                                                ))}
                                                                {selectedFormatterType === 'user-defined' && allFormatters.map(f => (
                                                                    <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormDescription>
                                                            How to transform the source variable
                                                        </FormDescription>
                                                        <FormMessage />
                                                    </FormItem>
                                                )} />
                                            )}
                                        </div>
                                    )}

                                    {/* Dependency Configuration (for non-static types) */}
                                    {selectedType !== 'static' && (
                                        <>
                                            <Separator />
                                            <FormField control={form.control} name="dependsOn" render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Run After (Optional)</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value || 'none'}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="No dependency (runs first)" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="none">No dependency</SelectItem>
                                                            {dependencySteps.map(v => (
                                                                <SelectItem key={v.id} value={v.id}>{`{{${v.name}}}`}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormDescription>
                                                        Ensure this variable runs after another selector action completes
                                                    </FormDescription>
                                                    <FormMessage />
                                                </FormItem>
                                            )} />
                                        </>
                                    )}
                                </CardContent>
                            </Card>

                            <DialogFooter className="sticky bottom-0 bg-background pt-4 border-t">
                                <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={form.formState.isSubmitting}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Add Variable
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </TooltipProvider>
            </DialogContent>
        </Dialog>
    );
};
