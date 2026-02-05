/**
 * Formatter Management Page
 *
 * Standalone page for managing custom formatters (extracted from Variables)
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wand2, Plus } from 'lucide-react';
import { FormatterManager } from '../variables/FormatterManager';
import { PageHeader } from '../PageHeader';
import { Layout } from '@/lib/designSystem';

const FormatterManagement = () => {
  const [isFormatterManagerOpen, setIsFormatterManagerOpen] = useState(false);

  return (
    <div className={Layout.sectionGap}>
      <PageHeader
        icon={Wand2}
        iconColor="text-purple-500"
        title="Formatters"
        description="Create custom regex formatters to transform variable values"
        actions={
          <Button onClick={() => setIsFormatterManagerOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Manage Formatters
          </Button>
        }
      />

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>About Formatters</CardTitle>
          <CardDescription>
            Formatters allow you to transform variable values using regular expressions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Custom formatters can be applied to variables to:
          </p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
            <li>Clean and normalize phone numbers</li>
            <li>Format dates and timestamps</li>
            <li>Extract specific patterns from text</li>
            <li>Remove unwanted characters or whitespace</li>
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Click "Manage Formatters" above to create, edit, or delete your custom formatters.
          </p>
        </CardContent>
      </Card>

      {/* Formatter Manager Modal */}
      {isFormatterManagerOpen && (
        <FormatterManager
          isOpen={isFormatterManagerOpen}
          onOpenChange={setIsFormatterManagerOpen}
        />
      )}
    </div>
  );
};

export default FormatterManagement;
