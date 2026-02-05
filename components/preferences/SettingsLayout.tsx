/**
 * Settings Layout
 *
 * Main layout wrapper for all settings pages with sidebar navigation
 */

import React, { useState, Suspense, lazy } from 'react';
import SettingsSidebar from './SettingsSidebar';
import { Toaster } from '@/components/ui/sonner';
import { ManagementPageSkeleton, AnalyticsSkeleton } from '@/components/LoadingSkeletons';

// Lazy load all settings pages for better code splitting
const PreferenceManagement = lazy(() => import('./PreferenceManagement'));
const AppearanceSettings = lazy(() => import('./general/AppearanceSettings'));
const TabManagement = lazy(() => import('./tabs/TabManagement'));
const ButtonManagement = lazy(() => import('./buttons/ButtonManagement'));
const TemplateManagement = lazy(() => import('./templates/TemplateManagement'));
const VariableManagement = lazy(() => import('./variables/VariableManagement'));
const FormatterManagement = lazy(() => import('./automation/FormatterManagement'));
const NotificationManagement = lazy(() => import('./notifications/NotificationManagement'));
const AnalyticsDashboard = lazy(() => import('./AnalyticsDashboard'));
const UsageStats = lazy(() => import('./insights/UsageStats'));

const SettingsLayout: React.FC = () => {
  const [activeItem, setActiveItem] = useState('settings');

  const renderContent = () => {
    // Determine the appropriate skeleton based on content type
    const getSkeleton = () => {
      if (activeItem === 'analytics' || activeItem === 'usage') {
        return <AnalyticsSkeleton />;
      }
      return <ManagementPageSkeleton />;
    };

    return (
      <Suspense fallback={getSkeleton()}>
        {(() => {
          switch (activeItem) {
            // GENERAL
            case 'settings':
              return <PreferenceManagement />;
            case 'appearance':
              return <AppearanceSettings />;

            // WORKSPACE
            case 'tabs':
              return <TabManagement />;
            case 'buttons':
              return <ButtonManagement />;
            case 'templates':
              return <TemplateManagement />;

            // AUTOMATION
            case 'variables':
              return <VariableManagement />;
            case 'formatters':
              return <FormatterManagement />;
            case 'notifications':
              return <NotificationManagement />;

            // INSIGHTS
            case 'analytics':
              return <AnalyticsDashboard />;
            case 'usage':
              return <UsageStats />;

            default:
              return <PreferenceManagement />;
          }
        })()}
      </Suspense>
    );
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar Navigation */}
      <SettingsSidebar
        activeItem={activeItem}
        onItemClick={setActiveItem}
      />

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto">
        <div className="container max-w-5xl mx-auto py-8 px-6">
          {renderContent()}
        </div>
      </div>

      {/* Toast Notifications */}
      <Toaster />
    </div>
  );
};

export default SettingsLayout;
