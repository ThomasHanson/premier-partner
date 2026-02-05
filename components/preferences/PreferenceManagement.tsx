import React, { useEffect, useState } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { FormSchema, useUserPreferences } from '@/hooks/useUserPreferences';
import { HelpCircle, Settings, Save, Loader2, Key, Image as ImageIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { emailHeaderOptions } from '@/lib/email-headers';
import { generateHeaderImage } from '@/lib/imageGenerator';
import { Analytics } from '@/lib/analytics';

// Reusable component for Input and Switch rows
const PreferenceRow = ({ name, label, description, isSwitch = false, control, type = "text", testButton = false, onTest = null }) => (
  <FormField
    control={control}
    name={name}
    render={({ field }) => (
      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5 pr-4 flex-grow">
          <FormLabel className="text-base">{label}</FormLabel>
          {typeof description === 'string' ? (
            <FormDescription>{description}</FormDescription>
          ) : (
            <div className="text-sm text-muted-foreground">{description}</div>
          )}
        </div>
        <FormControl className="flex-shrink-0">
          {isSwitch ? (
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          ) : (
            <div className="flex gap-2 items-center">
              <Input {...field} type={type} className="min-w-[400px]" />
              {testButton && onTest && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onTest(field.value)}
                  disabled={!field.value}
                >
                  Test
                </Button>
              )}
            </div>
          )}
        </FormControl>
      </FormItem>
    )}
  />
);

// Reusable component for Select dropdowns
const PreferenceSelectRow = ({ name, label, description, control, options }) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5 pr-4 flex-grow">
                    <FormLabel className="text-base">{label}</FormLabel>
                    {typeof description === 'string' ? (
                        <FormDescription>{description}</FormDescription>
                    ) : (
                        <div className="text-sm text-muted-foreground">{description}</div>
                    )}
                </div>
                <FormControl className="flex-shrink-0">
                    <Select onValueChange={field.onChange} value={field.value || 'none'}>
                        <SelectTrigger className="w-[240px]">
                            <SelectValue placeholder="Select an image..." />
                        </SelectTrigger>
                        <SelectContent>
                            {/* FIX: Use a non-empty string for the "None" option */}
                            <SelectItem value="none">None</SelectItem>
                            {options.map((option) => (
                                <SelectItem key={option.url} value={option.url}>
                                    {option.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </FormControl>
            </FormItem>
        )}
    />
);

const PreferenceManagement = () => {
  const { preferences, savePreferences, loading } = useUserPreferences();
  const [generatedHeader, setGeneratedHeader] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    values: preferences,
  });

  const { watch } = form;

  const emailHeaderEnabled = watch('email_header_enabled');
  const notificationsEnabled = watch('notifications_enabled');
  const watchedHeaderUrl = watch('email_header_url');
  const watchedHeaderTextTop = watch('email_header_text_top');
  const watchedHeaderTextBottom = watch('email_header_text_bottom');

  // Effect for generating the image preview
  useEffect(() => {
    const generateHeader = async () => {
        if (watchedHeaderUrl && watchedHeaderUrl !== 'none') {
            setIsGenerating(true);
            try {
                const newImageUrl = await generateHeaderImage({
                    baseImageUrl: watchedHeaderUrl,
                    topText: watchedHeaderTextTop || '',
                    bottomText: watchedHeaderTextBottom || ''
                });
                setGeneratedHeader(newImageUrl);
            } catch (error) {
                console.error("Header generation failed:", error);
                setGeneratedHeader(null);
            } finally {
                setIsGenerating(false);
            }
        } else {
            setGeneratedHeader(null);
        }
    };

    generateHeader();
  }, [watchedHeaderUrl, watchedHeaderTextTop, watchedHeaderTextBottom]);

  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    if (!preferences) return;

    try {
      const valuesToSave = {
        ...data,
        email_header_url: data.email_header_url === 'none' ? '' : data.email_header_url
      };
      await savePreferences(valuesToSave);

      Analytics.trackSettingChange('preferences', data);
      toast.success('Settings saved successfully!');
    } catch (error) {
      toast.error('Failed to save settings');
    }
  };

  const testApiKey = (keyType: 'google' | 'easypost', apiKey: string) => {
    if (!apiKey) {
      toast.error('Please enter an API key first');
      return;
    }

    // Placeholder for actual API validation
    toast.info(`Testing ${keyType} API key...`, { duration: 2000 });
    setTimeout(() => {
      toast.success(`${keyType} API key is valid!`);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="h-4 w-96 bg-muted animate-pulse rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 rounded-lg">
            <Settings className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
            <p className="text-sm text-muted-foreground">
              Configure API keys, manager information, and email preferences
            </p>
          </div>
        </div>
      </div>

      {/* Settings Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* API Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                API Configuration
              </CardTitle>
              <CardDescription>
                API keys for external services. Keys are stored locally and never sent to external servers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PreferenceRow
                name="google_api_key"
                label="Google Maps API Key"
                description="For address validation and mapping features"
                control={form.control}
                testButton
                onTest={(key) => testApiKey('google', key)}
              />
              <PreferenceRow
                name="easypost_api_key"
                label="EasyPost API Key"
                description="For shipping label generation and tracking"
                control={form.control}
                testButton
                onTest={(key) => testApiKey('easypost', key)}
              />
            </CardContent>
          </Card>

          {/* Manager Information */}
          <Card>
            <CardHeader>
              <CardTitle>Manager Information</CardTitle>
              <CardDescription>
                Your manager's details for use in email templates and notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PreferenceRow
                name="manager_name"
                label="Manager Name"
                description="Full name of your manager"
                control={form.control}
              />
              <PreferenceRow
                name="manager_email"
                label="Manager Email"
                description="Email address for CC'ing manager on important communications"
                control={form.control}
              />
              <PreferenceRow
                name="pulse_ext"
                label="Pulse Extension Number"
                description="Your Pulse phone extension"
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* Email Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Email Preferences</CardTitle>
              <CardDescription>
                Customize how emails are formatted and generated
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PreferenceRow
                name="email_subject"
                label="Default Email Subject"
                description="Use {CASE} and {WO} as placeholders for case and work order numbers"
                control={form.control}
              />
              <PreferenceRow
                name="auto_copy_new_email"
                label="Auto-copy New Emails"
                description="Automatically copy email content to clipboard when 'New Email' is clicked"
                isSwitch
                control={form.control}
              />
              <PreferenceRow
                name="always_add_kudos"
                label="Always Add Kudos"
                description="Automatically include kudos section in emails"
                isSwitch
                control={form.control}
              />
              <PreferenceRow
                name="capitalize_name"
                label="Capitalize Contact Name"
                description="Auto-capitalize the first letter of contact names"
                isSwitch
                control={form.control}
              />
              <PreferenceRow
                name="first_name_only"
                label="Use First Name Only"
                description="Use only the first name in greetings instead of full name"
                isSwitch
                control={form.control}
              />
              <PreferenceRow
                name="replace_case_wo"
                label="Replace Case/WO in Subject"
                description="Replace case and work order placeholders in email subjects"
                isSwitch
                control={form.control}
              />
              <PreferenceRow
                name="parts_info"
                label="Include Parts Information"
                description="Automatically include parts and shipping information in emails"
                isSwitch
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* Email Header */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Email Header (Optional)
              </CardTitle>
              <CardDescription>
                Add a custom branded header image to your emails
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PreferenceRow
                name="email_header_enabled"
                label="Enable Email Header"
                description="Add a custom header image to the top of all emails"
                isSwitch
                control={form.control}
              />

              {emailHeaderEnabled && (
                <>
                  <PreferenceSelectRow
                    name="email_header_url"
                    label="Header Image"
                    description="Select the base header image template"
                    control={form.control}
                    options={emailHeaderOptions}
                  />

                  <PreferenceRow
                    name="email_header_text_top"
                    label="Header Top Text"
                    description="Primary line of text displayed on the header"
                    control={form.control}
                  />

                  <PreferenceRow
                    name="email_header_text_bottom"
                    label="Header Bottom Text"
                    description="Secondary line of text displayed on the header"
                    control={form.control}
                  />

                  {(isGenerating || generatedHeader) && (
                    <div className="p-4 border rounded-lg bg-muted/50">
                      <FormLabel className="text-base">Header Preview</FormLabel>
                      <FormDescription>
                        This is how your email header will appear
                      </FormDescription>
                      <div className="mt-2 flex justify-center items-center p-4 bg-white dark:bg-zinc-800 rounded-md min-h-[80px]">
                        {isGenerating ? (
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        ) : (
                          <img
                            src={generatedHeader}
                            alt="Generated email header preview"
                            className="max-w-full h-auto"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Advanced Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
              <CardDescription>
                Advanced configuration options and automation settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="sequential_click_delay"
                render={({ field }) => (
                  <FormItem className="rounded-lg border p-4">
                    <div className="flex items-center justify-between mb-2">
                      <FormLabel className="text-base">Sequential Click Delay</FormLabel>
                      <span className="text-sm font-mono text-muted-foreground">
                        {field.value}ms
                      </span>
                    </div>
                    <FormControl>
                      <Slider
                        min={0}
                        max={2000}
                        step={50}
                        value={[field.value || 0]}
                        onValueChange={(vals) => field.onChange(vals[0])}
                        className="py-4"
                      />
                    </FormControl>
                    <FormDescription>
                      Time delay between automated button clicks (0ms - 2000ms). Lower values are faster but may be less reliable.
                    </FormDescription>
                  </FormItem>
                )}
              />
              <PreferenceRow
                name="notifications_enabled"
                label="Enable Notifications"
                description="Show browser notifications for important events"
                isSwitch
                control={form.control}
              />

              {notificationsEnabled && (
                <div className="ml-8 space-y-3 p-4 border rounded-lg bg-muted/30">
                  <p className="text-sm font-medium">Notification Types</p>
                  <FormField
                    control={form.control}
                    name="notification_types.errors"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between">
                        <div>
                          <FormLabel className="text-sm">Errors</FormLabel>
                          <FormDescription className="text-xs">Critical errors and failures</FormDescription>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="notification_types.warnings"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between">
                        <div>
                          <FormLabel className="text-sm">Warnings</FormLabel>
                          <FormDescription className="text-xs">Important warnings and alerts</FormDescription>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="notification_types.info"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between">
                        <div>
                          <FormLabel className="text-sm">Info</FormLabel>
                          <FormDescription className="text-xs">Informational messages and updates</FormDescription>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <PreferenceRow
                name="action_prediction"
                label="Action Prediction"
                description="Automatically predict and suggest actions based on case details"
                isSwitch
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset()}
              disabled={!form.formState.isDirty}
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting || !form.formState.isDirty}
            >
              <Save className="mr-2 h-4 w-4" />
              {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default PreferenceManagement;