import React, { useEffect, useState, useCallback, useMemo, lazy, Suspense } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { sendToContentScript } from '@/lib/messaging';

// --- Local Component Imports ---
import TabContainer from '../TabContainer';
import NewEmailButton from '@/components/buttons/NewEmailButton';
import TemplateButton from '@/components/buttons/TemplateButton';
import { TemplateDropdownSearch } from '@/components/TemplateDropdownSearch';
import NotificationArea, { type DisplayNotification } from '@/components/NotificationArea';

// Lazy load the heavy TipTap editor
const MinimalTiptapEditor = lazy(() => import('@/components/minimal-tiptap').then(module => ({ default: module.MinimalTiptapEditor })));

// --- Shadcn/ui Imports ---
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button as UiButton } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

// --- Custom Hooks & Context ---
import { useData } from '@/contexts/DataContext';
import { useTemplates } from '@/hooks/useTemplates';
import { useButtons } from '@/hooks/useButtons';

// --- Types and Libraries ---
import type { AppButton } from '@/types/buttons';
import type { AppVariable } from '@/types/variables';
import { ConditionOperator, type NotificationCondition } from '@/types/notifications';
import { generateHeaderImage } from '@/lib/imageGenerator';
import type { AppTemplate } from '@/hooks/useTemplates';
import { Analytics } from '@/lib/analytics';

// --- Constants ---
const EDITOR_SKELETON_CONTENT = `<p><span class="inline-block h-4 w-3/4 rounded-md bg-muted animate-pulse">&nbsp;</span></p>`;
const SLOT_REGEX = /\{\{SLOT:(\w+)\}\}/g;

// --- Helper Functions ---
const resolveVariablesInString = (text: string, allVariables: AppVariable[], resolvedValues: Map<string, any>): string => {
    if (!text) return "";
    let content = text;
    for (const variable of allVariables) {
        const placeholderRegex = new RegExp(`\\{\\{${variable.name}\\}\\}`, 'g');
        if (!variable.isEnabled || !content.match(placeholderRegex)) continue;
        const resolved = resolvedValues.get(variable.id);
        if (resolved === undefined || resolved === null) continue;
        const valueToReplace = (typeof resolved === 'object' && resolved.value !== undefined) ? String(resolved.value) : String(resolved);
        content = content.replace(placeholderRegex, valueToReplace);
    }
    return content;
};
const checkCondition = (resolvedValue: any, condition: NotificationCondition): boolean => {
    const valueToCheck = (condition.property === 'value' || !condition.property) ? (resolvedValue?.value ?? resolvedValue) : resolvedValue?.[condition.property];
    if (typeof valueToCheck === 'boolean') {
        if (condition.operator === ConditionOperator.EQUALS) return valueToCheck === true;
        if (condition.operator === ConditionOperator.NOT_EQUALS) return valueToCheck === false;
    }
    switch (condition.operator) {
        case ConditionOperator.EQUALS: return String(valueToCheck) === String(condition.value);
        case ConditionOperator.NOT_EQUALS: return String(valueToCheck) !== String(condition.value);
        case ConditionOperator.CONTAINS: return String(valueToCheck).includes(String(condition.value));
        case ConditionOperator.DOES_NOT_CONTAIN: return !String(valueToCheck).includes(String(condition.value));
        case ConditionOperator.IS_EMPTY: return valueToCheck === null || valueToCheck === undefined || valueToCheck === '';
        case ConditionOperator.IS_NOT_EMPTY: return valueToCheck !== null && valueToCheck !== undefined && valueToCheck !== '';
        default: return false;
    }
};

// --- Component Interfaces ---
interface EmailLayoutButton { id: string; name: string; appButton: AppButton; }
interface EmailLayoutButtonCategory { category: string; buttons: EmailLayoutButton[]; }
interface EmailLayoutProps {
    allowMultipleChoices?: boolean;
    buttons?: EmailLayoutButtonCategory[];
    tabName: string;
    baseTemplate?: string;
    children?: React.ReactNode;
}

// --- The Component ---
const EmailLayout: React.FC<EmailLayoutProps> = ({
    allowMultipleChoices = true,
    buttons,
    tabName,
    baseTemplate,
    children,
}) => {
    const {
        resolvedVariables, allVariables, preferences, rules, isLoading, processingError
    } = useData();

    const { getTemplateById, loading: templatesLoading } = useTemplates();
    const { getChildButtons } = useButtons();

    // State for multi-choice mode
    const [layoutHtml, setLayoutHtml] = useState<string>("");
    const [slottedContents, setSlottedContents] = useState<Record<string, { buttonId: string, content: string }[]>>({});
    const [appendedContents, setAppendedContents] = useState<Record<string, string>>({});
    
    // State for single-choice mode (internal tab)
    const [singleChoiceButtonId, setSingleChoiceButtonId] = useState<string | null>(null);

    const [finalContent, setFinalContent] = useState({ subject: '', body: '' });
    const [displayRecipients, setDisplayRecipients] = useState({ to: '', cc: '', bcc: '' });
    const [displayNotifications, setDisplayNotifications] = useState<DisplayNotification[]>([]);
    const [editorKey, setEditorKey] = useState(Date.now());

    const activeBaseTemplate = useMemo(() => {
        if (!baseTemplate) return null;
        return getTemplateById(baseTemplate);
    }, [baseTemplate, getTemplateById]);

    const isBaseTemplateLayout = useMemo(() => {
        return activeBaseTemplate?.htmlContent ? /\{\{SLOT:\w+\}\}/.test(activeBaseTemplate.htmlContent) : false;
    }, [activeBaseTemplate]);

    // Effect to reset state when the tab changes
    useEffect(() => {
        // Don't set layout HTML until templates are loaded
        if (templatesLoading) return;

        setLayoutHtml(activeBaseTemplate?.htmlContent || "<p></p>");
        setSlottedContents({});
        setAppendedContents({});
        setSingleChoiceButtonId(null);
    }, [tabName, activeBaseTemplate, templatesLoading]);

    // Main assembly useEffect
    useEffect(() => {
        if (isLoading || templatesLoading) return;

        const assembleView = async () => {
            let finalSubject = '';
            let finalBody = '';
            let headerHtml = '';
            let recipientDetails = { to: '', cc: '', bcc: '' };

            if (allowMultipleChoices) {
                const rawSubject = preferences?.email_subject || '';
                finalSubject = resolveVariablesInString(rawSubject, allVariables, resolvedVariables);
                
                if (preferences?.email_header_enabled && preferences.email_header_url) {
                    const topText = resolveVariablesInString(preferences.email_header_text_top || '', allVariables, resolvedVariables);
                    const bottomText = resolveVariablesInString(preferences.email_header_text_bottom || '', allVariables, resolvedVariables);
                    headerHtml = `<img src="${await generateHeaderImage({ baseImageUrl: preferences.email_header_url, topText, bottomText })}" alt="Email Header" /><p></p>`;
                }
                
                recipientDetails.to = resolvedVariables.get('contact.email') || 'N/A';
                
                let bodyHtml = layoutHtml;
                if (isBaseTemplateLayout) {
                    Object.entries(slottedContents).forEach(([slotId, contentArray]) => {
                        const combinedContent = contentArray.map(item => item.content).join('');
                        const slotRegex = new RegExp(`\\{\\{SLOT:${slotId}\\}\\}`, 'g');
                        bodyHtml = bodyHtml.replace(slotRegex, combinedContent);
                    });
                }
                bodyHtml = bodyHtml.replace(SLOT_REGEX, '');
                Object.values(appendedContents).forEach(content => { bodyHtml += content; });
                finalBody = resolveVariablesInString(headerHtml + bodyHtml, allVariables, resolvedVariables);

            } else {
                const selectedButton = buttons?.flatMap(c => c.buttons).find(b => b.id === singleChoiceButtonId)?.appButton;
                const selectedTemplate = getTemplateById(selectedButton?.currentTemplateId);
                
                const rawSubject = selectedTemplate?.internalEmailDetails?.subject || '';
                finalSubject = resolveVariablesInString(rawSubject, allVariables, resolvedVariables);
                
                recipientDetails.to = selectedTemplate?.internalEmailDetails?.to || '';
                recipientDetails.cc = selectedTemplate?.internalEmailDetails?.cc || '';
                recipientDetails.bcc = selectedTemplate?.internalEmailDetails?.bcc || '';

                const rawBody = selectedTemplate?.htmlContent || '';
                finalBody = resolveVariablesInString(rawBody, allVariables, resolvedVariables);
            }

            setFinalContent({ subject: finalSubject, body: finalBody });
            setDisplayRecipients(recipientDetails);
            setEditorKey(Date.now());
        };

        assembleView();
    }, [
        resolvedVariables, allVariables, preferences, rules, layoutHtml,
        slottedContents, appendedContents, isLoading, templatesLoading, isBaseTemplateLayout,
        allowMultipleChoices, singleChoiceButtonId, getTemplateById, buttons
    ]);

    const handleToggleTemplateAction = useCallback((button: AppButton) => {
        const partialTemplate = getTemplateById(button.currentTemplateId);
        if (!partialTemplate?.htmlContent) {
            console.warn(`Button "${button.currentName}" was clicked, but it has no template assigned.`);
            return;
        }

        // Track button click and template usage
        Analytics.trackButtonClick(button.currentName, button.buttonId);
        Analytics.trackTemplateUsage(partialTemplate.name, partialTemplate.templateId);

        const contentToInsert = `<br>${partialTemplate.htmlContent}<br>`;
        const targetSlotInfo = partialTemplate.defaultTargetSlot;
        const [targetLayoutId, targetSlotId] = targetSlotInfo?.split('::') || [null, null];
        const conditionMet = isBaseTemplateLayout && targetLayoutId && targetSlotId && targetLayoutId === activeBaseTemplate?.templateId;

        if (conditionMet) {
            setSlottedContents(prev => {
                const newSlots = { ...prev };
                const currentSlotArray = newSlots[targetSlotId] || [];
                const existingIndex = currentSlotArray.findIndex(item => item.buttonId === button.buttonId);

                if (allowMultipleChoices) {
                    if (existingIndex > -1) {
                        newSlots[targetSlotId] = currentSlotArray.filter(item => item.buttonId !== button.buttonId);
                    } else {
                        newSlots[targetSlotId] = [...currentSlotArray, { buttonId: button.buttonId, content: contentToInsert }];
                    }
                } else {
                    if (existingIndex > -1) {
                        delete newSlots[targetSlotId];
                    } else {
                        newSlots[targetSlotId] = [{ buttonId: button.buttonId, content: contentToInsert }];
                    }
                }
                
                if (newSlots[targetSlotId]?.length === 0) {
                    delete newSlots[targetSlotId];
                }

                return newSlots;
            });
        } else {
            setAppendedContents(prev => {
                const newAppended = { ...prev };
                const contentWrapper = `<div data-block-id="${button.buttonId}">${contentToInsert}</div>`;
                if (newAppended[button.buttonId]) {
                    delete newAppended[button.buttonId];
                } else {
                    newAppended[button.buttonId] = contentWrapper;
                }
                return newAppended;
            });
        }
    }, [getTemplateById, activeBaseTemplate, isBaseTemplateLayout, allowMultipleChoices]);

    if (processingError) { return <div className="p-4 text-red-500">Error: {processingError}</div> }

    return (
        <TabContainer>
            <NotificationArea notifications={displayNotifications} onRemove={(id) => setDisplayNotifications(p => p.filter(n => n.id !== id))} />
            <div className="grid grid-cols-10">
                <div className="col-span-3 p-3 space-y-4">
                    {(isLoading || templatesLoading) ? ( <>{/* Skeleton UI */}</> ) : (
                        <>
                            <NewEmailButton emailAddress={displayRecipients.to || resolvedVariables.get('contact.email')} />
                            <Separator className="my-4" />
                            {allowMultipleChoices ? (
                                buttons?.map((categoryGroup) => (
                                    <div key={categoryGroup.category} className="mb-4 px-1">
                                        <h4 className="text-md font-semibold mb-2 px-2">{categoryGroup.category}</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {categoryGroup.buttons.map((buttonItem) => {
                                                const { appButton } = buttonItem;
                                                const childButtons = getChildButtons(appButton.buttonId);
                                                
                                                if (appButton.currentButtonType === 'group' && childButtons.length > 0) {
                                                    return (
                                                        <DropdownMenu key={appButton.buttonId}>
                                                            <DropdownMenuTrigger asChild><UiButton variant="secondary">{appButton.currentName} <ChevronDown className="ml-1 h-4 w-4 shrink-0" /></UiButton></DropdownMenuTrigger>
                                                            <DropdownMenuContent>{childButtons.map(child => {
                                                                const childPartial = getTemplateById(child.currentTemplateId);
                                                                let isChildActive = false;
                                                                if (childPartial) {
                                                                    const [childTargetLayout, childTargetSlot] = childPartial.defaultTargetSlot?.split('::') || [null, null];
                                                                    isChildActive = !!appendedContents[child.buttonId];
                                                                    if (!isChildActive && isBaseTemplateLayout && childTargetLayout === activeBaseTemplate?.templateId && childTargetSlot) {
                                                                        const slotArray = slottedContents[childTargetSlot] || [];
                                                                        isChildActive = slotArray.some(item => item.buttonId === child.buttonId);
                                                                    }
                                                                }
                                                                
                                                                return (<DropdownMenuItem key={child.buttonId} onSelect={() => handleToggleTemplateAction(child)} className={isChildActive ? 'bg-secondary' : ''}><span className="flex-grow">{child.currentName}</span>{isChildActive && <Check className="ml-2 h-4 w-4" />}</DropdownMenuItem>)
                                                            })}</DropdownMenuContent>
                                                        </DropdownMenu>
                                                    );
                                                } else if (appButton.currentButtonType === 'action' && !appButton.parentId) {
                                                    const partialTemplate = getTemplateById(appButton.currentTemplateId);
                                                    let isButtonActive = false;
                                                    if (partialTemplate) {
                                                        const [targetLayoutId, targetSlotId] = partialTemplate.defaultTargetSlot?.split('::') || [null, null];
                                                        isButtonActive = !!appendedContents[appButton.buttonId];
                                                        if (!isButtonActive && isBaseTemplateLayout && targetLayoutId === activeBaseTemplate?.templateId && targetSlotId) {
                                                            const slotArray = slottedContents[targetSlotId] || [];
                                                            isButtonActive = slotArray.some(item => item.buttonId === appButton.buttonId);
                                                        }
                                                    }
                                                    return (<div key={appButton.buttonId}><TemplateButton appButton={appButton} onClick={() => handleToggleTemplateAction(appButton)} isActive={isButtonActive} className="w-full text-sm"/></div>);
                                                }
                                                return null;
                                            })}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <TemplateDropdownSearch 
                                    buttonData={buttons || []} 
                                    selectedValueId={singleChoiceButtonId}
                                    onButtonSelect={setSingleChoiceButtonId} 
                                />
                            )}
                            {children}
                        </>
                    )}
                </div>
                <div className="col-span-7 flex flex-col">
                    <div className="flex-shrink-0 mb-2">
                        <Table>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="w-[80px] font-medium">To:</TableCell>
                                    <TableCell>{(isLoading || templatesLoading) ? <Skeleton className="h-5 w-48" /> : <Badge variant="secondary">{displayRecipients.to || 'N/A'}</Badge>}</TableCell>
                                </TableRow>
                                {displayRecipients.cc && (
                                    <TableRow>
                                        <TableCell className="font-medium">CC:</TableCell>
                                        <TableCell>{(isLoading || templatesLoading) ? <Skeleton className="h-5 w-48" /> : <Badge variant="secondary">{displayRecipients.cc}</Badge>}</TableCell>
                                    </TableRow>
                                )}
                                {displayRecipients.bcc && (
                                    <TableRow>
                                        <TableCell className="font-medium">BCC:</TableCell>
                                        <TableCell>{(isLoading || templatesLoading) ? <Skeleton className="h-5 w-48" /> : <Badge variant="secondary">{displayRecipients.bcc}</Badge>}</TableCell>
                                    </TableRow>
                                )}
                                <TableRow>
                                    <TableCell className="font-medium">Subject:</TableCell>
                                    <TableCell>{(isLoading || templatesLoading) ? <Skeleton className="h-5 w-3/4" /> : finalContent.subject}</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                    <div className="flex-grow border rounded-md overflow-hidden min-h-[400px]">
                        <Suspense fallback={
                            <div className="w-full h-full flex items-center justify-center bg-muted/10">
                                <div className="space-y-3 w-full p-4">
                                    <Skeleton className="h-8 w-full" />
                                    <Skeleton className="h-32 w-full" />
                                    <Skeleton className="h-32 w-full" />
                                </div>
                            </div>
                        }>
                            <MinimalTiptapEditor key={editorKey} value={(isLoading || templatesLoading) ? EDITOR_SKELETON_CONTENT : finalContent.body} editable={!(isLoading || templatesLoading)} output="html" className="w-full h-full flex flex-col" />
                        </Suspense>
                    </div>
                </div>
            </div>
        </TabContainer>
    );
};

export default EmailLayout;
