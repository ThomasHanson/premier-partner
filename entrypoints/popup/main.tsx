import React from 'react';
import ReactDOM from 'react-dom/client';
import './style.css';
import { TooltipProvider } from '@/components/ui/tooltip';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import App from './App';

function IndexPopup() {
  const { preferences, loading } = useUserPreferences();

  if (loading) {
    return <div style={{ minWidth: "800px" }} />;
  }

  const extensionWidth = preferences?.extension_width || 800;

  return (
    <ErrorBoundary context="Popup">
      <TooltipProvider>
        <div style={{ minWidth: `${extensionWidth}px` }}>
          <App />
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <IndexPopup />
  </React.StrictMode>,
);
