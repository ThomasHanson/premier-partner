/**
 * WXT messaging utilities to replace Plasmo's sendToContentScript
 */

interface MessageRequest {
  name: string;
  body?: any;
}

/**
 * Send a message to the content script and wait for a response
 * This replaces Plasmo's sendToContentScript function
 *
 * Tries multiple strategies to find a suitable tab:
 * 1. Active tab in current window
 * 2. Any tab with the extension's content script loaded
 * 3. Falls back to first available tab
 */
export async function sendToContentScript<TResponse = any>(
  request: MessageRequest
): Promise<TResponse> {
  try {
    // Strategy 1: Try the active tab first (most common case)
    let tabs = await chrome.tabs.query({ active: true, currentWindow: true });

    // Strategy 2: If no active tab or it's an extension page, find any regular tab
    if (!tabs.length || tabs[0].url?.startsWith('chrome-extension://')) {
      tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    }

    // Strategy 3: If still no tabs, try any tab at all
    if (!tabs.length) {
      tabs = await chrome.tabs.query({});
    }

    if (!tabs.length || !tabs[0]?.id) {
      throw new Error('No suitable tab found for content script communication');
    }

    // Send message to the first suitable tab
    const response = await chrome.tabs.sendMessage(tabs[0].id, request);

    return response as TResponse;
  } catch (error) {
    console.error('[Messaging] Error sending message to content script:', error);
    throw error;
  }
}

/**
 * Send a message to a specific tab's content script
 */
export async function sendToTab<TResponse = any>(
  tabId: number,
  request: MessageRequest
): Promise<TResponse> {
  try {
    const response = await chrome.tabs.sendMessage(tabId, request);
    return response as TResponse;
  } catch (error) {
    console.error(`[Messaging] Error sending message to tab ${tabId}:`, error);
    throw error;
  }
}

/**
 * Send a message to all tabs
 */
export async function sendToAllTabs(request: MessageRequest): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({});

    await Promise.allSettled(
      tabs.map(tab => {
        if (tab.id) {
          return chrome.tabs.sendMessage(tab.id, request);
        }
        return Promise.resolve();
      })
    );
  } catch (error) {
    console.error('[Messaging] Error sending message to all tabs:', error);
    throw error;
  }
}
