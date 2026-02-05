/**
 * Analytics & Event Tracking System
 *
 * This module provides comprehensive analytics tracking for the extension.
 * It tracks feature usage, user interactions, errors, and performance metrics.
 *
 * Data is stored locally and can be exported for analysis.
 */

import { storage } from 'wxt/storage';

// Event Categories
export enum EventCategory {
  BUTTON = 'button',
  TEMPLATE = 'template',
  VARIABLE = 'variable',
  TAB = 'tab',
  NOTIFICATION = 'notification',
  SETTING = 'setting',
  ERROR = 'error',
  PERFORMANCE = 'performance',
  IMPORT_EXPORT = 'import_export',
  EMAIL = 'email',
  TRACKING = 'tracking'
}

// Event Actions
export enum EventAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  VIEW = 'view',
  CLICK = 'click',
  COPY = 'copy',
  PASTE = 'paste',
  SEARCH = 'search',
  FILTER = 'filter',
  SORT = 'sort',
  IMPORT = 'import',
  EXPORT = 'export',
  ERROR = 'error',
  LOAD = 'load',
  SAVE = 'save'
}

// Analytics Event Interface
export interface AnalyticsEvent {
  id: string;
  timestamp: number;
  category: EventCategory;
  action: EventAction;
  label?: string;
  value?: number;
  metadata?: Record<string, any>;
  sessionId: string;
}

// Usage Statistics
export interface UsageStats {
  totalEvents: number;
  buttonClicks: Record<string, number>;
  templateUsage: Record<string, number>;
  tabViews: Record<string, number>;
  featureUsage: Record<string, number>;
  errorCounts: Record<string, number>;
  averageLoadTime: number;
  lastUpdated: number;
}

// Session Management
let currentSessionId: string | null = null;

function getSessionId(): string {
  if (!currentSessionId) {
    currentSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  return currentSessionId;
}

// Storage Keys
const ANALYTICS_EVENTS_KEY = 'analytics_events';
const ANALYTICS_STATS_KEY = 'analytics_stats';
const ANALYTICS_MAX_EVENTS = 10000; // Prevent storage overflow

/**
 * Track an analytics event
 */
export async function trackEvent(
  category: EventCategory,
  action: EventAction,
  label?: string,
  value?: number,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const event: AnalyticsEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      category,
      action,
      label,
      value,
      metadata,
      sessionId: getSessionId()
    };

    // Store event
    const eventsJson = await storage.getItem<string>(`local:${ANALYTICS_EVENTS_KEY}`);
    const events: AnalyticsEvent[] = eventsJson ? JSON.parse(eventsJson) : [];

    events.push(event);

    // Limit stored events to prevent storage overflow
    if (events.length > ANALYTICS_MAX_EVENTS) {
      events.shift(); // Remove oldest event
    }

    await storage.setItem(`local:${ANALYTICS_EVENTS_KEY}`, JSON.stringify(events));

    // Update statistics
    await updateStats(event);

  } catch (error) {
    // Silent fail - don't break app if analytics fails
    console.error('[Analytics] Failed to track event:', error);
  }
}

/**
 * Update usage statistics
 */
async function updateStats(event: AnalyticsEvent): Promise<void> {
  try {
    const statsJson = await storage.getItem<string>(`local:${ANALYTICS_STATS_KEY}`);
    const stats: UsageStats = statsJson ? JSON.parse(statsJson) : {
      totalEvents: 0,
      buttonClicks: {},
      templateUsage: {},
      tabViews: {},
      featureUsage: {},
      errorCounts: {},
      averageLoadTime: 0,
      lastUpdated: Date.now()
    };

    stats.totalEvents++;
    stats.lastUpdated = Date.now();

    // Category-specific tracking
    switch (event.category) {
      case EventCategory.BUTTON:
        if (event.action === EventAction.CLICK && event.label) {
          stats.buttonClicks[event.label] = (stats.buttonClicks[event.label] || 0) + 1;
        }
        break;

      case EventCategory.TEMPLATE:
        if (event.label) {
          stats.templateUsage[event.label] = (stats.templateUsage[event.label] || 0) + 1;
        }
        break;

      case EventCategory.TAB:
        if (event.action === EventAction.VIEW && event.label) {
          stats.tabViews[event.label] = (stats.tabViews[event.label] || 0) + 1;
        }
        break;

      case EventCategory.ERROR:
        if (event.label) {
          stats.errorCounts[event.label] = (stats.errorCounts[event.label] || 0) + 1;
        }
        break;

      case EventCategory.PERFORMANCE:
        if (event.action === EventAction.LOAD && event.value !== undefined) {
          const currentAvg = stats.averageLoadTime;
          const totalEvents = stats.totalEvents;
          stats.averageLoadTime = ((currentAvg * (totalEvents - 1)) + event.value) / totalEvents;
        }
        break;
    }

    // Track feature usage
    const featureKey = `${event.category}_${event.action}`;
    stats.featureUsage[featureKey] = (stats.featureUsage[featureKey] || 0) + 1;

    await storage.setItem(`local:${ANALYTICS_STATS_KEY}`, JSON.stringify(stats));
  } catch (error) {
    console.error('[Analytics] Failed to update stats:', error);
  }
}

/**
 * Get all analytics events
 */
export async function getAnalyticsEvents(): Promise<AnalyticsEvent[]> {
  try {
    const eventsJson = await storage.getItem<string>(`local:${ANALYTICS_EVENTS_KEY}`);
    return eventsJson ? JSON.parse(eventsJson) : [];
  } catch (error) {
    console.error('[Analytics] Failed to get events:', error);
    return [];
  }
}

/**
 * Get usage statistics
 */
export async function getUsageStats(): Promise<UsageStats | null> {
  try {
    const statsJson = await storage.getItem<string>(`local:${ANALYTICS_STATS_KEY}`);
    return statsJson ? JSON.parse(statsJson) : null;
  } catch (error) {
    console.error('[Analytics] Failed to get stats:', error);
    return null;
  }
}

/**
 * Export analytics data
 */
export async function exportAnalyticsData(): Promise<{ events: AnalyticsEvent[], stats: UsageStats | null }> {
  const events = await getAnalyticsEvents();
  const stats = await getUsageStats();
  return { events, stats };
}

/**
 * Clear analytics data
 */
export async function clearAnalyticsData(): Promise<void> {
  try {
    await storage.removeItem(`local:${ANALYTICS_EVENTS_KEY}`);
    await storage.removeItem(`local:${ANALYTICS_STATS_KEY}`);
  } catch (error) {
    console.error('[Analytics] Failed to clear data:', error);
  }
}

/**
 * Get analytics summary for display
 */
export async function getAnalyticsSummary(): Promise<{
  mostUsedButtons: Array<{ name: string; count: number }>;
  mostUsedTemplates: Array<{ name: string; count: number }>;
  mostViewedTabs: Array<{ name: string; count: number }>;
  topFeatures: Array<{ feature: string; count: number }>;
  totalEvents: number;
  sessionCount: number;
}> {
  const stats = await getUsageStats();
  const events = await getAnalyticsEvents();

  if (!stats) {
    return {
      mostUsedButtons: [],
      mostUsedTemplates: [],
      mostViewedTabs: [],
      topFeatures: [],
      totalEvents: 0,
      sessionCount: 0
    };
  }

  // Helper to convert object to sorted array
  const toSortedArray = (obj: Record<string, number>) =>
    Object.entries(obj)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

  // Count unique sessions
  const uniqueSessions = new Set(events.map(e => e.sessionId)).size;

  return {
    mostUsedButtons: toSortedArray(stats.buttonClicks),
    mostUsedTemplates: toSortedArray(stats.templateUsage),
    mostViewedTabs: toSortedArray(stats.tabViews),
    topFeatures: Object.entries(stats.featureUsage)
      .map(([feature, count]) => ({ feature, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    totalEvents: stats.totalEvents,
    sessionCount: uniqueSessions
  };
}

/**
 * Calculate time saved based on usage patterns
 * - Template click: 180 seconds saved
 * - Button with template: 60 seconds saved
 * - Email copy: 240 seconds saved
 */
export interface TimeSavingsData {
  totalSecondsSaved: number;
  totalMinutesSaved: number;
  totalHoursSaved: number;
  templateSavings: number; // in seconds
  buttonSavings: number; // in seconds
  emailSavings: number; // in seconds
  breakdownByCategory: Record<string, number>; // seconds by category
}

export async function calculateTimeSaved(): Promise<TimeSavingsData> {
  const events = await getAnalyticsEvents();

  let templateSavings = 0;
  let buttonSavings = 0;
  let emailSavings = 0;
  const breakdownByCategory: Record<string, number> = {};

  for (const event of events) {
    let savings = 0;

    if (event.category === EventCategory.TEMPLATE && event.action === EventAction.VIEW) {
      savings = 180; // Template usage
      templateSavings += savings;
    } else if (event.category === EventCategory.BUTTON && event.action === EventAction.CLICK) {
      savings = 60; // Button with template
      buttonSavings += savings;
    } else if (event.category === EventCategory.EMAIL && event.action === EventAction.COPY) {
      savings = 240; // Email copy
      emailSavings += savings;
    }

    if (savings > 0) {
      const categoryKey = event.category;
      breakdownByCategory[categoryKey] = (breakdownByCategory[categoryKey] || 0) + savings;
    }
  }

  const totalSecondsSaved = templateSavings + buttonSavings + emailSavings;

  return {
    totalSecondsSaved,
    totalMinutesSaved: Math.floor(totalSecondsSaved / 60),
    totalHoursSaved: Math.floor(totalSecondsSaved / 3600),
    templateSavings,
    buttonSavings,
    emailSavings,
    breakdownByCategory
  };
}

/**
 * Get efficiency trends over time
 */
export interface EfficiencyTrend {
  date: string;
  eventCount: number;
  timeSaved: number; // in seconds
  avgTimeSaved: number;
}

export async function getEfficiencyTrends(days: number = 30): Promise<EfficiencyTrend[]> {
  const events = await getAnalyticsEvents();
  const now = Date.now();
  const cutoffDate = now - (days * 24 * 60 * 60 * 1000);

  // Filter events within the time range
  const recentEvents = events.filter(e => e.timestamp >= cutoffDate);

  // Group by day
  const eventsByDay: Record<string, AnalyticsEvent[]> = {};

  for (const event of recentEvents) {
    const date = new Date(event.timestamp).toISOString().split('T')[0];
    if (!eventsByDay[date]) {
      eventsByDay[date] = [];
    }
    eventsByDay[date].push(event);
  }

  // Calculate trends
  const trends: EfficiencyTrend[] = [];

  for (const [date, dayEvents] of Object.entries(eventsByDay)) {
    let timeSaved = 0;

    for (const event of dayEvents) {
      if (event.category === EventCategory.TEMPLATE && event.action === EventAction.VIEW) {
        timeSaved += 180;
      } else if (event.category === EventCategory.BUTTON && event.action === EventAction.CLICK) {
        timeSaved += 60;
      } else if (event.category === EventCategory.EMAIL && event.action === EventAction.COPY) {
        timeSaved += 240;
      }
    }

    trends.push({
      date,
      eventCount: dayEvents.length,
      timeSaved,
      avgTimeSaved: dayEvents.length > 0 ? timeSaved / dayEvents.length : 0
    });
  }

  return trends.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Get average time per email
 */
export async function getAverageEmailTime(): Promise<number> {
  const events = await getAnalyticsEvents();

  const emailEvents = events.filter(
    e => e.category === EventCategory.EMAIL && e.action === EventAction.COPY
  );

  if (emailEvents.length === 0) return 0;

  // Base time per email: 3-5 min average (240 seconds baseline)
  // Reduced by automation
  const baseTimePerEmail = 240; // seconds
  const savedTimePerEmail = 240; // What the extension saves

  // Actual time = base time - saved time
  return baseTimePerEmail - savedTimePerEmail;
}

// Convenience tracking functions
export const Analytics = {
  trackButtonClick: (buttonName: string, buttonId?: string) =>
    trackEvent(EventCategory.BUTTON, EventAction.CLICK, buttonName, undefined, { buttonId }),

  trackTemplateUsage: (templateName: string, templateId?: string) =>
    trackEvent(EventCategory.TEMPLATE, EventAction.VIEW, templateName, undefined, { templateId }),

  trackTabView: (tabName: string) =>
    trackEvent(EventCategory.TAB, EventAction.VIEW, tabName),

  trackEmailCopy: (templateType?: string) =>
    trackEvent(EventCategory.EMAIL, EventAction.COPY, templateType),

  trackSettingChange: (settingName: string, newValue: any) =>
    trackEvent(EventCategory.SETTING, EventAction.UPDATE, settingName, undefined, { newValue }),

  trackError: (errorMessage: string, errorContext?: string) =>
    trackEvent(EventCategory.ERROR, EventAction.ERROR, errorMessage, undefined, { context: errorContext }),

  trackPerformance: (operation: string, durationMs: number) =>
    trackEvent(EventCategory.PERFORMANCE, EventAction.LOAD, operation, durationMs),

  trackImport: (itemType: string, count: number) =>
    trackEvent(EventCategory.IMPORT_EXPORT, EventAction.IMPORT, itemType, count),

  trackExport: (itemType: string, count: number) =>
    trackEvent(EventCategory.IMPORT_EXPORT, EventAction.EXPORT, itemType, count),

  trackVariableCreate: (variableName: string) =>
    trackEvent(EventCategory.VARIABLE, EventAction.CREATE, variableName),

  trackNotificationTrigger: (notificationRule: string) =>
    trackEvent(EventCategory.NOTIFICATION, EventAction.VIEW, notificationRule),
};
