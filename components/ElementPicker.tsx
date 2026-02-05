/**
 * Element Picker Component
 *
 * Interactive tool to help users select HTML elements from web pages
 * and automatically generate CSS selectors.
 *
 * Solves the major UX problem of manually writing CSS selectors.
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card';
import { Badge } from '@/components/badge';
import { Alert, AlertDescription } from '@/components/alert';
import { Input } from '@/components/input';
import { Label } from '@/components/label';
import { MousePointerClick, Target, CheckCircle2, AlertCircle, Copy, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { sendToContentScript } from '@/lib/messaging';

interface ElementPickerProps {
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
}

/**
 * Element Picker - Interactive CSS Selector Tool
 */
export const ElementPicker: React.FC<ElementPickerProps> = ({
  onSelectSelector,
  currentSelector
}) => {
  const [isPicking, setIsPicking] = useState(false);
  const [pickedElement, setPickedElement] = useState<PickedElement | null>(null);
  const [testSelector, setTestSelector] = useState(currentSelector || '');
  const [testResult, setTestResult] = useState<{ found: boolean; count: number } | null>(null);
  const [isTestingcol, setIsTestingcol] = useState(false);

  useEffect(() => {
    if (currentSelector) {
      setTestSelector(currentSelector);
    }
  }, [currentSelector]);

  /**
   * Start interactive element picking mode
   */
  const startPicking = async () => {
    try {
      setIsPicking(true);
      toast.info('Click on any element on the page to select it');

      // Send message to content script to enable picker mode
      const response = await sendToContentScript({
        name: 'start-element-picker',
        body: {}
      });

      if (response?.success && response.element) {
        setPickedElement(response.element);
        setTestSelector(response.element.selector);
        toast.success('Element selected!');
      }
    } catch (error) {
      toast.error('Failed to start element picker');
    } finally {
      setIsPicking(false);
    }
  };

  /**
   * Test if a CSS selector finds elements on the page
   */
  const testSelectorOnPage = async () => {
    if (!testSelector.trim()) {
      toast.error('Please enter a selector to test');
      return;
    }

    setIsTestingcol(true);
    try {
      const response = await sendToContentScript({
        name: 'test-selector',
        body: { selector: testSelector }
      });

      if (response?.success) {
        setTestResult({
          found: response.count > 0,
          count: response.count
        });

        if (response.count === 0) {
          toast.error('Selector found no elements');
        } else if (response.count === 1) {
          toast.success('Selector found 1 element');
        } else {
          toast.warning(`Selector found ${response.count} elements. Consider making it more specific.`);
        }
      }
    } catch (error) {
      toast.error('Failed to test selector');
      setTestResult(null);
    } finally {
      setIsTestingcol(false);
    }
  };

  /**
   * Generate alternative selectors for the picked element
   */
  const generateAlternatives = (element: PickedElement): string[] => {
    const alternatives: string[] = [];

    // ID selector (most specific)
    if (element.id) {
      alternatives.push(`#${element.id}`);
    }

    // Class selectors
    if (element.classes.length > 0) {
      alternatives.push(`.${element.classes.join('.')}`);
      // Individual classes
      element.classes.slice(0, 3).forEach(cls => {
        alternatives.push(`.${cls}`);
      });
    }

    // Tag with ID
    if (element.id) {
      alternatives.push(`${element.tagName.toLowerCase()}#${element.id}`);
    }

    // Tag with first class
    if (element.classes.length > 0) {
      alternatives.push(`${element.tagName.toLowerCase()}.${element.classes[0]}`);
    }

    // Attribute selectors
    Object.entries(element.attributes).forEach(([key, value]) => {
      if (key !== 'class' && key !== 'id' && value) {
        alternatives.push(`[${key}="${value}"]`);
        alternatives.push(`${element.tagName.toLowerCase()}[${key}="${value}"]`);
      }
    });

    // Tag selector (least specific)
    alternatives.push(element.tagName.toLowerCase());

    // Remove duplicates and return
    return Array.from(new Set(alternatives));
  };

  const useSelector = (selector: string) => {
    setTestSelector(selector);
    onSelectSelector(selector);
    toast.success('Selector applied!');
  };

  const copySelector = (selector: string) => {
    navigator.clipboard.writeText(selector);
    toast.success('Selector copied to clipboard!');
  };

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Element Selector Helper
        </CardTitle>
        <CardDescription>
          Click elements on the page or enter a CSS selector to test
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Interactive Picker Button */}
        <div className="flex gap-2">
          <Button
            type="button"
            onClick={startPicking}
            disabled={isPicking}
            className="flex-1"
            variant="default"
          >
            <MousePointerClick className="mr-2 h-4 w-4" />
            {isPicking ? 'Click on element...' : 'Pick Element from Page'}
          </Button>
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
              disabled={isTestingcol || !testSelector.trim()}
              variant="outline"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              {isTestingcol ? 'Testing...' : 'Test'}
            </Button>
          </div>

          {/* Test Result */}
          {testResult !== null && (
            <Alert variant={testResult.found ? 'default' : 'destructive'} className="mt-2">
              {testResult.found ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>
                {testResult.found
                  ? `Found ${testResult.count} element${testResult.count !== 1 ? 's' : ''}`
                  : 'No elements found'}
                {testResult.count > 1 && ' - Consider using a more specific selector'}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Picked Element Info */}
        {pickedElement && (
          <div className="space-y-3 p-4 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm">Selected Element</h4>
              <Badge variant="secondary">{pickedElement.tagName}</Badge>
            </div>

            {/* Element Details */}
            <div className="space-y-2 text-sm">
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
            <p><strong>Pro tip:</strong> More specific selectors are better. ID selectors (#) are most reliable.</p>
            <p>Common selector examples:</p>
            <ul className="list-disc list-inside ml-2 space-y-0.5">
              <li><code className="bg-muted px-1 rounded">#customer-name</code> - Element with ID</li>
              <li><code className="bg-muted px-1 rounded">.form-input</code> - Element with class</li>
              <li><code className="bg-muted px-1 rounded">[data-field="email"]</code> - Element with attribute</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
};

export default ElementPicker;
