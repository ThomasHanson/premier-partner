/**
 * Centralized Logging Utility
 *
 * Replaces console.log/warn/error throughout the application.
 * Provides structured logging with automatic analytics tracking.
 * Can be configured to enable/disable logging in production.
 */

import { Analytics, EventCategory, EventAction } from './analytics';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

interface LogConfig {
  enableConsole: boolean;
  enableAnalytics: boolean;
  minLevel: LogLevel;
}

// Default configuration - can be changed based on environment
const config: LogConfig = {
  enableConsole: process.env.NODE_ENV !== 'production',
  enableAnalytics: true,
  minLevel: LogLevel.INFO
};

const logLevelPriority: Record<LogLevel, number> = {
  [LogLevel.DEBUG]: 0,
  [LogLevel.INFO]: 1,
  [LogLevel.WARN]: 2,
  [LogLevel.ERROR]: 3
};

/**
 * Check if a log level should be output
 */
function shouldLog(level: LogLevel): boolean {
  return logLevelPriority[level] >= logLevelPriority[config.minLevel];
}

/**
 * Format log message with timestamp and context
 */
function formatMessage(level: LogLevel, context: string, message: string): string {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level.toUpperCase()}] [${context}] ${message}`;
}

/**
 * Core logging function
 */
function log(
  level: LogLevel,
  context: string,
  message: string,
  data?: any,
  trackAnalytics: boolean = false
): void {
  if (!shouldLog(level)) return;

  const formattedMessage = formatMessage(level, context, message);

  // Console output (development only)
  if (config.enableConsole) {
    const consoleMethod = level === LogLevel.ERROR ? 'error' :
                         level === LogLevel.WARN ? 'warn' :
                         level === LogLevel.DEBUG ? 'debug' : 'log';

    if (data !== undefined) {
      console[consoleMethod](formattedMessage, data);
    } else {
      console[consoleMethod](formattedMessage);
    }
  }

  // Track errors in analytics
  if (config.enableAnalytics && level === LogLevel.ERROR) {
    Analytics.trackError(message, context);
  }

  // Track specific events if requested
  if (config.enableAnalytics && trackAnalytics) {
    // Custom analytics tracking based on context
  }
}

/**
 * Logger object with convenience methods
 */
export const Logger = {
  /**
   * Debug-level logging (development only)
   */
  debug: (context: string, message: string, data?: any) => {
    log(LogLevel.DEBUG, context, message, data);
  },

  /**
   * Informational logging
   */
  info: (context: string, message: string, data?: any) => {
    log(LogLevel.INFO, context, message, data);
  },

  /**
   * Warning logging
   */
  warn: (context: string, message: string, data?: any) => {
    log(LogLevel.WARN, context, message, data);
  },

  /**
   * Error logging (automatically tracked in analytics)
   */
  error: (context: string, message: string, error?: Error | any) => {
    const errorData = error instanceof Error ? {
      name: error.name,
      message: error.message,
      stack: error.stack
    } : error;

    log(LogLevel.ERROR, context, message, errorData);
  },

  /**
   * Performance logging with timing
   */
  performance: (context: string, operation: string, startTime: number) => {
    const duration = Date.now() - startTime;
    log(LogLevel.INFO, context, `${operation} completed in ${duration}ms`);

    if (config.enableAnalytics) {
      Analytics.trackPerformance(operation, duration);
    }
  },

  /**
   * User action logging (with analytics)
   */
  userAction: (context: string, action: string, label?: string, metadata?: any) => {
    log(LogLevel.INFO, context, `User action: ${action}${label ? ` - ${label}` : ''}`, metadata, true);
  },

  /**
   * Configure logger
   */
  configure: (newConfig: Partial<LogConfig>) => {
    Object.assign(config, newConfig);
  },

  /**
   * Get current configuration
   */
  getConfig: (): LogConfig => ({ ...config })
};

/**
 * Create a scoped logger for a specific component/module
 */
export function createLogger(defaultContext: string) {
  return {
    debug: (message: string, data?: any) => Logger.debug(defaultContext, message, data),
    info: (message: string, data?: any) => Logger.info(defaultContext, message, data),
    warn: (message: string, data?: any) => Logger.warn(defaultContext, message, data),
    error: (message: string, error?: Error | any) => Logger.error(defaultContext, message, error),
    performance: (operation: string, startTime: number) => Logger.performance(defaultContext, operation, startTime),
    userAction: (action: string, label?: string, metadata?: any) => Logger.userAction(defaultContext, action, label, metadata)
  };
}

// Export default instance
export default Logger;
