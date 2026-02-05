/**
 * Element Picker Utility
 *
 * Provides visual element selection functionality for the content script.
 * Allows users to click on any element on the page to select it.
 */

import { ELEMENT_PICKER } from './constants';

export interface ElementInfo {
  selector: string;
  tagName: string;
  id?: string;
  classes: string[];
  textContent: string;
  attributes: Record<string, string>;
}

interface ElementPickerOptions {
  highlightColor?: string;
  overlayMessage?: string;
}

/**
 * Generate a unique CSS selector for an element
 * Priority: ID > unique class > data attributes > nth-child
 */
function generateSelector(element: HTMLElement): string {
  // Priority: ID
  if (element.id) {
    return `#${element.id}`;
  }

  // Try classes
  if (element.className) {
    const classes = Array.from(element.classList).filter(c => c.trim());
    if (classes.length > 0) {
      const selector = `.${classes.join('.')}`;
      if (document.querySelectorAll(selector).length === 1) {
        return selector;
      }
    }
  }

  // Check for unique data attributes
  for (const attr of element.attributes) {
    if (attr.name.startsWith('data-')) {
      const selector = `[${attr.name}="${attr.value}"]`;
      if (document.querySelectorAll(selector).length === 1) {
        return selector;
      }
    }
  }

  // Fallback to tag with nth-child
  const parent = element.parentElement;
  if (parent) {
    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(element) + 1;
    return `${parent.tagName.toLowerCase()} > ${element.tagName.toLowerCase()}:nth-child(${index})`;
  }

  return element.tagName.toLowerCase();
}

/**
 * Get all attributes of an element (excluding class and id)
 */
function getElementAttributes(element: HTMLElement): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const attr of element.attributes) {
    if (attr.name !== 'class' && attr.name !== 'id') {
      attrs[attr.name] = attr.value;
    }
  }
  return attrs;
}

/**
 * Start the element picker mode
 * Returns a Promise that resolves with the selected element's info
 */
export function startElementPicker(options: ElementPickerOptions = {}): Promise<ElementInfo> {
  const {
    highlightColor = ELEMENT_PICKER.HIGHLIGHT_COLOR,
    overlayMessage = 'Click on any element to select it (ESC to cancel)'
  } = options;

  return new Promise<ElementInfo>((resolve, reject) => {
    let overlay: HTMLDivElement | null = null;
    let highlightBox: HTMLDivElement | null = null;

    const cleanup = () => {
      if (overlay) overlay.remove();
      if (highlightBox) highlightBox.remove();
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleEscape);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target || target === overlay || target === highlightBox) return;

      const rect = target.getBoundingClientRect();

      if (!highlightBox) {
        highlightBox = document.createElement('div');
        highlightBox.style.cssText = `
          position: fixed;
          border: 2px solid ${highlightColor};
          background: ${highlightColor}1a;
          pointer-events: none;
          z-index: ${ELEMENT_PICKER.HIGHLIGHT_Z_INDEX};
          transition: all 0.1s ease;
        `;
        document.body.appendChild(highlightBox);
      }

      highlightBox.style.top = rect.top + 'px';
      highlightBox.style.left = rect.left + 'px';
      highlightBox.style.width = rect.width + 'px';
      highlightBox.style.height = rect.height + 'px';
    };

    const handleClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const target = e.target as HTMLElement;
      if (!target || target === overlay || target === highlightBox) return;

      const elementInfo: ElementInfo = {
        selector: generateSelector(target),
        tagName: target.tagName,
        id: target.id || undefined,
        classes: Array.from(target.classList),
        textContent: target.textContent?.trim().slice(0, 100) || '',
        attributes: getElementAttributes(target)
      };

      cleanup();
      resolve(elementInfo);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cleanup();
        reject(new Error('Cancelled by user'));
      }
    };

    // Create overlay
    overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.05);
      z-index: ${ELEMENT_PICKER.OVERLAY_Z_INDEX};
      cursor: crosshair;
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${highlightColor};
      font-size: 18px;
      font-weight: bold;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    overlay.textContent = overlayMessage;
    document.body.appendChild(overlay);

    // Add event listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleEscape);
  });
}

/**
 * Test a CSS selector by highlighting matching elements
 * Returns the count of matching elements
 */
export function testSelector(selector: string): { count: number; error?: string } {
  try {
    const elements = document.querySelectorAll(selector);

    // Highlight found elements briefly
    elements.forEach((el, idx) => {
      if (idx < ELEMENT_PICKER.MAX_HIGHLIGHT_COUNT) {
        const highlight = document.createElement('div');
        const rect = el.getBoundingClientRect();
        highlight.style.cssText = `
          position: fixed;
          top: ${rect.top}px;
          left: ${rect.left}px;
          width: ${rect.width}px;
          height: ${rect.height}px;
          border: 2px solid ${ELEMENT_PICKER.SUCCESS_COLOR};
          background: ${ELEMENT_PICKER.SUCCESS_COLOR}33;
          pointer-events: none;
          z-index: ${ELEMENT_PICKER.HIGHLIGHT_Z_INDEX};
        `;
        document.body.appendChild(highlight);
        setTimeout(() => highlight.remove(), ELEMENT_PICKER.HIGHLIGHT_DURATION);
      }
    });

    return { count: elements.length };
  } catch (error) {
    return { count: 0, error: error.message };
  }
}
