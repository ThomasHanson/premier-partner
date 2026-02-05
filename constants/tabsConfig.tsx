import { lazy } from 'react';
import initContactTemplate from 'url:../../assets/templates/default/initContactTemplate.html'
import eTicketTemplate from 'url:../../assets/templates/default/eTicketTemplate.html'

// Lazy load tab components for better code splitting
const InitContactTab = lazy(() => import('@/components/tabs/InitContactTab'));
const ETicketTab = lazy(() => import('@/components/tabs/ETicketTab'));
const InternalTab = lazy(() => import('@/components/tabs/InternalTab'));
const TrackingTab = lazy(() => import('@/components/tabs/TrackingTab'));
const ClaymoreTab = lazy(() => import('@/components/tabs/ClaymoreTab'));
const ExtrasTab = lazy(() => import('@/components/tabs/ExtrasTab'));

export interface TabConfig {
  value: string;
  label: string;
  component: React.ComponentType;
  layout?: 'email' | 'default';
  isDefault?: boolean;
  baseTemplate?: string;
  allowMultipleChoices?: boolean;
}

export const TABS_CONFIG: TabConfig[] = [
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
    allowMultipleChoices: false, // Restrict to single choice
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