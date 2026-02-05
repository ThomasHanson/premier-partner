/**
 * Background Service Worker
 *
 * Handles cross-tab communication for element picker
 */

import { storage } from 'wxt/storage';

export default defineBackground(() => {
    console.log('[Background] Extension loaded', { id: browser.runtime.id });

    // Listen for messages from extension pages
    browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'start-element-picker-mode') {
            // Store the picker state so content scripts know to activate
            storage.setItem('local:element_picker_active', 'true');
            storage.setItem('local:element_picker_requester_tab', sender.tab?.id || 'unknown');

            // Send message to all tabs to activate picker mode
            browser.tabs.query({}).then((tabs) => {
                tabs.forEach(tab => {
                    if (tab.id) {
                        browser.tabs.sendMessage(tab.id, {
                            action: 'activate-element-picker'
                        }).catch(() => {
                            // Ignore errors for tabs without content script
                        });
                    }
                });
            });

            sendResponse({ success: true });
            return true;
        }

        if (request.action === 'element-selected') {
            // Element was selected, broadcast to options page
            storage.setItem('local:element_picker_active', 'false');
            storage.setItem('local:selected_element', JSON.stringify(request.element));

            // Send message to options page
            browser.runtime.sendMessage({
                action: 'element-picker-result',
                element: request.element
            });

            sendResponse({ success: true });
            return true;
        }

        if (request.action === 'cancel-element-picker') {
            storage.setItem('local:element_picker_active', 'false');

            // Send cancel message to all tabs
            browser.tabs.query({}).then((tabs) => {
                tabs.forEach(tab => {
                    if (tab.id) {
                        browser.tabs.sendMessage(tab.id, {
                            action: 'deactivate-element-picker'
                        }).catch(() => { });
                    }
                });
            });

            sendResponse({ success: true });
            return true;
        }

        return false;
    });

    // Keep service worker alive
    browser.runtime.onInstalled.addListener(() => {
        console.log('[Background] Extension installed/updated');
    });
});
