import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import type { AppNotification } from '@/types/notifications';
import { getDefaultBundledNotifications, generateBundledNotificationId } from '@/config/notificationRegistry';

// Initialize Plasmo's storage, targeting the 'local' storage area.
const storage = new Storage({
  area: 'local',
});

const USER_NOTIFICATIONS_STORAGE_KEY = 'userDefinedNotifications';
const BUNDLED_NOTIFICATIONS_STORAGE_KEY = 'bundledNotificationSettings';

/**
 * A React hook for managing the CRUD operations for notification rules.
 * It is reactive to changes in storage.
 */
export const useNotifications = () => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Loads all notification rules from storage into the hook's state.
   */
  const loadNotifications = useCallback(async () => {
    setError(null);
    try {
      // Load bundled notifications
      const bundledDefinitions = getDefaultBundledNotifications();
      const bundledSettings: Record<string, Partial<AppNotification>> = (await storage.get(BUNDLED_NOTIFICATIONS_STORAGE_KEY)) || {};

      const bundledNotifications: AppNotification[] = bundledDefinitions.map(def => {
        const notifId = generateBundledNotificationId(def.name);
        const userSettings = bundledSettings[notifId] || {};

        return {
          ...def,
          ...userSettings,
          id: notifId,
        };
      });

      // Load user-defined notifications
      const storedNotifications: AppNotification[] = (await storage.get(USER_NOTIFICATIONS_STORAGE_KEY)) || [];
      const userNotifications = storedNotifications.map(rule => ({
        ...rule,
        id: rule.id || uuidv4(),
        isEnabled: rule.isEnabled !== undefined ? rule.isEnabled : true,
      }));

      // Combine and sort
      const allNotifications = [...bundledNotifications, ...userNotifications].sort((a, b) => a.name.localeCompare(b.name));

      setNotifications(allNotifications);
    } catch (e) {
      console.error('Failed to load notification rules:', e);
      setError('Failed to load notification rules.');
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * This useEffect now loads data on mount AND watches for any changes in storage,
   * making the hook reactive.
   */
  useEffect(() => {
    setLoading(true);
    loadNotifications();

    const storageWatcher = () => {
      console.log(`[useNotifications] Storage change detected. Reloading...`);
      loadNotifications();
    };

    storage.watch({
      [USER_NOTIFICATIONS_STORAGE_KEY]: storageWatcher,
      [BUNDLED_NOTIFICATIONS_STORAGE_KEY]: storageWatcher,
    });

    // Cleanup function to remove the watcher on component unmount.
    return () => {
      storage.unwatch({
        [USER_NOTIFICATIONS_STORAGE_KEY]: storageWatcher,
        [BUNDLED_NOTIFICATIONS_STORAGE_KEY]: storageWatcher,
      });
    };
  }, [loadNotifications]);

  const saveNotificationsToStorage = async (rulesToSave: AppNotification[]) => {
    try {
      await storage.set(USER_NOTIFICATIONS_STORAGE_KEY, rulesToSave);
    } catch (e) {
      console.error('Failed to save notifications to storage:', e);
      setError('Failed to save notification rules.');
      throw e;
    }
  };

  /**
   * Adds a new notification rule. It reads the latest from storage first
   * to prevent race conditions. State updates are handled by the storage watcher.
   */
  const addNotification = useCallback(async (ruleData: Omit<AppNotification, 'id'>) => {
    const currentNotifications = await storage.get<AppNotification[]>(USER_NOTIFICATIONS_STORAGE_KEY) || [];
    const newNotification: AppNotification = {
      ...ruleData,
      id: uuidv4(),
    };

    await saveNotificationsToStorage([...currentNotifications, newNotification]);
    return newNotification;
  }, []);

  /**
   * Updates an existing notification rule by its ID. It reads the latest from storage
   * first and lets the storage watcher handle state updates.
   */
  const updateNotification = useCallback(async (ruleId: string, updates: Partial<Omit<AppNotification, 'id'>>) => {
    const currentNotifications = await storage.get<AppNotification[]>(USER_NOTIFICATIONS_STORAGE_KEY) || [];
    const updatedNotifications = currentNotifications.map(rule => 
      rule.id === ruleId ? { ...rule, ...updates } : rule
    );
    await saveNotificationsToStorage(updatedNotifications);
  }, []);

  /**
   * Removes a notification rule from the collection by its ID. It reads the latest from
   * storage first and lets the storage watcher handle state updates.
   */
  const removeNotification = useCallback(async (ruleId: string) => {
    const currentNotifications = await storage.get<AppNotification[]>(USER_NOTIFICATIONS_STORAGE_KEY) || [];
    const remainingNotifications = currentNotifications.filter(rule => rule.id !== ruleId);
    await saveNotificationsToStorage(remainingNotifications);
  }, []);

  return {
    notifications,
    loading,
    error,
    addNotification,
    updateNotification,
    removeNotification,
  };
};
