import { useState } from "react";
import { createRoot } from "react-dom/client";
import { createLogger } from '@/lib/logger';
import { startElementPicker, testSelector } from '@/lib/elementPicker';
import type { AppVariable, UserDefinedFormatter } from "@/types/variables";
import type { z } from "zod";
import type { FormSchema } from "@/hooks/useUserPreferences";
import { processVariables } from "@/lib/VariableProcessor";

export default defineContentScript({
    matches: ['<all_urls>'],
    allFrames: true,

    async main(ctx) {
        const logger = createLogger('ContentScript');
        // Create UI container for cross-tab badge
        const ui = await createShadowRootUi(ctx, {
            name: 'content-script-badge',
            position: 'inline',
            onMount: (container) => {
                const root = createRoot(container);
                root.render(<BadgeComponent logger={logger} />);
                return root;
            },
            onRemove: (root) => {
                root?.unmount();
            },
        });

        // Mount the UI
        ui.mount();

        // Listen for runtime messages
        browser.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
            // --- Listener for Processing Variables ---
            if (request.name === "process-variables") {
                logger.debug('Received process-variables request', request.body);
                const { variables, userDefinedFormatters, preferences } = request.body;

                try {
                    const startTime = Date.now();
                    const resolvedValues = await processVariables(
                        variables,
                        userDefinedFormatters,
                        preferences
                    );

                    const resolvedValuesObject = Object.fromEntries(resolvedValues);

                    logger.debug('Processed variables successfully', resolvedValuesObject);
                    logger.performance('Variable resolution', startTime);

                    sendResponse({ success: true, data: resolvedValuesObject });
                } catch (error: any) {
                    logger.error('Error processing variables', error);
                    sendResponse({ success: false, error: error.message });
                }
                return true;
            }

            // --- Listener for Querying Initial Page Data ---
            if (request.name === "query-payload-data") {
                logger.debug('Received query-payload-data request');
                const contactData = {
                    name: "John Doe (from page)",
                    email: document?.title || "Page title not found",
                    phoneNum: "1234567890",
                };
                sendResponse({
                    contact: contactData
                });
                return true;
            }

            // --- Listener for Element Picker ---
            if (request.name === "start-element-picker") {
                logger.debug('Starting element picker mode');

                try {
                    const element = await startElementPicker();
                    sendResponse({ success: true, element });
                } catch (error: any) {
                    logger.error('Element picker error', error);
                    sendResponse({ success: false, error: error.message });
                }
                return true;
            }

            // --- Listener for Testing Selector ---
            if (request.name === "test-selector") {
                logger.debug('Testing selector', request.body);
                try {
                    const { selector } = request.body;
                    const result = testSelector(selector);

                    if (result.error) {
                        sendResponse({ success: false, error: result.error, count: 0 });
                    } else {
                        sendResponse({ success: true, count: result.count });
                    }
                } catch (error: any) {
                    logger.error('Selector test error', error);
                    sendResponse({ success: false, error: error.message, count: 0 });
                }
                return true;
            }

            return false;
        });
    },
});

// Badge component for cross-tab element picker
function BadgeComponent({ logger }: { logger: ReturnType<typeof createLogger> }) {
    const [showBadge, setShowBadge] = useState(false);

    // Listen for messages to show/hide badge
    browser.runtime.onMessage.addListener((request) => {
        if (request.name === "show-cross-tab-badge") {
            logger.debug('Showing cross-tab element picker badge');
            setShowBadge(true);
            return true;
        }

        if (request.name === "hide-cross-tab-badge") {
            logger.debug('Hiding cross-tab element picker badge');
            setShowBadge(false);
            return true;
        }
    });

    const handleBadgeClick = async () => {
        try {
            logger.debug('Badge clicked, starting element picker');
            setShowBadge(false);

            const element = await startElementPicker();

            // Send element info back to options page via runtime message
            browser.runtime.sendMessage({
                action: 'cross-tab-element-selected',
                element
            });
        } catch (error) {
            logger.error('Badge click error', error);
        }
    };

    if (!showBadge) return null;

    return (
        <div
            onClick={handleBadgeClick}
            style={{
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                zIndex: 999999,
                padding: '12px 20px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                color: 'white',
                borderRadius: '12px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                animation: 'pulse 2s infinite'
            }}
            onMouseEnter={(e) => {
                (e.target as HTMLElement).style.transform = 'scale(1.05)';
                (e.target as HTMLElement).style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.5)';
            }}
            onMouseLeave={(e) => {
                (e.target as HTMLElement).style.transform = 'scale(1)';
                (e.target as HTMLElement).style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
            }}
        >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Pick Element
            <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
      `}</style>
        </div>
    );
}
