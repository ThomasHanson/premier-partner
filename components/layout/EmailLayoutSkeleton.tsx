// src/components/EmailLayoutSkeleton.tsx

import React from 'react';
import TabContainer from '@/components/TabContainer';
import { Skeleton } from '@/components/ui/skeleton';

const EmailLayoutSkeleton = () => {
  return (
    <TabContainer>
      <div className="grid grid-cols-10">
        {/* Left Column Skeleton */}
        <div className="col-span-3 p-3 space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="my-4 border-b"></div>
          <div>
            <Skeleton className="h-6 w-1/2 mb-2" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>

        {/* Right Column Skeleton */}
        <div className="col-span-7 flex flex-col">
          <div className="flex-shrink-0 mb-2 p-2 space-y-1">
            <div className="flex items-center space-x-2">
                <Skeleton className="h-5 w-[80px]" />
                <Skeleton className="h-5 w-[200px]" />
            </div>
            <div className="flex items-center space-x-2">
                <Skeleton className="h-5 w-[80px]" />
            </div>
            <div className="flex items-center space-x-2">
                <Skeleton className="h-5 w-[80px]" />
                <Skeleton className="h-5 w-[150px]" />
            </div>
          </div>
          <div className="flex-grow p-1">
            <Skeleton className="w-full h-[400px] rounded-md" />
          </div>
        </div>
      </div>
    </TabContainer>
  );
};

export default EmailLayoutSkeleton;