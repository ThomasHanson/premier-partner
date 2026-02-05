import React, { useMemo, Suspense } from "react";
import EmailLayout from "@/components/layout/EmailLayout";
import NoTemplate from "@/components/NoTemplate";
import TabContainer from "@/components/TabContainer";
import { TabContentSkeleton } from "@/components/LoadingSkeletons";
import type { TabConfig } from 'src/types/tabs'; // ✨ FIX: Import the correct TabConfig type
import type { AppButton, ButtonCategoryConfig } from "@types/buttons";

// --- Prop Interfaces ---
interface EmailLayoutButton {
  id: string;
  name: string;
  appButton: AppButton;
}

interface EmailLayoutButtonCategory {
  category: string;
  buttons: EmailLayoutButton[];
}

interface DynamicTabProps {
  tabConfig: TabConfig;
  allButtons: AppButton[];
  userCategories: ButtonCategoryConfig[];
}

const DynamicTab: React.FC<DynamicTabProps> = ({ tabConfig, allButtons, userCategories }) => {
  console.log(`[DynamicTab: ${tabConfig.label}] Rendering with tabConfig:`, tabConfig);
  const buttonsForThisTabLayout = useMemo(() => {
    if (!allButtons || !userCategories || !tabConfig) {
      return [];
    }

    const categoryToTabValueMap = new Map<string, string>();
    userCategories.forEach(cat => {
      if (cat.name && cat.tabValue) {
        categoryToTabValueMap.set(cat.name, cat.tabValue);
      }
    });

    const filteredButtons = allButtons.filter(button => {
      if (!button.isEnabled) return false;
      const buttonCategoryName = button.currentCategory;
      const categoryTabValue = categoryToTabValueMap.get(buttonCategoryName);
      return categoryTabValue === tabConfig.value;
    });
    
    const groupedByCategory: Record<string, AppButton[]> = {};
    filteredButtons.forEach((button) => {
      const categoryName = button.currentCategory || "Uncategorized";
      if (!groupedByCategory[categoryName]) {
        groupedByCategory[categoryName] = [];
      }
      groupedByCategory[categoryName].push(button);
    });

    const layoutButtons: EmailLayoutButtonCategory[] = Object.entries(groupedByCategory)
      .map(([categoryName, buttonsInCategory]) => ({
        category: categoryName,
        buttons: buttonsInCategory.map(appBtn => ({
          id: appBtn.buttonId,
          name: appBtn.currentName,
          appButton: appBtn, 
        })),
      }))
      .sort((a, b) => a.category.localeCompare(b.category));

    return layoutButtons;
  }, [allButtons, userCategories, tabConfig]);

  if (!tabConfig) {
    return <NoTemplate />;
  }

  // Render the appropriate layout based on the tab configuration.
  if (tabConfig.layout === 'email') {
    return (
      <EmailLayout
        tabName={tabConfig.label}
        baseTemplate={tabConfig.baseTemplate}
        allowMultipleChoices={tabConfig.allowMultipleChoices}
        buttons={buttonsForThisTabLayout}
      />
    );
  } 
  
  // The component can be null for user-defined tabs with a 'default' layout,
  // so we handle that case gracefully.
  const TabSpecificComponent = tabConfig.component;
  if (!TabSpecificComponent) {
      return (
          <TabContainer>
              <div className="p-4 text-center text-muted-foreground">This tab has no custom component.</div>
          </TabContainer>
      );
  }

  return (
    <TabContainer>
      <Suspense fallback={<TabContentSkeleton />}>
        <TabSpecificComponent />
      </Suspense>
    </TabContainer>
  );
};

export default DynamicTab;
