import React, { useMemo, useState } from 'react';
import {
    Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Edit2, Trash2, Copy, Zap, Eye, MousePointerClick, ScanEye, Settings, Wand2, CornerDownRight, ChevronRight, ChevronDown, Link2, ArrowRight } from 'lucide-react';
import type { AppVariable } from '@/types/variables';
import { useVariables } from '@/hooks/useVariables';
import { useFormatters } from '@/hooks/useFormatters';
import { topologicalSort } from '@/lib/dependencyUtils';

interface VariableListProps {
    variables: AppVariable[];
    onEditVariable: (variable: AppVariable) => void;
}

const ActionIcon: React.FC<{action?: AppVariable['action']}> = ({ action }) => {
    if (!action) return <span title="No action"><Zap className="h-4 w-4 text-gray-400 inline-block mr-1"/></span>;
    const iconClass = "h-4 w-4 inline-block mr-1";
    switch(action) {
        case 'getText': return <span title="Get Text"><Eye className={`${iconClass} text-blue-500`}/></span>;
        case 'click': return <span title="Click"><MousePointerClick className={`${iconClass} text-green-500`}/></span>;
        case 'scrollIntoView': return <span title="Scroll"><ScanEye className={`${iconClass} text-purple-500`}/></span>;
        default: return <span title="Unknown Action"><Zap className={`${iconClass} text-gray-500`}/></span>;
    }
};

type SortedVariableItem = AppVariable & { indentLevel: number; childCount?: number };

// Helper component to render dependency chain with tooltips
const DependencyChain: React.FC<{
    variable: AppVariable;
    variables: AppVariable[];
    formatters: any[];
    variableNameMap: Map<string, string>;
    formatterNameMap: Map<string, string>;
}> = ({ variable, variables, formatters, variableNameMap, formatterNameMap }) => {
    const chain: { type: 'selector' | 'formatter' | 'dependency' | 'preference'; label: string; tooltip: string }[] = [];

    // Step 1: Selector/Static/Preference source
    if (variable.type === 'selector' && variable.selector) {
        const actionLabel = variable.action === 'getText' ? 'Get Text' :
                          variable.action === 'click' ? 'Click' :
                          variable.action === 'scrollIntoView' ? 'Scroll' : 'Action';
        chain.push({
            type: 'selector',
            label: actionLabel,
            tooltip: `Selector: ${variable.selector}`
        });
    } else if (variable.type === 'preference' && variable.preferenceKey) {
        chain.push({
            type: 'preference',
            label: 'Preference',
            tooltip: `Key: ${variable.preferenceKey}`
        });
    }

    // Step 2: Source variable (for formatted types)
    if (variable.type === 'formatted' && variable.sourceVariableId) {
        const sourceName = variableNameMap.get(variable.sourceVariableId);
        if (sourceName) {
            chain.push({
                type: 'dependency',
                label: `From: ${sourceName}`,
                tooltip: `Gets value from variable: {{${sourceName}}}`
            });
        }
    }

    // Step 3: Formatter
    if (variable.type === 'formatted' && variable.formatterConfig) {
        const formatterName = variable.formatterConfig.type === 'built-in'
            ? variable.formatterConfig.key
            : formatterNameMap.get(variable.formatterConfig.key) || 'Unknown';
        chain.push({
            type: 'formatter',
            label: `Format: ${formatterName}`,
            tooltip: `Applies formatter: ${formatterName}`
        });
    }

    // Step 4: Dependency
    if (variable.dependsOn) {
        const depName = variableNameMap.get(variable.dependsOn);
        if (depName) {
            chain.push({
                type: 'dependency',
                label: `Depends on: ${depName}`,
                tooltip: `Waits for variable: {{${depName}}} to execute first`
            });
        }
    }

    if (chain.length === 0) return <span className="text-muted-foreground">-</span>;

    return (
        <div className="flex flex-col gap-1">
            {chain.map((step, idx) => (
                <Tooltip key={idx}>
                    <TooltipTrigger asChild>
                        <div className="flex items-center gap-1 text-xs">
                            <ArrowRight className="h-3 w-3 text-muted-foreground" />
                            <span className={
                                step.type === 'selector' ? 'text-blue-600 dark:text-blue-400' :
                                step.type === 'formatter' ? 'text-purple-600 dark:text-purple-400' :
                                step.type === 'preference' ? 'text-sky-600 dark:text-sky-400' :
                                'text-orange-600 dark:text-orange-400'
                            }>
                                {step.label}
                            </span>
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{step.tooltip}</p>
                    </TooltipContent>
                </Tooltip>
            ))}
        </div>
    );
};

export const VariableList: React.FC<VariableListProps> = ({ variables, onEditVariable }) => {
    const { updateVariable, removeVariable } = useVariables();
    const { allFormatters } = useFormatters();
    const [expandedVariables, setExpandedVariables] = useState<Set<string>>(new Set());
    const [variableToDelete, setVariableToDelete] = useState<AppVariable | null>(null);

    const variableNameMap = useMemo(() => new Map(variables.map(v => [v.id, v.name])), [variables]);
    const formatterNameMap = useMemo(() => new Map(allFormatters.map(f => [f.id, f.name])), [allFormatters]);

    const sortedVariables = useMemo(() => {
        const sortedIds = topologicalSort(variables);
        const variableMap = new Map(variables.map(v => [v.id, v]));
        const idToChildren = new Map<string, string[]>();

        variables.forEach(v => {
            const parentId = v.dependsOn || (v.type === 'formatted' ? v.sourceVariableId : null);
            if(parentId) {
                if(!idToChildren.has(parentId)) idToChildren.set(parentId, []);
                idToChildren.get(parentId)!.push(v.id);
            }
        });

        const result: SortedVariableItem[] = [];
        const processed = new Set<string>();

        // Count total descendants (recursive)
        function countDescendants(id: string): number {
            const children = idToChildren.get(id) || [];
            let count = children.length;
            children.forEach(childId => {
                count += countDescendants(childId);
            });
            return count;
        }

        function addWithChildren(id: string, level: number) {
            if (processed.has(id)) return;
            const variable = variableMap.get(id);
            if (!variable) return;

            const childCount = countDescendants(id);
            result.push({ ...variable, indentLevel: level, childCount });
            processed.add(id);

            const children = idToChildren.get(id) || [];
            children.forEach(childId => addWithChildren(childId, level + 1));
        }

        sortedIds.forEach(id => {
            const parentId = variableMap.get(id)?.dependsOn || (variableMap.get(id)?.type === 'formatted' ? variableMap.get(id)?.sourceVariableId : null);
            if (!parentId || !variableMap.has(parentId)) {
                addWithChildren(id, 0);
            }
        });

        return result;
    }, [variables]);

    const handleToggleEnable = (variable: AppVariable, checked: boolean) => {
        updateVariable(variable.id, { isEnabled: checked });
    };

    const handleDeleteClick = (variable: AppVariable) => {
        setVariableToDelete(variable);
    };

    const handleDeleteConfirm = async () => {
        if (!variableToDelete) return;
        try {
            await removeVariable(variableToDelete.id);
        } catch (error) {
            console.error("Failed to delete variable:", error);
        } finally {
            setVariableToDelete(null);
        }
    };

    const copyToClipboard = (varName: string) => {
        const textToCopy = `{{${varName}}}`;
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
        document.body.removeChild(textArea);
    };

    const toggleExpanded = (variableId: string) => {
        setExpandedVariables(prev => {
            const newSet = new Set(prev);
            if (newSet.has(variableId)) {
                newSet.delete(variableId);
            } else {
                newSet.add(variableId);
            }
            return newSet;
        });
    };

    if (variables.length === 0) {
        return <p className="text-sm text-muted-foreground p-4 text-center">No variables defined yet.</p>;
    }

    // ✨ FIX: This function now treats ALL selectors as placeholders for display purposes.
    const isPlaceholder = (variable: AppVariable) => 
        variable.type === 'static' || 
        variable.type === 'preference' ||
        variable.type === 'formatted' ||
        variable.type === 'selector'; // Simplified this line

    // Filter variables to show based on expansion state
    const visibleVariables = useMemo(() => {
        const visible: SortedVariableItem[] = [];
        const shouldShow = (v: SortedVariableItem): boolean => {
            if (v.indentLevel === 0) return true;
            // Find parent and check if it's expanded
            const parent = sortedVariables.find(p => {
                const children = variables.filter(child => {
                    const parentId = child.dependsOn || (child.type === 'formatted' ? child.sourceVariableId : null);
                    return parentId === p.id;
                });
                return children.some(c => c.id === v.id);
            });
            return parent ? expandedVariables.has(parent.id) && shouldShow(parent) : false;
        };

        sortedVariables.forEach(v => {
            if (shouldShow(v)) {
                visible.push(v);
            }
        });
        return visible;
    }, [sortedVariables, expandedVariables, variables]);

    return (
        <TooltipProvider>
            <div className="overflow-x-auto">
                <Table>
                    <TableCaption>Defined variables and action steps. Click chevron to expand/collapse dependency tree.</TableCaption>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="min-w-[250px]">Name</TableHead>
                            <TableHead className="w-[120px]">Type</TableHead>
                            <TableHead className="min-w-[200px]">Configuration</TableHead>
                            <TableHead className="text-center w-[80px]">Enabled</TableHead>
                            <TableHead className="text-right w-[120px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                <TableBody>
                    {visibleVariables.map((variable) => {
                        const hasChildren = variable.childCount && variable.childCount > 0;
                        const isExpanded = expandedVariables.has(variable.id);

                        return (
                            <TableRow
                                key={variable.id}
                                className={!variable.isEnabled ? 'opacity-50' : ''}
                                style={{
                                    borderLeft: variable.indentLevel > 0 ? '3px solid hsl(var(--primary) / 0.3)' : undefined
                                }}
                            >
                                <TableCell style={{ paddingLeft: `${1 + variable.indentLevel * 1.5}rem` }}>
                                    <div className="flex items-center gap-2">
                                        {hasChildren && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-5 w-5 p-0"
                                                onClick={() => toggleExpanded(variable.id)}
                                            >
                                                {isExpanded ? (
                                                    <ChevronDown className="h-4 w-4" />
                                                ) : (
                                                    <ChevronRight className="h-4 w-4" />
                                                )}
                                            </Button>
                                        )}
                                        {!hasChildren && variable.indentLevel > 0 && (
                                            <div className="w-5 h-5 flex items-center justify-center">
                                                <div className="w-2 h-px bg-slate-300 dark:bg-slate-600" />
                                            </div>
                                        )}
                                        {variable.indentLevel > 0 && <CornerDownRight size={16} className="text-slate-400" />}
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <code className="font-mono text-sm">{`{{${variable.name}}}`}</code>
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(variable.name)} title={`Copy {{${variable.name}}}`}>
                                                    <Copy className="h-3 w-3" />
                                                </Button>
                                                {hasChildren && variable.childCount && variable.childCount > 0 && (
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                                                                <Link2 className="h-3 w-3 mr-1" />
                                                                {variable.childCount}
                                                            </Badge>
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            <p>{variable.childCount} dependent variable{variable.childCount > 1 ? 's' : ''}</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                )}
                                            </div>
                                            {variable.description && <p className="text-xs text-muted-foreground">{variable.description}</p>}
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1">
                                        {variable.type === 'selector' && <Eye className="h-4 w-4 text-blue-500" />}
                                        {variable.type === 'static' && <Zap className="h-4 w-4 text-gray-500" />}
                                        {variable.type === 'preference' && <Settings className="h-4 w-4 text-sky-500" />}
                                        {variable.type === 'formatted' && <Wand2 className="h-4 w-4 text-purple-500" />}
                                        <span className="text-sm">{variable.type.charAt(0).toUpperCase() + variable.type.slice(1)}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1 text-xs">
                                        {/* Static value */}
                                        {variable.type === 'static' && (
                                            <span className="font-mono text-muted-foreground truncate max-w-[300px]" title={variable.staticValue}>
                                                {variable.staticValue}
                                            </span>
                                        )}

                                        {/* Selector details */}
                                        {variable.type === 'selector' && (
                                            <span className="font-mono truncate max-w-[300px]" title={variable.selector}>{variable.selector}</span>
                                        )}

                                        {/* Preference key */}
                                        {variable.type === 'preference' && (
                                            <span className="font-mono text-muted-foreground">{variable.preferenceKey}</span>
                                        )}

                                        {/* Formatted: source variable */}
                                        {variable.type === 'formatted' && variable.sourceVariableId && (
                                            <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                                                <ArrowRight className="h-3 w-3" />
                                                <span>From: <code className="font-mono">{`{{${variableNameMap.get(variable.sourceVariableId)}}}`}</code></span>
                                            </div>
                                        )}

                                        {/* Formatted: formatter */}
                                        {variable.type === 'formatted' && variable.formatterConfig && (
                                            <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
                                                <Wand2 className="h-3 w-3" />
                                                <span>
                                                    {variable.formatterConfig.type === 'built-in'
                                                        ? variable.formatterConfig.key
                                                        : formatterNameMap.get(variable.formatterConfig.key) || 'Unknown'}
                                                </span>
                                            </div>
                                        )}

                                        {/* Dependency */}
                                        {variable.dependsOn && (
                                            <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                                <ArrowRight className="h-3 w-3" />
                                                <span>After: <code className="font-mono">{`{{${variableNameMap.get(variable.dependsOn)}}}`}</code></span>
                                            </div>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-center">
                                    <Switch checked={variable.isEnabled} onCheckedChange={(checked) => handleToggleEnable(variable, checked)} />
                                </TableCell>
                                <TableCell className="text-right space-x-1">
                                    <Button variant="outline" size="icon" onClick={() => onEditVariable(variable)}><Edit2 className="h-4 w-4" /></Button>
                                    <Button variant="destructive" size="icon" onClick={() => handleDeleteClick(variable)}><Trash2 className="h-4 w-4" /></Button>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
            </div>

            <AlertDialog open={!!variableToDelete} onOpenChange={(open) => !open && setVariableToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the variable <code className="font-mono font-semibold">{`{{${variableToDelete?.name}}}`}</code>.
                            {variableToDelete && sortedVariables.find(v => v.id === variableToDelete.id)?.childCount && sortedVariables.find(v => v.id === variableToDelete.id)!.childCount! > 0 && (
                                <> It has {sortedVariables.find(v => v.id === variableToDelete.id)!.childCount} dependent variable(s) that may stop working.</>
                            )}
                            {' '}This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm}>Delete Variable</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </TooltipProvider>
    );
};
