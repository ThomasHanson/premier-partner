// src/components/layout/SettingsLayout.tsx

import React from 'react';
import { Separator } from "@/components/ui/separator";

interface SettingsLayoutProps {
  title: string;
  description: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const SettingsLayout: React.FC<SettingsLayoutProps> = ({ title, description, headerActions, children }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {headerActions && <div className="ml-4 flex-shrink-0">{headerActions}</div>}
      </div>
      <Separator />
      <div className="space-y-8">
        {children}
      </div>
    </div>
  );
};

export default SettingsLayout;