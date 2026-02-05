/**
 * Settings Sidebar Navigation
 *
 * Professional two-tier navigation for settings pages
 */

import React from 'react';
import { cn } from '@/lib/utils';
import {
  Settings,
  Palette,
  LayoutGrid,
  MousePointerClick,
  FileText,
  Database,
  Wand2,
  Bell,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  description?: string;
}

export interface NavCategory {
  id: string;
  label: string;
  items: NavItem[];
  color: string;
}

interface SettingsSidebarProps {
  activeItem: string;
  onItemClick: (itemId: string) => void;
  className?: string;
}

const navigationConfig: NavCategory[] = [
  {
    id: 'general',
    label: 'General',
    color: 'text-blue-600',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
        description: 'Core extension settings'
      },
      {
        id: 'appearance',
        label: 'Appearance',
        icon: Palette,
        description: 'Customize look and feel'
      },
    ]
  },
  {
    id: 'workspace',
    label: 'Workspace',
    color: 'text-emerald-600',
    items: [
      {
        id: 'tabs',
        label: 'Tabs',
        icon: LayoutGrid,
        description: 'Manage tab configuration'
      },
      {
        id: 'buttons',
        label: 'Buttons',
        icon: MousePointerClick,
        description: 'Create and organize buttons'
      },
      {
        id: 'templates',
        label: 'Templates',
        icon: FileText,
        description: 'Email templates'
      },
    ]
  },
  {
    id: 'automation',
    label: 'Automation',
    color: 'text-violet-600',
    items: [
      {
        id: 'variables',
        label: 'Variables',
        icon: Database,
        description: 'Dynamic data fields'
      },
      {
        id: 'formatters',
        label: 'Formatters',
        icon: Wand2,
        description: 'Data transformation rules'
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
        description: 'Alert rules and conditions'
      },
    ]
  },
  {
    id: 'insights',
    label: 'Insights',
    color: 'text-amber-600',
    items: [
      {
        id: 'analytics',
        label: 'Analytics',
        icon: BarChart3,
        description: 'Usage analytics dashboard'
      },
      {
        id: 'usage',
        label: 'Usage Stats',
        icon: TrendingUp,
        description: 'Track your efficiency'
      },
    ]
  }
];

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  activeItem,
  onItemClick,
  className
}) => {
  return (
    <div className={cn('w-64 border-r bg-muted/30', className)}>
      <ScrollArea className="h-full py-6 px-3">
        <div className="space-y-6">
          {navigationConfig.map((category) => (
            <div key={category.id} className="space-y-2">
              {/* Category Header */}
              <div className="px-3 mb-3">
                <h2 className={cn(
                  'text-xs font-bold uppercase tracking-wider',
                  category.color
                )}>
                  {category.label}
                </h2>
              </div>

              {/* Category Items */}
              <div className="space-y-1">
                {category.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeItem === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => onItemClick(item.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                        'hover:bg-accent hover:text-accent-foreground',
                        isActive
                          ? 'bg-accent text-accent-foreground shadow-sm'
                          : 'text-muted-foreground'
                      )}
                      title={item.description}
                    >
                      <Icon className={cn(
                        'h-4 w-4 flex-shrink-0',
                        isActive && category.color
                      )} />
                      <span className="flex-1 text-left truncate">
                        {item.label}
                      </span>
                      {item.badge && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {item.badge}
                        </Badge>
                      )}
                      {isActive && (
                        <div className={cn(
                          'w-1 h-6 rounded-full absolute right-0',
                          category.color.replace('text-', 'bg-')
                        )} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Separator after each category except last */}
              {category.id !== 'insights' && (
                <Separator className="my-4" />
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default SettingsSidebar;
