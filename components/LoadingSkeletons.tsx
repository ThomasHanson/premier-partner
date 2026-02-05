/**
 * Loading Skeleton Components
 *
 * Reusable skeleton loaders for better UX during data fetches
 */

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

/**
 * Skeleton for button list items
 */
export const ButtonSkeleton = () => (
  <div className="flex items-center justify-between p-4 border rounded-lg">
    <div className="flex items-center gap-3 flex-1">
      <Skeleton className="h-10 w-10 rounded-md" />
      <div className="space-y-2 flex-1">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    <div className="flex items-center gap-2">
      <Skeleton className="h-9 w-16" />
      <Skeleton className="h-9 w-9 rounded-md" />
    </div>
  </div>
);

/**
 * Skeleton for template cards
 */
export const TemplateSkeleton = () => (
  <Card>
    <CardHeader>
      <div className="flex items-center justify-between">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-9 w-9 rounded-md" />
      </div>
    </CardHeader>
    <CardContent>
      <Skeleton className="h-24 w-full" />
    </CardContent>
  </Card>
);

/**
 * Skeleton for variable list items
 */
export const VariableSkeleton = () => (
  <div className="flex items-center justify-between p-3 border rounded-md">
    <div className="space-y-2 flex-1">
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <div className="flex items-center gap-2">
      <Skeleton className="h-8 w-8 rounded-md" />
      <Skeleton className="h-8 w-8 rounded-md" />
    </div>
  </div>
);

/**
 * Skeleton for table rows
 */
export const TableRowSkeleton = ({ columns = 4 }: { columns?: number }) => (
  <tr>
    {Array.from({ length: columns }).map((_, i) => (
      <td key={i} className="p-4">
        <Skeleton className="h-4 w-full" />
      </td>
    ))}
  </tr>
);

/**
 * Skeleton for notification items
 */
export const NotificationSkeleton = () => (
  <div className="flex items-start gap-3 p-4 border rounded-lg">
    <Skeleton className="h-5 w-5 rounded-full mt-0.5" />
    <div className="space-y-2 flex-1">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
    <Skeleton className="h-8 w-8 rounded-md" />
  </div>
);

/**
 * Skeleton for tab content
 */
export const TabContentSkeleton = () => (
  <div className="space-y-4 p-6">
    <Skeleton className="h-8 w-1/3" />
    <Skeleton className="h-4 w-2/3" />
    <div className="space-y-3 mt-6">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  </div>
);

/**
 * Skeleton for form fields
 */
export const FormFieldSkeleton = () => (
  <div className="space-y-2">
    <Skeleton className="h-4 w-24" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-3 w-48" />
  </div>
);

/**
 * Skeleton for email layout
 */
export const EmailLayoutSkeleton = () => (
  <div className="space-y-4 p-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-9 w-24" />
    </div>
    <Skeleton className="h-10 w-full" />
    <div className="space-y-3">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
    <div className="flex justify-end gap-2">
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-32" />
    </div>
  </div>
);

/**
 * Skeleton for settings page sections
 */
export const SettingsSectionSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-2">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-full max-w-md" />
    </div>
    <div className="space-y-4">
      <FormFieldSkeleton />
      <FormFieldSkeleton />
      <FormFieldSkeleton />
    </div>
  </div>
);

/**
 * Skeleton for list containers
 */
export const ListSkeleton = ({
  count = 3,
  ItemComponent = ButtonSkeleton
}: {
  count?: number;
  ItemComponent?: React.ComponentType
}) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, i) => (
      <ItemComponent key={i} />
    ))}
  </div>
);

/**
 * Full page loading skeleton
 */
export const PageSkeleton = () => (
  <div className="container mx-auto p-6 space-y-6">
    <div className="space-y-2">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
    </div>
    <Skeleton className="h-12 w-full max-w-md" />
    <div className="grid gap-6">
      <SettingsSectionSkeleton />
      <SettingsSectionSkeleton />
    </div>
  </div>
);

/**
 * Skeleton for management pages (settings pages with cards)
 */
export const ManagementPageSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div>
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
      </div>
    </div>
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </CardContent>
      </Card>
    </div>
  </div>
);

/**
 * Skeleton for analytics dashboard
 */
export const AnalyticsSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div>
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
      </div>
    </div>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32 mt-2" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32 mt-2" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32 mt-2" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-32 mt-2" />
        </CardContent>
      </Card>
    </div>
  </div>
);

/**
 * Loading state wrapper component
 */
export const LoadingWrapper = ({
  isLoading,
  skeleton,
  children
}: {
  isLoading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode
}) => {
  return isLoading ? <>{skeleton}</> : <>{children}</>;
};
