import type { ComponentType } from 'react';
import InitContactTab from '@/components/tabs/InitContactTab';
import ETicketTab from '@/components/tabs/ETicketTab';
import InternalTab from '@/components/tabs/InternalTab';
import TrackingTab from '@/components/tabs/TrackingTab';
import ClaymoreTab from '@/components/tabs/ClaymoreTab';
import ExtrasTab from '@/components/tabs/ExtrasTab';
import initContactTemplate from '@/assets/templates/default/initContactTemplate.html?url';
import eTicketTemplate from '@/assets/templates/default/eTicketTemplate.html?url';

// This interface defines the shape for a hard-coded, bundled tab.
export interface BundledTabDefinition {
    value: string;
    label: string;
    component: ComponentType<any>;
    layout: 'email' | 'default';
    isDefault?: boolean;
    baseTemplate?: string;
    allowMultipleChoices?: boolean;
}

const BUNDLED_TABS: BundledTabDefinition[] = [
  {
    value: 'initContact',
    label: 'Initial Contact',
    component: InitContactTab,
    layout: 'email',
    isDefault: true,
    baseTemplate: initContactTemplate,
    allowMultipleChoices: true,
  },
  {
    value: 'eTicket',
    label: 'e-Ticket',
    component: ETicketTab,
    layout: 'email',
    baseTemplate: eTicketTemplate,
    allowMultipleChoices: true,
  },
  {
    value: 'internal',
    label: 'Internal',
    component: InternalTab,
    layout: 'email',
    allowMultipleChoices: false,
  },
  { 
    value: 'tracking', 
    label: 'Tracking', 
    component: TrackingTab, 
    layout: 'default',
  },
  { 
    value: 'claymore', 
    label: 'Claymore', 
    component: ClaymoreTab, 
    layout: 'default',
  },
  { 
    value: 'extras', 
    label: 'Extras', 
    component: ExtrasTab, 
    layout: 'default',
  },
];

/**
 * Provides the default configurations for all bundled tabs.
 * The useTabs hook calls this function to get the base settings.
 */
export const getDefaultBundledTabConfigs = (): BundledTabDefinition[] => {
    return BUNDLED_TABS;
};
