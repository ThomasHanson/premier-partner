import React from 'react';
import NavTabs from '@/components/NavTabs';
import { DataProvider } from '@/contexts/DataContext';

function App() {
  return (
    <DataProvider>
      <NavTabs />
    </DataProvider>
  );
}

export default App;
