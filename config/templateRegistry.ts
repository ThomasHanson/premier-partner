import {
    BUNDLED_TEMPLATE_HTML_STRINGS,
    DEFAULT_BUNDLED_TEMPLATE_DEFINITIONS
} from './generatedBundledTemplates'; // Import from the auto-generated file

// This is your original type definition, unchanged.
export interface InternalEmailDetails {
    subject: string;
    to: string;
    cc?: string;
    bcc?: string;
}

// This is your original type definition, unchanged.
export interface TemplateConfigDefinition {
    templateId: string;
    isBundled: boolean;
    filePathForReference?: string;
    name: string;
    description: string;
    defaultTargetSlot?: string; // Format: "layoutTemplateId::slotId"
    isInternal?: boolean;
    internalEmailDetails?: InternalEmailDetails;
}

// This is your original type definition, unchanged.
export interface UserStoredTemplateConfig extends TemplateConfigDefinition {
    htmlContent?: string;
    userOverrides?: {
        name?: string;
        description?: string;
    };
    isEnabled?: boolean;
    lastModified?: string;
}


// --- Accessing Bundled Template Data ---
// This logic remains the same.

/**
 * Retrieves the HTML content string for a bundled template.
 * @param templateId The ID of the bundled template.
 * @returns The HTML string or undefined if not found.
 */
export function getBundledTemplateHtml(templateId: string): string | undefined {
    return BUNDLED_TEMPLATE_HTML_STRINGS[templateId];
}

/**
 * Provides the default configurations/schemas for all bundled templates.
 */
export function getDefaultBundledTemplateConfigs(): TemplateConfigDefinition[] {
    return DEFAULT_BUNDLED_TEMPLATE_DEFINITIONS;
}

/*
================================================================================
File: config/generatedBundledTemplates.ts (Updated Example)
================================================================================
Description:
Example of how you would define a layout and a partial using your original types.
The presence of `{{SLOT:*}}` in the layout's HTML is what makes it a layout.
*/

/*
// Example HTML for default/lenovoPremierLayout.html
<!DOCTYPE html>
<html>
<body>
    <p>Thank you for contacting Lenovo Premier Technical Support...</p>
    <br>
    <!-- This template is IDENTIFIED as a layout because it contains this SLOT tag -->
    {{SLOT:main_content}}
    <br>
    <p>If you have any questions, please feel free to contact me directly.</p>
</body>
</html>
*/

/*
// Example HTML for default/partsOrdered.html
<p>The following parts have been ordered for your case:</p>
<ul><li>Part #123</li></ul>
*/


// export const DEFAULT_BUNDLED_TEMPLATE_DEFINITIONS: TemplateConfigDefinition[] = [
//   {
//     templateId: 'default/lenovoPremierLayout',
//     isBundled: true,
//     filePathForReference: 'default/lenovoPremierLayout.html',
//     name: 'Lenovo Premier Support Email (Layout)',
//     description: 'Main email structure with slots for custom content.',
//     // Note: There is NO `isLayout` flag here.
//     defaultTargetSlot: undefined, // Layouts don't target slots.
//   },
//   {
//     templateId: 'default/partsOrdered',
//     isBundled: true,
//     filePathForReference: 'default/partsOrdered.html',
//     name: 'Parts Ordered Confirmation',
//     description: 'A snippet confirming which parts have been ordered for a case.',
//     // This "Partial" targets the 'main_content' slot within the 'lenovoPremierLayout' template.
//     defaultTargetSlot: 'default/lenovoPremierLayout::main_content',
//   }
// ];
