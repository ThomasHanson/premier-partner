import React from 'react';
import ReactDOM from 'react-dom/client';
import UserPreferences from '@/components/preferences/UserPreferences';
import SettingsActions from '@/components/preferences/SettingsActions';
import ErrorBoundary from '@/components/ErrorBoundary';

function OptionsPage() {
  return (
    <ErrorBoundary context="OptionsPage">
      <div className="container mx-auto px-4 py-8 space-y-8">
        <SettingsActions />
        <UserPreferences />
      </div>
    </ErrorBoundary>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <OptionsPage />
  </React.StrictMode>,
);
