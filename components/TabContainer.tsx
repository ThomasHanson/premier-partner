/**
 * TabContainer Component
 *
 * Consistent wrapper for all tab content with proper padding and theming
 */

import React from 'react';
import { Layout, ThemeClasses } from '@/lib/designSystem';
import { cn } from '@/lib/cn-utils';

interface ContainerProps {
  children?: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

const TabContainer = React.forwardRef<HTMLDivElement, ContainerProps>(
  ({ children, className, noPadding = false }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          ThemeClasses.pageBackground,
          !noPadding && Layout.tabContainer,
          'min-h-[400px]', // Ensure tabs have minimum height
          className
        )}
      >
        {children}
      </div>
    );
  }
);

TabContainer.displayName = 'TabContainer';

export default TabContainer;