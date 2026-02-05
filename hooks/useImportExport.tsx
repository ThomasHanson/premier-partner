// src/hooks/useImportExport.ts

import { useRef } from 'react';
import { z } from 'zod';
import { Storage } from '@/lib/storage';
import { toast } from 'sonner';

const storage = new Storage({ area: 'local' });

// Hook arguments:
// - storageKey: The key in chrome.storage where the data is saved (e.g., 'userDefinedVariables')
// - data: The current live data from your state hook (e.g., allVariables)
// - schema: A Zod schema to validate the imported data against.
// - onImport: A function to call to replace the data after a successful import.
export const useImportExport = (storageKey: string, data: any[], schema: z.ZodTypeAny, onImport: (importedData: any) => Promise<void>) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    if (!data || data.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    
    try {
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(data, null, 2)
      )}`;
      const link = document.createElement("a");
      link.href = jsonString;
      link.download = `${storageKey}_backup_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      toast.success("Data exported successfully!");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export data.");
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const parsedData = JSON.parse(text);

        // Validate the imported data against the provided Zod schema
        const validationResult = schema.safeParse(parsedData);
        if (!validationResult.success) {
          console.error("Import validation failed:", validationResult.error);
          throw new Error("Invalid or corrupt file format.");
        }

        const confirmed = window.confirm(
          `Are you sure you want to import this file? This will overwrite all of your current ${storageKey.replace(/_/g, ' ')}.`
        );

        if (confirmed) {
          await onImport(validationResult.data);
          toast.success("Data imported successfully!");
        }
      } catch (error) {
        console.error("Import failed:", error);
        toast.error(error.message || "Failed to import file.");
      } finally {
        // Reset the file input so the same file can be uploaded again
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    };
    reader.readAsText(file);
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  return {
    fileInputRef,
    handleExport,
    triggerImport,
    handleFileChange,
  };
};