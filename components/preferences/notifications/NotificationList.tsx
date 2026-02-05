import React, { useMemo } from 'react';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Edit2, Trash2, Info, TriangleAlert, Ban } from 'lucide-react';

import type { AppVariable } from '@/types/variables';
import type { AppNotification, NotificationCondition, NotificationSeverity } from '@/types/notifications';
import { ConditionOperator } from '@/types/notifications';
import { SEVERITY_COLORS } from '@/lib/constants';
import { FormSchema as PreferencesSchema } from '@/hooks/useUserPreferences';
import { z, type ZodTypeAny } from 'zod';

interface NotificationListProps {
  rules: AppNotification[];
  variables: AppVariable[];
  onUpdateRule: (ruleId: string, updates: Partial<Omit<AppNotification, 'id'>>) => void;
  onRemoveRule: (ruleId: string) => void;
  onEditRule: (rule: AppNotification) => void;
}

// ✨ FIX: A recursive helper to find the base Zod type, unwrapping .optional(), .default(), etc.
const getZodBaseType = (zodType: ZodTypeAny): ZodTypeAny => {
    if (zodType._def.innerType) {
        return getZodBaseType(zodType._def.innerType);
    }
    if (zodType._def.typeName === z.ZodFirstPartyTypeKind.ZodUnion) {
        return zodType._def.options.find(o => o._def.typeName === 'ZodString') || zodType._def.options[0];
    }
    return zodType;
};

// Helper to format operator into readable text
const formatOperator = (operator: ConditionOperator): string => {
  const operatorMap: Record<string, string> = {
    'equals': 'equals',
    'not_equals': 'doesn\'t equal',
    'contains': 'contains',
    'does_not_contain': 'doesn\'t contain',
    'is_empty': 'is empty',
    'is_not_empty': 'is not empty',
    'starts_with': 'starts with',
    'ends_with': 'ends with',
    'exists': 'exists',
    'does_not_exist': 'doesn\'t exist',
    'length_equals': 'length =',
    'length_greater_than': 'length >',
    'length_less_than': 'length <',
    'date_is_before': 'before',
    'date_is_after': 'after',
    'date_within_days': 'within',
    'date_older_than_days': 'older than',
    'date_in_future': 'in future',
    'date_in_past': 'in past',
    'date_in_range': 'between',
    'postal_code_has_sla': 'has SLA',
    'postal_code_in_sla_list': 'SLA in',
    'is_valid_canadian_postal_code': 'valid postal code',
    'has_complete_address': 'complete',
    'has_valid_zip': 'valid ZIP',
    'address_in_state': 'in state',
    'zip_in_range': 'ZIP between',
    'is_apartment': 'is apartment',
    'is_business': 'is business',
    'is_po_box': 'is PO Box',
    'matches_pattern': 'matches',
  };

  return operatorMap[operator] || operator.replace(/_/g, ' ');
};

// Severity icon component (matching NotificationArea.tsx)
const severityIcons: Record<NotificationSeverity, React.ReactNode> = {
  info: <Info className="h-4 w-4" />,
  warning: <TriangleAlert className="h-4 w-4" />,
  error: <Ban className="h-4 w-4" />,
};

const severityStyles: Record<NotificationSeverity, string> = SEVERITY_COLORS;

export const NotificationList: React.FC<NotificationListProps> = ({ rules, variables, onUpdateRule, onRemoveRule, onEditRule }) => {
  const variableMap = useMemo(() => {
    return new Map(variables.map(v => [v.id, v]));
  }, [variables]);

  if (!rules || rules.length === 0) {
    return <p className="text-sm text-muted-foreground p-4 text-center">No notification rules defined yet.</p>;
  }

  return (
    <Table>
      <TableCaption>A list of your custom notification rules.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[200px]">Rule Name</TableHead>
          <TableHead>Trigger & Conditions</TableHead>
          <TableHead className="w-[300px]">Notification</TableHead>
          <TableHead className="w-[80px] text-center">Enabled</TableHead>
          <TableHead className="text-right w-[120px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rules.map((rule) => {
            const triggerVariable = variableMap.get(rule.triggerVariableId);
            return (
              <TableRow key={rule.id} className={!rule.isEnabled ? 'opacity-60' : ''}>
                <TableCell className="font-medium align-top">
                  {rule.name}
                </TableCell>
                <TableCell className="align-top">
                  <div className="space-y-2">
                    {/* Trigger Variable */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground font-medium">WHEN</span>
                      <code className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-mono">
                        {`{{${triggerVariable?.name || 'unknown'}}}`}
                      </code>
                    </div>

                    {/* Conditions */}
                    {rule.conditions.length > 0 && (
                      <div className="pl-4 border-l-2 border-muted space-y-1.5">
                        {rule.conditions.map((condition, idx) => (
                          <div key={idx} className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-muted-foreground font-medium">
                              {idx === 0 ? 'IF' : 'AND'}
                            </span>
                            <Badge variant="outline" className="font-mono text-xs">
                              {condition.property}
                            </Badge>
                            <span className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 font-medium">
                              {formatOperator(condition.operator)}
                            </span>
                            {condition.value && (
                              <code className="px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                {condition.value}
                              </code>
                            )}
                            {condition.value2 && (
                              <>
                                <span className="text-muted-foreground">to</span>
                                <code className="px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                  {condition.value2}
                                </code>
                              </>
                            )}
                            {condition.valueList && condition.valueList.length > 0 && (
                              <code className="px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                [{condition.valueList.join(', ')}]
                              </code>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <Alert
                    variant={rule.severity === 'error' ? 'destructive' : 'default'}
                    className={`p-2 ${severityStyles[rule.severity]}`}
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex-shrink-0 mt-0.5">
                        {severityIcons[rule.severity]}
                      </div>
                      <AlertDescription className="text-xs leading-relaxed">
                        {rule.message}
                      </AlertDescription>
                    </div>
                  </Alert>
                </TableCell>
                <TableCell className="text-center align-top">
                  <Switch
                    checked={rule.isEnabled}
                    onCheckedChange={(checked) => onUpdateRule(rule.id, { isEnabled: checked })}
                  />
                </TableCell>
                <TableCell className="text-right space-x-1 align-top">
                  <Button variant="outline" size="icon" title="Edit" onClick={() => onEditRule(rule)}><Edit2 className="h-4 w-4" /></Button>
                  <Button variant="destructive" size="icon" onClick={() => onRemoveRule(rule.id)} title="Delete"><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            )
        })}
      </TableBody>
    </Table>
  );
};

export default NotificationList;
