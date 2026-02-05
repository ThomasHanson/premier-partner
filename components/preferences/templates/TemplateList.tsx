import React, { useState, useMemo } from 'react';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Edit2, Trash2, Share, Users } from 'lucide-react';
import type { AppTemplate, UserStoredTemplateConfig } from '@/hooks/useTemplates';
import { useTemplates } from '@/hooks/useTemplates';
import EditTemplateModal from './EditTemplateModal';

// Define the InternalEmailDetails type locally to resolve any import errors.
interface InternalEmailDetails {
    to?: string;
    cc?: string;
    bcc?: string;
    subject?: string;
}

// --- New Recipient Display Component ---
interface RecipientDisplayProps {
    details: InternalEmailDetails;
}

const RecipientDisplay: React.FC<RecipientDisplayProps> = ({ details }) => {
    const allEmails = useMemo(() => {
        const to = details.to?.split(',').map(e => e.trim()).filter(Boolean) || [];
        const cc = details.cc?.split(',').map(e => e.trim()).filter(Boolean) || [];
        const bcc = details.bcc?.split(',').map(e => e.trim()).filter(Boolean) || [];
        return [...to, ...cc, ...bcc];
    }, [details]);

    const displayLimit = 5;
    const displayedEmails = allEmails.slice(0, displayLimit);
    const hiddenEmailCount = allEmails.length - displayedEmails.length;

    return (
        <TooltipProvider delayDuration={100}>
            <div className="flex flex-wrap gap-1 items-center">
                {displayedEmails.map((email, index) => (
                    <Badge key={index} variant="outline">{email}</Badge>
                ))}
                {hiddenEmailCount > 0 && (
                    <Tooltip>
                        <TooltipTrigger>
                            <Badge variant="outline">+{hiddenEmailCount} more</Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                            <div className="flex flex-col gap-1 p-2">
                                {allEmails.slice(displayLimit).map((email, index) => (
                                    <span key={index} className="text-xs">{email}</span>
                                ))}
                            </div>
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
        </TooltipProvider>
    );
};


// --- Main TemplateList Component ---
interface TemplateListProps {
    templates: AppTemplate[];
}

const TemplateList: React.FC<TemplateListProps> = ({ templates }) => {
    const { updateUserTemplate, removeUserDefinedTemplate } = useTemplates();

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<AppTemplate | null>(null);
    const [templateToDelete, setTemplateToDelete] = useState<AppTemplate | null>(null);

    const handleToggleEnable = async (template: AppTemplate, checked: boolean) => {
        // ✨ FIX: Construct the full UserStoredTemplateConfig object that the hook expects.
        // The hook requires one single argument, not two.
        const payload: UserStoredTemplateConfig = {
            templateId: template.templateId,
            isBundled: !template.isUserDefined,
            name: template.name,
            description: template.description,
            htmlContent: template.htmlContent,
            isInternal: template.isInternal,
            internalEmailDetails: template.internalEmailDetails,
            userOverrides: {
                name: template.userOverriddenName,
                description: template.userOverriddenDescription,
            },
            isEnabled: checked, // This is the only value being changed
        };
        
        try {
             // Now call the hook with the single, correctly-typed object.
            await updateUserTemplate(payload);
        } catch (error) {
            console.error("Failed to update template status:", error);
            // Optionally show an error to the user
        }
    };
    
    const handleEdit = (template: AppTemplate) => {
        setEditingTemplate(template);
        setIsEditModalOpen(true);
    };

    const handleDeleteClick = (template: AppTemplate) => {
        setTemplateToDelete(template);
    };

    const handleDeleteConfirm = async () => {
        if (!templateToDelete) return;
        try {
            await removeUserDefinedTemplate(templateToDelete.templateId);
        } catch (error) {
            console.error("Failed to delete template:", error);
        } finally {
            setTemplateToDelete(null);
        }
    };

    if (!templates || templates.length === 0) {
        return <p className="text-sm text-center p-4 text-muted-foreground">No templates found. Add one to get started!</p>;
    }

    return (
        <>
            <Table>
                <TableCaption>A list of your available templates.</TableCaption>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[250px]">Name</TableHead>
                        <TableHead className="w-[250px]">Description</TableHead>
                        <TableHead>Recipients</TableHead>
                        <TableHead className="w-[100px] text-center">Status</TableHead>
                        <TableHead className="text-right w-[120px]">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {templates.map((template) => (
                        <TableRow key={template.templateId}>
                            <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                    {template.userOverriddenName || template.name}
                                    {!template.isUserDefined && (
                                        <Badge variant="outline" className="text-xs h-5">
                                            Bundled
                                        </Badge>
                                    )}
                                    {template.userOverriddenName && template.userOverriddenName !== template.name && (
                                        <Badge variant="secondary" className="text-xs h-5">
                                            Custom
                                        </Badge>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                                {template.userOverriddenDescription || template.description}
                            </TableCell>
                            <TableCell>
                                {template.isInternal && template.internalEmailDetails ? (
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-1 mb-1">
                                            <Users className="h-3 w-3 text-blue-500" />
                                            <span className="text-xs font-medium text-muted-foreground">Internal</span>
                                        </div>
                                        <RecipientDisplay details={template.internalEmailDetails} />
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1.5">
                                        <Share className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                                        <span className="text-sm text-green-700 dark:text-green-300">External (Customer/Vendor)</span>
                                    </div>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="flex justify-center">
                                    <Switch
                                        checked={template.isEnabled}
                                        onCheckedChange={(checked) => handleToggleEnable(template, checked)}
                                        aria-label={`Enable template ${template.name}`}
                                    />
                                </div>
                            </TableCell>
                            <TableCell className="text-right space-x-2">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleEdit(template)}
                                    title={`Edit ${template.name}`}
                                >
                                    <Edit2 className="h-4 w-4" />
                                </Button>
                                {template.isUserDefined && (
                                    <Button
                                        variant="destructive"
                                        size="icon"
                                        onClick={() => handleDeleteClick(template)}
                                        title={`Delete ${template.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            <EditTemplateModal
                isOpen={isEditModalOpen}
                onOpenChange={setIsEditModalOpen}
                template={editingTemplate}
            />

            <AlertDialog open={!!templateToDelete} onOpenChange={(open) => !open && setTemplateToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the template <span className="font-semibold">"{templateToDelete?.userOverriddenName || templateToDelete?.name}"</span>.
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm}>Delete Template</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default TemplateList;
