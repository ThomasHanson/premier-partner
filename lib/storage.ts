/**
 * Storage wrapper to provide Plasmo-like API using WXT storage
 * This provides compatibility with the existing Plasmo code
 */
import { storage as wxtStorage } from 'wxt/storage';

export class Storage {
  private area: 'local' | 'sync' | 'managed';
  private watchers: Map<string, () => void> = new Map();

  constructor(options?: { area?: 'local' | 'sync' | 'managed' }) {
    this.area = options?.area || 'local';
  }

  async get<T = any>(key: string): Promise<T | null> {
    const fullKey = `${this.area}:${key}`;
    const value = await wxtStorage.getItem(fullKey);
    return value as T | null;
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    const fullKey = `${this.area}:${key}`;
    await wxtStorage.setItem(fullKey, value);
  }

  async remove(key: string): Promise<void> {
    const fullKey = `${this.area}:${key}`;
    await wxtStorage.removeItem(fullKey);
  }

  async clear(): Promise<void> {
    // WXT storage doesn't have a direct clear by area, so we skip this for now
    // You could implement a custom solution if needed
    console.warn('Storage.clear() is not fully implemented');
  }

  watch<T = any>(key: string, callback: (change: { newValue?: T; oldValue?: T }) => void): () => void {
    const fullKey = `${this.area}:${key}`;
    const unwatch = wxtStorage.watch(fullKey, (newValue, oldValue) => {
      callback({ newValue: newValue as T, oldValue: oldValue as T });
    });

    // Store the unwatch function so we can call it later
    this.watchers.set(key, unwatch);

    return unwatch;
  }

  unwatch(keys: Record<string, any> | string): void {
    if (typeof keys === 'string') {
      // Single key unwatching
      const unwatch = this.watchers.get(keys);
      if (unwatch) {
        unwatch();
        this.watchers.delete(keys);
      }
    } else {
      // Multiple keys unwatching (Plasmo-style object with keys)
      Object.keys(keys).forEach(key => {
        const unwatch = this.watchers.get(key);
        if (unwatch) {
          unwatch();
          this.watchers.delete(key);
        }
      });
    }
  }
}

// Export the storage object directly for those who want to use WXT's API
export { wxtStorage as storage };
