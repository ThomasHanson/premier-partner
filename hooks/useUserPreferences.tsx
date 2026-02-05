import { useEffect, useState, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { z } from 'zod';

const storage = new Storage({
  area: "local" // Explicitly setting area is good practice
});

const PREFERENCES_STORAGE_KEY = "userPreferences";

export const FormSchema = z.object({
  google_api_key: z.string().optional(),
  action_prediction: z.boolean().default(true),
  auto_copy_new_email: z.boolean().default(true),
  always_add_kudos: z.boolean().default(false),
  manager_name: z.string().optional(),
  manager_email: z.string().email().or(z.literal("")).optional(),
  pulse_ext: z.string().optional(),
  e_ticket_team: z.boolean().default(false),
  email_subject: z.string().optional(),
  capitalize_name: z.boolean().default(true),
  first_name_only: z.boolean().default(true),
  replace_case_wo: z.boolean().default(false),
  parts_info: z.boolean().default(true),
  sequential_click_delay: z.coerce.number().int().min(0).default(250),
  extension_width: z.coerce.number().int().min(400).max(1200).default(800),
  dark_mode: z.boolean().default(false),
  easypost_api_key: z.string().optional(),
  notifications_enabled: z.boolean().default(true),
  notification_types: z.object({
    errors: z.boolean().default(true),
    warnings: z.boolean().default(true),
    info: z.boolean().default(true),
  }).default({ errors: true, warnings: true, info: true }),
  email_header_enabled: z.boolean().default(false),
  email_header_url: z.string().optional(),
  email_header_text_top: z.string().optional(),
  email_header_text_bottom: z.string().optional(),
});

export const preferenceKeys = Object.keys(FormSchema.shape) as (keyof z.infer<typeof FormSchema>)[];

export const useUserPreferences = () => {
  const [preferences, setPreferences] = useState<z.infer<typeof FormSchema> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ✨ This useEffect now handles fetching on initial load and setting up a watcher.
  useEffect(() => {
    const fetchAndSetPreferences = async () => {
      setLoading(true);
      setError(null);
      try {
        const storedData = await storage.get(PREFERENCES_STORAGE_KEY);
        if (storedData) {
          const parsedData = JSON.parse(storedData);
          const validationResult = FormSchema.safeParse(parsedData);
          if (validationResult.success) {
            setPreferences(validationResult.data);
          } else {
            console.warn("Stored preferences validation failed, using defaults.", validationResult.error);
            setPreferences(FormSchema.parse({})); // Fallback to default on validation error
          }
        } else {
          // If nothing is in storage, set default values.
          setPreferences(FormSchema.parse({}));
        }
      } catch (e) {
        console.error("Failed to parse stored preferences, using defaults:", e);
        setPreferences(FormSchema.parse({}));
        setError("Could not load preferences.");
      } finally {
        setLoading(false);
      }
    };

    fetchAndSetPreferences();

    // Watch for changes that might occur in other tabs or parts of the extension
    const storageWatcher = (c: { newValue?: string }) => {
      if (c.newValue) {
        try {
          const parsedData = JSON.parse(c.newValue);
          const validationResult = FormSchema.safeParse(parsedData);
          if (validationResult.success) {
            setPreferences(validationResult.data);
          }
        } catch (e) {
          console.error("Failed to parse watched preference update:", e);
        }
      } else {
         // This case handles when the storage key is cleared/deleted
         setPreferences(FormSchema.parse({}));
      }
    };

    storage.watch({ [PREFERENCES_STORAGE_KEY]: storageWatcher });

    // Note: The watcher cleanup is implicitly handled by Plasmo's framework
    // when the component unmounts, but be mindful if you see multiple listeners firing.

  }, []); // Empty dependency array ensures this runs only once on mount.

  // ✨ This save function now explicitly stringifies the data and updates the local state.
  const savePreferences = useCallback(async (newPrefs: z.infer<typeof FormSchema>) => {
    try {
      // console.log("Saving preferences: " + JSON.stringify(newPrefs));
      await storage.set(PREFERENCES_STORAGE_KEY, JSON.stringify(newPrefs));
      // Update the local state immediately for a responsive UI, preventing re-renders.
      setPreferences(newPrefs);
    } catch (e) {
      console.error("Failed to save preferences:", e);
      setError("Failed to save preferences.");
    }
  }, []);

  return {
    preferences,
    savePreferences,
    loading,
    error,
  };
};