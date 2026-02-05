/**
 * Cross-Tab Element Picker Component
 *
 * Allows users to pick elements from ANY tab/window, not just the current page.
 * Shows a persistent badge/indicator that the user can click from their CRM or any other site.
 *
 * Flow:
 * 1. User clicks "Pick Element from Another Page"
 * 2. Badge appears in bottom-right of ALL tabs
 * 3. User switches to their CRM tab
 * 4. User clicks the badge to activate picker
 * 5. User selects element
 * 6. Result sent back to options page
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card';
import { Badge } from '@/components/badge';
import { Alert, AlertDescription } from '@/components/alert';
import { Input } from '@/components/input';
import { Label } from '@/components/label';
import {
  MousePointerClick,
  Target,
  CheckCircle2,
  AlertCircle,
  Copy,
  Sparkles,
  ExternalLink,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

interface CrossTabElementPickerProps {
  onSelectSelector: (selector: string) => void;
  currentSelector?: string;
}

interface PickedElement {
  selector: string;
  tagName: string;
  id?: string;
  classes: string[];
  textContent: string;
  attributes: Record<string, string>;
  pageUrl: string;
  pageTitle: string;
}

export const CrossTabElementPicker: React.FC<CrossTabElementPickerProps> = ({
  onSelectSelector,
  currentSelector
}) => {
  const [isPicking, setIsPicking] = useState(false);
  const [pickedElement, setPickedElement] = useState<PickedElement | null>(null);
  const [testSelector, setTestSelector] = useState(currentSelector || '');
  const [waitingForSelection, setWaitingForSelection] = useState(false);

  useEffect(() => {
    if (currentSelector) {
      setTestSelector(currentSelector);
    }
  }, [currentSelector]);

  // Listen for element selection from content script
  useEffect(() => {
    const handleMessage = (message: any) => {
      if (message.action === 'element-picker-result') {
        setPickedElement(message.element);
        setTestSelector(message.element.selector);
        setWaitingForSelection(false);
        setIsPicking(false);
        toast.success(`Element selected from: ${message.element.pageTitle}`);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  /**
   * Start cross-tab element picking mode
   */
  const startCrossTabPicking = async () => {
    try {
      setIsPicking(true);
      setWaitingForSelection(true);

      // Send message to background script to activate picker on all tabs
      chrome.runtime.sendMessage({
        action: 'start-element-picker-mode'
      }, (response) => {
        if (response?.success) {
          toast.success(
            'Element Picker Active! Go to your CRM tab and click the blue badge in the bottom-right corner.',
            { duration: 8000 }
          );
        }
      });
    } catch (error) {
      toast.error('Failed to start element picker');
      setIsPicking(false);
      setWaitingForSelection(false);
    }
  };

  /**
   * Cancel element picking
   */
  const cancelPicking = () => {
    chrome.runtime.sendMessage({
      action: 'cancel-element-picker'
    });

    setIsPicking(false);
    setWaitingForSelection(false);
    toast.info('Element picker cancelled');
  };

  /**
   * Test selector on current active tab
   */
  const testSelectorOnPage = async () => {
    if (!testSelector.trim()) {
      toast.error('Please enter a selector to test');
      return;
    }

    try {
      // Get active tab
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!activeTab.id) {
        toast.error('No active tab found');
        return;
      }

      // Send test message to active tab
      chrome.tabs.sendMessage(activeTab.id, {
        action: 'test-selector',
        selector: testSelector
      }, (response) => {
        if (response?.success) {
          if (response.count === 0) {
            toast.error('Selector found no elements');
          } else if (response.count === 1) {
            toast.success('Selector found 1 element');
          } else {
            toast.warning(`Selector found ${response.count} elements`);
          }
        } else {
          toast.error('Failed to test selector');
        }
      });
    } catch (error) {
      toast.error('Failed to test selector');
    }
  };

  const generateAlternatives = (element: PickedElement): string[] => {
    const alternatives: string[] = [];

    if (element.id) {
      alternatives.push(`#${element.id}`);
    }

    if (element.classes.length > 0) {
      alternatives.push(`.${element.classes.join('.')}`);
      element.classes.slice(0, 3).forEach(cls => {
        alternatives.push(`.${cls}`);
      });
    }

    if (element.id) {
      alternatives.push(`${element.tagName.toLowerCase()}#${element.id}`);
    }

    if (element.classes.length > 0) {
      alternatives.push(`${element.tagName.toLowerCase()}.${element.classes[0]}`);
    }

    Object.entries(element.attributes).forEach(([key, value]) => {
      if (key !== 'class' && key !== 'id' && value) {
        alternatives.push(`[${key}="${value}"]`);
        alternatives.push(`${element.tagName.toLowerCase()}[${key}="${value}"]`);
      }
    });

    alternatives.push(element.tagName.toLowerCase());

    return Array.from(new Set(alternatives));
  };

  const useSelector = (selector: string) => {
    setTestSelector(selector);
    onSelectSelector(selector);
    toast.success('Selector applied!');
  };

  const copySelector = (selector: string) => {
    navigator.clipboard.writeText(selector);
    toast.success('Selector copied!');
  };

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Cross-Tab Element Selector
        </CardTitle>
        <CardDescription>
          Pick elements from ANY tab - your CRM, support portal, or any website
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Picking Buttons */}
        <div className="flex gap-2">
          {!waitingForSelection ? (
            <Button
              type="button"
              onClick={startCrossTabPicking}
              disabled={isPicking}
              className="flex-1"
              variant="default"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Pick Element from Another Page
            </Button>
          ) : (
            <div className="flex-1 space-y-2">
              <Alert className="bg-primary/10 border-primary">
                <Zap className="h-4 w-4 text-primary animate-pulse" />
                <AlertDescription className="text-sm">
                  <strong>Element Picker Active!</strong>
                  <p className="mt-1">
                    1. Switch to your CRM or target website tab
                    <br />
                    2. Click the blue "Pick Element" badge in the bottom-right corner
                    <br />
                    3. Click on any element to select it
                  </p>
                </AlertDescription>
              </Alert>
              <Button
                type="button"
                onClick={cancelPicking}
                variant="outline"
                className="w-full"
              >
                Cancel Selection
              </Button>
            </div>
          )}
        </div>

        {/* Selector Input and Test */}
        <div className="space-y-2">
          <Label htmlFor="selector-test">CSS Selector</Label>
          <div className="flex gap-2">
            <Input
              id="selector-test"
              value={testSelector}
              onChange={(e) => setTestSelector(e.target.value)}
              placeholder=".class-name or #element-id or [data-attr='value']"
              className="font-mono text-sm"
            />
            <Button
              type="button"
              onClick={testSelectorOnPage}
              disabled={!testSelector.trim()}
              variant="outline"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Test
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Test will check the selector on your currently active tab
          </p>
        </div>

        {/* Picked Element Info */}
        {pickedElement && (
          <div className="space-y-3 p-4 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-sm">Selected Element</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  From: {pickedElement.pageTitle}
                </p>
              </div>
              <Badge variant="secondary">{pickedElement.tagName}</Badge>
            </div>

            {/* Element Details */}
            <div className="space-y-2 text-sm">
              {pickedElement.pageUrl && (
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground min-w-[60px]">URL:</span>
                  <code className="bg-background px-2 py-0.5 rounded text-xs truncate flex-1">
                    {pickedElement.pageUrl}
                  </code>
                </div>
              )}

              {pickedElement.id && (
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground min-w-[60px]">ID:</span>
                  <code className="bg-background px-2 py-0.5 rounded text-xs">
                    {pickedElement.id}
                  </code>
                </div>
              )}

              {pickedElement.classes.length > 0 && (
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground min-w-[60px]">Classes:</span>
                  <div className="flex flex-wrap gap-1">
                    {pickedElement.classes.map((cls, idx) => (
                      <code
                        key={idx}
                        className="bg-background px-2 py-0.5 rounded text-xs"
                      >
                        {cls}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {pickedElement.textContent && (
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground min-w-[60px]">Text:</span>
                  <span className="text-xs truncate">
                    {pickedElement.textContent.slice(0, 100)}
                  </span>
                </div>
              )}
            </div>

            {/* Alternative Selectors */}
            <div className="space-y-2">
              <Label className="text-xs">Suggested Selectors:</Label>
              <div className="space-y-1">
                {generateAlternatives(pickedElement).slice(0, 6).map((selector, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2 bg-background rounded hover:bg-accent/50 transition-colors"
                  >
                    <code className="text-xs font-mono flex-1 truncate">
                      {selector}
                    </code>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => copySelector(selector)}
                        className="h-7 w-7 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => useSelector(selector)}
                        className="h-7 px-2"
                      >
                        Use
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Help Text */}
        <Alert>
          <AlertDescription className="text-xs space-y-1">
            <p><strong>How to use Cross-Tab Picker:</strong></p>
            <ol className="list-decimal list-inside ml-2 space-y-0.5">
              <li>Click "Pick Element from Another Page"</li>
              <li>Navigate to your CRM or target website in another tab</li>
              <li>Click the blue badge that appears in the bottom-right</li>
              <li>Click the element you want to select</li>
              <li>The selector will be automatically filled in here!</li>
            </ol>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
};

export default CrossTabElementPicker;
