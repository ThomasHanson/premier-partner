// /components/NotificationArea.tsx

import React from 'react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, TriangleAlert, Ban, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { NotificationSeverity } from '@/types/notifications';
import { SEVERITY_COLORS } from '@/lib/constants';

// This is the shape of a notification ready for display
export interface DisplayNotification {
  id: string;
  severity: NotificationSeverity;
  message: string;
  // link property is no longer needed here as it's part of the message
}

const severityIcons: Record<NotificationSeverity, React.ReactNode> = {
  info: <Info className="h-4 w-4" />,
  warning: <TriangleAlert className="h-4 w-4" />,
  error: <Ban className="h-4 w-4" />,
};

const severityStyles: Record<NotificationSeverity, string> = SEVERITY_COLORS;

interface NotificationAreaProps {
  notifications: DisplayNotification[];
  onRemove: (id: string) => void;
}

const NotificationArea: React.FC<NotificationAreaProps> = ({ notifications, onRemove }) => {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="p-2 space-y-2">
      {notifications.map((notification) => (
        <Alert
          key={notification.id}
          variant={notification.severity === 'error' ? 'destructive' : 'default'}
          className={`p-2 ${severityStyles[notification.severity]}`}
        >
          <div className="flex items-center gap-2">
            <div className="flex-shrink-0">
              {severityIcons[notification.severity]}
            </div>
            <AlertDescription className="text-sm flex-grow">
              {notification.message}
            </AlertDescription>
            <Button variant="ghost" size="icon" onClick={() => onRemove(notification.id)} className="h-6 w-6 flex-shrink-0 text-foreground/60 hover:text-foreground">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </Alert>
      ))}
    </div>
  );
};

export default NotificationArea;