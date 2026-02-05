/**
 * TemplateButton Component
 *
 * Enhanced button with visual indicators showing which template it loads
 * - Icon badge shows if button loads a template
 * - Tooltip displays template name and description
 * - Active state highlighting
 */

import React from 'react';
import { Button as UiButton } from "@/components/ui/button";
import { FileText, MousePointerClick } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import type { AppButton } from '@/types/buttons';
import { useTemplates } from '@/hooks/useTemplates';

interface TemplateButtonProps {
  appButton: AppButton;
  onClick: (appButton: AppButton) => void;
  isActive: boolean;
  className?: string;
}

const TemplateButton: React.FC<TemplateButtonProps> = ({ appButton, onClick, isActive, className }) => {
  const { getTemplateById } = useTemplates();
  const template = appButton.currentTemplateId ? getTemplateById(appButton.currentTemplateId) : null;

  const handleClick = () => {
    if (appButton.currentButtonType === 'action') {
      onClick(appButton);
    } else {
      console.warn(`[TemplateButton] Clicked on a button of type '${appButton.currentButtonType}' which was not expected to have a direct click action here. Button:`, appButton);
    }
  };

  if (appButton.currentButtonType === 'group') {
    return <UiButton variant="outline" className={className}>{appButton.currentName} (Group)</UiButton>;
  }

  const buttonContent = (
    <UiButton
      variant={isActive ? "default" : "secondary"}
      className={`text-sm max-w-[200px] w-full px-4 py-2 relative ${className || ''} ${isActive ? 'ring-2 ring-primary' : ''}`}
      onClick={handleClick}
    >
      <span className="flex items-center gap-2 w-full">
        {template ? (
          <FileText className="h-3.5 w-3.5 flex-shrink-0 opacity-70" />
        ) : (
          <MousePointerClick className="h-3.5 w-3.5 flex-shrink-0 opacity-50" />
        )}
        <span className="truncate">{appButton.currentName}</span>
      </span>
      {template && (
        <Badge
          variant="secondary"
          className="absolute -top-1 -right-1 h-4 px-1 text-[10px] bg-violet-500/20 text-violet-700 dark:text-violet-300 border-violet-500/30"
        >
          T
        </Badge>
      )}
    </UiButton>
  );

  // Show tooltip if there's a template or description
  if (template || appButton.currentDescription) {
    return (
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            {buttonContent}
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <div className="space-y-1">
              <p className="font-medium">{appButton.currentName}</p>
              {appButton.currentDescription && (
                <p className="text-xs text-muted-foreground">{appButton.currentDescription}</p>
              )}
              {template && (
                <div className="flex items-center gap-1.5 text-xs text-violet-600 dark:text-violet-400 pt-1 border-t">
                  <FileText className="h-3 w-3" />
                  <span>Loads: {template.userOverriddenName || template.name}</span>
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return buttonContent;
};

export default TemplateButton;
