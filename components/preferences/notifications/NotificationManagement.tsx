// src/components/pages/NotificationManagement.tsx (Final Corrected Code)

import React, { useState, lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PlusCircle, Bell, Terminal, Settings2 } from 'lucide-react';
import { PageHeader } from '../PageHeader';
import { Layout } from '@/lib/designSystem';

import { useNotifications } from '@/hooks/useNotifications';
import { useVariables } from '@/hooks/useVariables';
import NotificationList from './NotificationList';
import type { AppNotification } from '@/types/notifications';

// Lazy load modal component
const AddNotificationModal = lazy(() => import('./AddNotificationModal').then(module => ({ default: module.AddNotificationModal })));

const NotificationManagement = () => {
  // FIX #1: Destructure 'notifications' instead of 'allRules'.
  const { 
    notifications, 
    loading: loadingRules, 
    error: errorRules, 
    updateNotification, 
    removeNotification 
  } = useNotifications();
  
  const { allVariables, loading: loadingVars } = useVariables();

  // --- State for Modal and Edit Flow ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  // NEW: State to hold the rule we are currently editing.
  const [editingRule, setEditingRule] = useState<AppNotification | undefined>(undefined);

  const isLoading = loadingRules || loadingVars;

  // NEW: Handler for opening the modal in "Edit" mode.
  const handleEditRule = (rule: AppNotification) => {
    setEditingRule(rule);
    setIsModalOpen(true);
  };

  // NEW: Handler for opening the modal in "Add New" mode.
  const handleAddNew = () => {
    setEditingRule(undefined); // Ensure we're not in edit mode
    setIsModalOpen(true);
  };

  return (
    <div className={Layout.sectionGap}>
      <PageHeader
        icon={Bell}
        iconColor="text-amber-600"
        title="Notifications"
        description="Create conditional notification rules based on variable values"
        actions={
          <Button onClick={handleAddNew}>
            <PlusCircle className="mr-2 h-4 w-4" /> New Rule
          </Button>
        }
      />

      {errorRules && (
        <Alert variant="destructive">
          <Terminal className="h-4 w-4" />
          <AlertTitle>Error Loading Rules</AlertTitle>
          <AlertDescription>{errorRules}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-10">
          <Settings2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="ml-3 text-muted-foreground">Loading rules & variables...</p>
        </div>
      ) : (
        <NotificationList
          // FIX #2: Pass the 'notifications' array to the 'rules' prop.
          rules={notifications}
          variables={allVariables}
          onUpdateRule={updateNotification}
          onRemoveRule={removeNotification}
          // NEW: Pass the edit handler to the list component.
          onEditRule={handleEditRule}
        />
      )}

      {/* The modal is now controlled by a single state variable. */}
      {/* It will automatically be in "Add" or "Edit" mode based on `initialData`. */}
      {isModalOpen && (
        <Suspense fallback={null}>
          <AddNotificationModal
            isOpen={isModalOpen}
            onOpenChange={setIsModalOpen}
            // NEW: Pass the rule to be edited as initialData.
            // If `editingRule` is undefined, the modal opens in "Add New" mode.
            initialData={editingRule}
          />
        </Suspense>
      )}
    </div>
  );
};

export default NotificationManagement;