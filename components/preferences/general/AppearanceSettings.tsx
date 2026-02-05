/**
 * Appearance Settings
 *
 * UI customization options extracted from main preferences
 */

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Palette, Save } from 'lucide-react';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { toast } from 'sonner';
import { Analytics } from '@/lib/analytics';

const appearanceSchema = z.object({
  extension_width: z.coerce.number().int().min(400).max(1200).default(800),
  dark_mode: z.boolean().default(false),
});

type AppearanceFormValues = z.infer<typeof appearanceSchema>;

const AppearanceSettings: React.FC = () => {
  const { preferences, savePreferences, loading } = useUserPreferences();

  const form = useForm<AppearanceFormValues>({
    resolver: zodResolver(appearanceSchema),
    values: preferences ? {
      extension_width: preferences.extension_width || 800,
      dark_mode: preferences.dark_mode || false,
    } : undefined,
  });

  const onSubmit = async (data: AppearanceFormValues) => {
    if (!preferences) return;

    try {
      await savePreferences({
        ...preferences,
        ...data,
      });

      Analytics.trackSettingChange('appearance', data);
      toast.success('Appearance settings saved!');
    } catch (error) {
      toast.error('Failed to save appearance settings');
    }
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
            <Palette className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Appearance</h2>
            <p className="text-sm text-muted-foreground">
              Customize the look and feel of the extension
            </p>
          </div>
        </div>
      </div>

      {/* Settings Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Extension Width */}
          <Card>
            <CardHeader>
              <CardTitle>Extension Dimensions</CardTitle>
              <CardDescription>
                Control the width of the extension popup
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="extension_width"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>Extension Width</FormLabel>
                      <span className="text-sm font-mono text-muted-foreground">
                        {field.value}px
                      </span>
                    </div>
                    <FormControl>
                      <Slider
                        min={400}
                        max={1200}
                        step={50}
                        value={[field.value]}
                        onValueChange={(vals) => field.onChange(vals[0])}
                        className="py-4"
                      />
                    </FormControl>
                    <FormDescription>
                      Minimum: 400px, Maximum: 1200px, Default: 800px
                    </FormDescription>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Theme */}
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
              <CardDescription>
                Choose your preferred color theme
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="dark_mode"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Dark Mode</FormLabel>
                      <FormDescription>
                        Use dark theme for the extension interface
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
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

export default AppearanceSettings;
