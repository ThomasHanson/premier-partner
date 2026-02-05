import React, { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z, type ZodTypeAny } from 'zod';
import { X, Info, TriangleAlert, Ban, Calendar, Phone, MapPin, Plus, Trash2 } from 'lucide-react';

// --- UI Components ---
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import { MODAL_SIZES, SEVERITY_COLORS, FORM_SPACING } from '@/lib/constants';

// --- Custom Hooks & Types ---
import { useNotifications } from '@/hooks/useNotifications';
import { useVariables } from '@/hooks/useVariables';
import type { AppNotification } from '@/types/notifications';
import { ConditionOperator, NotificationSeverity } from '@/types/notifications';
import { BuiltInFormatter } from '@/types/variables';
import { FormSchema as PreferencesSchema } from '@/hooks/useUserPreferences';

// --- Zod Schema with Advanced Validation Support ---
const notificationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, { message: "Rule name must be at least 3 characters." }),
  isEnabled: z.boolean().default(true),
  triggerVariableId: z.string({ required_error: "Please select a trigger variable." }).min(1, { message: "Please select a trigger variable." }),
  conditions: z.array(
    z.object({
      property: z.string().min(1, { message: "Property cannot be empty." }),
      operator: z.nativeEnum(ConditionOperator),
      value: z.string(),
      value2: z.string().optional(),
      valueList: z.array(z.string()).optional(),
    })
  ).min(1, { message: "At least one condition is required." }),
  severity: z.nativeEnum(NotificationSeverity),
  message: z.string().min(5, { message: "Message must be at least 5 characters." }),
}).refine((data) => {
  // Validate that all conditions with operators requiring values have values provided
  const operatorsRequiringValue = [
    ConditionOperator.EQUALS, ConditionOperator.NOT_EQUALS, ConditionOperator.CONTAINS,
    ConditionOperator.DOES_NOT_CONTAIN, ConditionOperator.STARTS_WITH, ConditionOperator.ENDS_WITH,
    ConditionOperator.LENGTH_EQUALS, ConditionOperator.LENGTH_GREATER_THAN, ConditionOperator.LENGTH_LESS_THAN,
    ConditionOperator.DATE_IS_BEFORE, ConditionOperator.DATE_IS_AFTER, ConditionOperator.DATE_WITHIN_DAYS,
    ConditionOperator.DATE_OLDER_THAN_DAYS, ConditionOperator.POSTAL_CODE_HAS_SLA,
    ConditionOperator.ADDRESS_IN_STATE, ConditionOperator.MATCHES_PATTERN,
  ];

  const operatorsRequiringValue2 = [
    ConditionOperator.ZIP_IN_RANGE, ConditionOperator.DATE_IN_RANGE,
  ];

  const operatorsRequiringList = [
    ConditionOperator.POSTAL_CODE_IN_SLA_LIST,
  ];

  for (const condition of data.conditions) {
    if (operatorsRequiringValue.includes(condition.operator) && !condition.value?.trim()) {
      return false;
    }
    if (operatorsRequiringValue2.includes(condition.operator) && (!condition.value?.trim() || !condition.value2?.trim())) {
      return false;
    }
    if (operatorsRequiringList.includes(condition.operator) && (!condition.value?.trim() || condition.value.split(',').filter(s => s.trim()).length === 0)) {
      return false;
    }
  }
  return true;
}, {
  message: "All condition values must be provided based on the selected operator.",
  path: ["conditions"],
});

// --- Enhanced Configuration for Dynamic Conditions ---
export type PropertyType = 'string' | 'boolean' | 'enum' | 'number' | 'existence' | 'length' | 'date' | 'postal_code' | 'address';

export interface PropertyDefinition {
  label: string;
  value: string;
  type: PropertyType;
  options?: string[];
  description?: string;
}

const formatterPropertyMap: Record<string, PropertyDefinition[]> = {
  [BuiltInFormatter.GOOGLE_MAPS_VALIDATE]: [
    { label: 'Is Valid Address', value: 'is_valid', type: 'boolean', description: 'Whether the address validates' },
    { label: 'Full Address', value: 'value', type: 'address', description: 'The complete address string' },
  ],
  [BuiltInFormatter.US_PHONE_FORMAT]: [
    { label: 'Is Valid Phone', value: 'is_valid', type: 'boolean', description: 'Whether the phone number is valid' },
    { label: 'Phone Number', value: 'value', type: 'string', description: 'The phone number value' },
  ]
};

// Advanced operator sets with new validation types
const operatorSets: Record<PropertyType, { label: string; value: ConditionOperator; requiresValue?: boolean; requiresValue2?: boolean; requiresList?: boolean; description?: string }[]> = {
  string: [
    { label: 'equals', value: ConditionOperator.EQUALS, requiresValue: true },
    { label: 'does not equal', value: ConditionOperator.NOT_EQUALS, requiresValue: true },
    { label: 'contains', value: ConditionOperator.CONTAINS, requiresValue: true },
    { label: 'does not contain', value: ConditionOperator.DOES_NOT_CONTAIN, requiresValue: true },
    { label: 'starts with', value: ConditionOperator.STARTS_WITH, requiresValue: true },
    { label: 'ends with', value: ConditionOperator.ENDS_WITH, requiresValue: true },
    { label: 'is empty', value: ConditionOperator.IS_EMPTY },
    { label: 'is not empty', value: ConditionOperator.IS_NOT_EMPTY },
    { label: 'matches regex pattern', value: ConditionOperator.MATCHES_PATTERN, requiresValue: true, description: 'Use JavaScript regex syntax' },
  ],
  number: [
    { label: 'equals', value: ConditionOperator.EQUALS, requiresValue: true },
    { label: 'does not equal', value: ConditionOperator.NOT_EQUALS, requiresValue: true },
    { label: 'is greater than', value: ConditionOperator.LENGTH_GREATER_THAN, requiresValue: true },
    { label: 'is less than', value: ConditionOperator.LENGTH_LESS_THAN, requiresValue: true },
  ],
  length: [
    { label: 'equals', value: ConditionOperator.LENGTH_EQUALS, requiresValue: true },
    { label: 'is greater than', value: ConditionOperator.LENGTH_GREATER_THAN, requiresValue: true },
    { label: 'is less than', value: ConditionOperator.LENGTH_LESS_THAN, requiresValue: true },
  ],
  enum: [
    { label: 'is', value: ConditionOperator.EQUALS, requiresValue: true },
    { label: 'is not', value: ConditionOperator.NOT_EQUALS, requiresValue: true },
  ],
  boolean: [
    { label: 'is true', value: ConditionOperator.EQUALS },
    { label: 'is false', value: ConditionOperator.NOT_EQUALS },
  ],
  existence: [
    { label: 'exists on page', value: ConditionOperator.EXISTS },
    { label: 'does not exist on page', value: ConditionOperator.DOES_NOT_EXIST },
  ],
  date: [
    { label: 'is before', value: ConditionOperator.DATE_IS_BEFORE, requiresValue: true, description: 'Compare to specific date' },
    { label: 'is after', value: ConditionOperator.DATE_IS_AFTER, requiresValue: true, description: 'Compare to specific date' },
    { label: 'is within last N days', value: ConditionOperator.DATE_WITHIN_DAYS, requiresValue: true, description: 'Number of days' },
    { label: 'is older than N days', value: ConditionOperator.DATE_OLDER_THAN_DAYS, requiresValue: true, description: 'Number of days' },
    { label: 'is in the future', value: ConditionOperator.DATE_IN_FUTURE },
    { label: 'is in the past', value: ConditionOperator.DATE_IN_PAST },
    { label: 'is in range', value: ConditionOperator.DATE_IN_RANGE, requiresValue: true, requiresValue2: true, description: 'Start and end dates' },
  ],
  postal_code: [
    { label: 'has specific SLA', value: ConditionOperator.POSTAL_CODE_HAS_SLA, requiresValue: true, description: 'next_day, two_day, extended, or remote' },
    { label: 'has any of these SLAs', value: ConditionOperator.POSTAL_CODE_IN_SLA_LIST, requiresList: true, description: 'Comma-separated SLA values' },
    { label: 'is valid Canadian postal code', value: ConditionOperator.IS_VALID_CANADIAN_POSTAL_CODE },
  ],
  address: [
    { label: 'has complete address', value: ConditionOperator.HAS_COMPLETE_ADDRESS, description: 'Street, city, state, ZIP' },
    { label: 'has valid ZIP code', value: ConditionOperator.HAS_VALID_ZIP },
    { label: 'is in state', value: ConditionOperator.ADDRESS_IN_STATE, requiresValue: true, description: 'Two-letter state code' },
    { label: 'ZIP in range', value: ConditionOperator.ZIP_IN_RANGE, requiresValue: true, requiresValue2: true, description: 'Min and max ZIP' },
    { label: 'is an apartment/unit', value: ConditionOperator.IS_APARTMENT, description: 'Contains apt, unit, suite, etc.' },
    { label: 'is a business', value: ConditionOperator.IS_BUSINESS, description: 'Contains LLC, Inc, Corp, etc.' },
    { label: 'is a PO Box', value: ConditionOperator.IS_PO_BOX, description: 'Post Office Box address' },
  ],
};

const severityIcons: Record<NotificationSeverity, React.ReactNode> = {
  info: <Info className="h-4 w-4" />,
  warning: <TriangleAlert className="h-4 w-4" />,
  error: <Ban className="h-4 w-4" />,
};

const severityStyles: Record<NotificationSeverity, string> = SEVERITY_COLORS;

// Helper to get icon for property type
const getPropertyTypeIcon = (type: PropertyType) => {
  switch (type) {
    case 'date': return <Calendar className="h-4 w-4 text-blue-500" />;
    case 'postal_code': return <MapPin className="h-4 w-4 text-green-500" />;
    case 'address': return <MapPin className="h-4 w-4 text-purple-500" />;
    default: return null;
  }
};

// Helper function to safely unwrap Zod types
const getZodBaseType = (zodType: ZodTypeAny): ZodTypeAny => {
    if (zodType._def.innerType) {
        return getZodBaseType(zodType._def.innerType);
    }
    if (zodType._def.typeName === z.ZodFirstPartyTypeKind.ZodUnion) {
        return zodType._def.options.find(o => o._def.typeName === 'ZodString') || zodType._def.options[0];
    }
    return zodType;
};

interface AddNotificationModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  initialData?: AppNotification;
}

export const AddNotificationModal: React.FC<AddNotificationModalProps> = ({ isOpen, onOpenChange, initialData }) => {
  const { addNotification, updateNotification } = useNotifications();
  const { allVariables } = useVariables();
  const isEditMode = !!initialData;

  const form = useForm<z.infer<typeof notificationSchema>>({
    resolver: zodResolver(notificationSchema),
    defaultValues: initialData || {
      name: '', isEnabled: true, triggerVariableId: '',
      conditions: [{ property: 'value', operator: ConditionOperator.EQUALS, value: '' }],
      severity: NotificationSeverity.INFO, message: '',
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'conditions' });

  const [watchedSeverity, watchedMessage, watchedConditions, watchedTriggerVariableId] = useWatch({
      control: form.control,
      name: ["severity", "message", "conditions", "triggerVariableId"]
  });

  const selectedVariable = useMemo(() => {
    return allVariables.find(v => v.id === watchedTriggerVariableId);
  }, [watchedTriggerVariableId, allVariables]);

  const availableProperties = useMemo<PropertyDefinition[]>(() => {
    if (!selectedVariable) return [{ label: 'Resolved Value', value: 'value', type: 'string' }];

    const properties: PropertyDefinition[] = [];

    // Type-specific property generation
    if (selectedVariable.type === 'preference' && selectedVariable.preferenceKey) {
        const prefKey = selectedVariable.preferenceKey as keyof typeof PreferencesSchema.shape;
        const preferenceZodType = PreferencesSchema.shape[prefKey];
        const baseType = getZodBaseType(preferenceZodType);

        switch (baseType._def.typeName) {
            case z.ZodFirstPartyTypeKind.ZodBoolean:
                properties.push({ label: 'Value', value: 'value', type: 'boolean' });
                break;
            case z.ZodFirstPartyTypeKind.ZodNumber:
                properties.push({ label: 'Value', value: 'value', type: 'number' });
                break;
            case z.ZodFirstPartyTypeKind.ZodString:
            default:
                properties.push(
                    { label: 'Value', value: 'value', type: 'string' },
                    { label: 'Length of Value', value: 'length', type: 'length' }
                );
                break;
        }
    } else if (selectedVariable.type === 'selector') {
        properties.push({ label: 'HTML Element', value: 'element', type: 'existence', description: 'Check if element exists on page' });
        if (selectedVariable.action === 'getText') {
            properties.push({ label: 'Resolved Value', value: 'value', type: 'string' });
            properties.push({ label: 'Length of Value', value: 'length', type: 'length' });
        }
    } else if (selectedVariable.type === 'static') {
        properties.push({ label: 'Resolved Value', value: 'value', type: 'string' });
        properties.push({ label: 'Length of Value', value: 'length', type: 'length' });
    } else {
        properties.push({ label: 'Resolved Value', value: 'value', type: 'string' });
    }

    // Add formatter-specific properties
    if (selectedVariable.type === 'formatted' && selectedVariable.formatterConfig?.type === 'built-in') {
      const formatterKey = selectedVariable.formatterConfig.key;
      if (formatterPropertyMap[formatterKey]) {
        properties.push(...formatterPropertyMap[formatterKey]);
      }
    }

    // Detect potential date/postal_code/address from variable name
    const varNameLower = selectedVariable.name.toLowerCase();
    if (varNameLower.includes('date') || varNameLower.includes('purchase') || varNameLower.includes('warranty')) {
      if (!properties.find(p => p.type === 'date')) {
        properties.push({
          label: 'Date Value',
          value: 'date_value',
          type: 'date',
          description: 'Parse value as a date'
        });
      }
    }
    if (varNameLower.includes('postal') || varNameLower.includes('zip') || varNameLower.includes('postcode')) {
      if (!properties.find(p => p.type === 'postal_code')) {
        properties.push({
          label: 'Canadian Postal Code',
          value: 'postal_code_value',
          type: 'postal_code',
          description: 'Parse value as Canadian postal code for SLA lookup'
        });
      }
    }
    if (varNameLower.includes('address') || varNameLower.includes('street') || varNameLower.includes('city')) {
      if (!properties.find(p => p.type === 'address')) {
        properties.push({
          label: 'Address',
          value: 'address_value',
          type: 'address',
          description: 'Parse value as address'
        });
      }
    }

    return [...new Map(properties.map(item => [item.value, item])).values()];
  }, [selectedVariable]);

  useEffect(() => {
    form.reset(initialData || {
      name: '', isEnabled: true, triggerVariableId: '',
      conditions: [{ property: 'value', operator: ConditionOperator.EQUALS, value: '' }],
      severity: NotificationSeverity.INFO, message: '',
    });
  }, [initialData, isOpen, form]);

  const onSubmit = async (data: z.infer<typeof notificationSchema>) => {
    const payload: Omit<AppNotification, 'id'> = {
        name: data.name,
        isEnabled: data.isEnabled,
        triggerVariableId: data.triggerVariableId,
        conditions: data.conditions.map(c => ({
          property: c.property,
          operator: c.operator,
          value: c.value,
          value2: c.value2,
          valueList: c.valueList,
        })),
        severity: data.severity,
        message: data.message,
    };
    try {
      if (isEditMode && initialData?.id) {
        await updateNotification(initialData.id, payload);
      } else {
        await addNotification(payload);
      }
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save notification rule:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? 'Edit' : 'Create'} Advanced Notification Rule
          </DialogTitle>
          <DialogDescription>
            Build powerful conditional notifications with date comparisons, area code validation, address checking, and more.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto space-y-6 pr-2">

            {/* Basic Info Section */}
            <Card>
              <CardContent className="pt-6 space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Rule Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Check for 30-Day RMA Eligibility" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="triggerVariableId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Trigger Variable</FormLabel>
                      <FormDescription>
                        Select the variable that will be evaluated when it's resolved
                      </FormDescription>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a variable to monitor..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {allVariables.map(v => (
                            <SelectItem key={v.id} value={v.id}>
                              <div className="flex items-center gap-2">
                                <code className="text-xs">{v.name}</code>
                                {v.description && <span className="text-xs text-muted-foreground">- {v.description}</span>}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Conditions Section */}
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <FormLabel className="text-base font-semibold">Conditions</FormLabel>
                    <FormDescription>
                      All conditions must be true for the notification to trigger (AND logic)
                    </FormDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ property: "value", operator: ConditionOperator.EQUALS, value: "" })}
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add Condition
                  </Button>
                </div>

                {fields.length === 0 && (
                  <Alert variant="default" className="bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-900/20 dark:border-amber-700/50 dark:text-amber-300">
                    <TriangleAlert className="h-4 w-4" />
                    <AlertDescription>
                      At least one condition is required. Click "Add Condition" to get started.
                    </AlertDescription>
                  </Alert>
                )}

                {fields.map((field, index) => {
                  const selectedPropertyValue = watchedConditions[index]?.property;
                  const propertyDefinition = availableProperties.find(p => p.value === selectedPropertyValue);
                  const currentPropertyType = propertyDefinition?.type || 'string';
                  const availableOperators = operatorSets[currentPropertyType] || operatorSets.string;
                  const operatorValue = watchedConditions[index]?.operator;
                  const selectedOperator = availableOperators.find(o => o.value === operatorValue);

                  const showValueInput = selectedOperator?.requiresValue;
                  const showValue2Input = selectedOperator?.requiresValue2;
                  const showListInput = selectedOperator?.requiresList;

                  return (
                    <div key={field.id} className="p-4 border-2 rounded-lg bg-gradient-to-br from-secondary/30 to-secondary/10 space-y-4">
                      {/* Condition Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getPropertyTypeIcon(currentPropertyType)}
                          <span className="text-sm font-semibold">Condition {index + 1}</span>
                          {propertyDefinition?.description && (
                            <span className="text-xs text-muted-foreground">- {propertyDefinition.description}</span>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                          title="Remove condition"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>

                      {/* Condition Fields */}
                      <div className="grid grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name={`conditions.${index}.property`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm">Property to Check</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {availableProperties.map(p => (
                                    <SelectItem key={p.value} value={p.value}>
                                      <div className="flex items-center gap-2">
                                        {getPropertyTypeIcon(p.type)}
                                        {p.label}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`conditions.${index}.operator`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm">Comparison</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {availableOperators.map(o => (
                                    <SelectItem key={o.value} value={o.value}>
                                      {o.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {selectedOperator?.description && (
                                <FormDescription className="text-xs">{selectedOperator.description}</FormDescription>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Dynamic Value Inputs */}
                      {showValueInput && (
                        <div className={showValue2Input ? 'grid grid-cols-2 gap-3' : ''}>
                          <FormField
                            control={form.control}
                            name={`conditions.${index}.value`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm">
                                  {showValue2Input ? 'Start Value' : 'Value'}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type={currentPropertyType === 'number' || currentPropertyType === 'length' ? 'number' : 'text'}
                                    placeholder={
                                      currentPropertyType === 'date' ? 'YYYY-MM-DD or MM/DD/YYYY' :
                                      currentPropertyType === 'postal_code' ? 'next_day, two_day, extended, or remote' :
                                      currentPropertyType === 'address' ? 'IL' :
                                      'Enter value...'
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {showValue2Input && (
                            <FormField
                              control={form.control}
                              name={`conditions.${index}.value2`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-sm">End Value</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      type={currentPropertyType === 'number' ? 'number' : 'text'}
                                      placeholder={
                                        currentPropertyType === 'date' ? 'YYYY-MM-DD or MM/DD/YYYY' :
                                        'Enter end value...'
                                      }
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}
                        </div>
                      )}

                      {showListInput && (
                        <FormField
                          control={form.control}
                          name={`conditions.${index}.value`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm">SLA Values (comma-separated)</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="next_day, two_day, extended"
                                />
                              </FormControl>
                              <FormDescription className="text-xs">
                                Enter SLA values separated by commas (e.g., next_day, two_day, extended, remote)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Notification Output Section */}
            <Card>
              <CardContent className="pt-6 space-y-4">
                <FormLabel className="text-base font-semibold">Notification Settings</FormLabel>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="severity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Severity Level</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.values(NotificationSeverity).map(s => (
                              <SelectItem key={s} value={s}>
                                <div className="flex items-center gap-2">
                                  {severityIcons[s]}
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />

                  <div className="flex items-end">
                    <div className="flex-1">
                      <FormLabel className="text-sm text-muted-foreground">Preview</FormLabel>
                      <Alert variant={watchedSeverity === 'error' ? 'destructive' : 'default'} className={`${severityStyles[watchedSeverity]} mt-1`}>
                        <div className="flex items-center gap-2">
                          {severityIcons[watchedSeverity]}
                          <span className="text-xs font-medium">
                            {watchedSeverity.toUpperCase()}
                          </span>
                        </div>
                      </Alert>
                    </div>
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notification Message</FormLabel>
                      <FormDescription>
                        Use variable placeholders like {'{'}variable_name{'}'} in your message
                      </FormDescription>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Purchase date {purchase_date} is within 30-day RMA window. Verify eligibility."
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Full Preview */}
                <div className="space-y-2">
                  <FormLabel className="text-sm">Full Preview</FormLabel>
                  <Alert variant={watchedSeverity === 'error' ? 'destructive' : 'default'} className={`${severityStyles[watchedSeverity]}`}>
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-0.5">
                        {severityIcons[watchedSeverity]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <AlertDescription className="text-sm">
                          {watchedMessage || <span className="text-muted-foreground italic">Your message will appear here...</span>}
                        </AlertDescription>
                      </div>
                    </div>
                  </Alert>
                </div>
              </CardContent>
            </Card>

            <DialogFooter className="sticky bottom-0 bg-background pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Rule')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
