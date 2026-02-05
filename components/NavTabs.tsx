import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useData } from '@/contexts/DataContext';
import { useTabs } from '@/hooks/useTabs';
import DynamicTab from '@/components/tabs/DynamicTab';
import type { TabConfig } from 'src/types/tabs';
import { Analytics } from '@/lib/analytics';

const mapPreferencesToTab = (preferences: any, allTabs: TabConfig[]): string => {
    if (!preferences) return allTabs.find(tab => tab.isDefault)?.value || "";
    if (preferences.e_ticket_team) {
        return 'eTicket';
    }
    return allTabs.find(tab => tab.isDefault)?.value || "";
};

const NavTabs = () => {
    const {
        preferences,
        allButtons,
        userCategories,
        isLoading: isDataLoading,
        processingError
    } = useData();

    const { allTabs, loading: isTabsLoading, error: tabsError } = useTabs();

    const isLoading = isDataLoading || isTabsLoading;
    const error = processingError || tabsError;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent mb-2"></div>
                    <p className="text-sm text-muted-foreground">Loading configurations...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-screen p-4">
                <div className="text-center">
                    <p className="text-sm text-red-500">Error: {error}</p>
                </div>
            </div>
        );
    }

    const defaultTabValue = mapPreferencesToTab(preferences, allTabs);
    const isValidDefaultTab = allTabs.some(tab => tab.value === defaultTabValue);
    const fallbackTab = allTabs[0]?.value || "";

    return (
        <div className="flex flex-col h-screen">
            <Tabs
                defaultValue={isValidDefaultTab ? defaultTabValue : fallbackTab}
                className='w-full h-full flex flex-col'
                onValueChange={(tabValue) => {
                    const selectedTab = allTabs.find(tab => tab.value === tabValue);
                    if (selectedTab) {
                        Analytics.trackTabView(selectedTab.label);
                    }
                }}
            >
                {/* Edge-to-edge tab navigation */}
                <TabsList className="w-full rounded-none border-b justify-start h-12 bg-background p-0">
                    {allTabs.map((tab) => (
                        <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 h-12 font-medium transition-all"
                        >
                            {tab.label}
                        </TabsTrigger>
                    ))}
                </TabsList>

                {/* Scrollable tab content */}
                <div className="flex-1 overflow-hidden">
                    {allTabs.map((tabConfig) => (
                        <TabsContent
                            key={tabConfig.value}
                            value={tabConfig.value}
                            className='h-full overflow-y-auto m-0'
                        >
                            <DynamicTab
                                tabConfig={tabConfig}
                                allButtons={allButtons}
                                userCategories={userCategories}
                            />
                        </TabsContent>
                    ))}
                </div>
            </Tabs>
        </div>
    );
};

export default NavTabs;
