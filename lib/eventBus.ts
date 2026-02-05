import mitt from 'mitt';

// Define the event payload types for type safety
type Events = {
  variableResolved: {
    variableId: string;
    resolvedValue: any;
  };
  // You can add other events here later
  // e.g., 'notificationTriggered': { ruleName: string };
};

// Create and export the singleton instance
export const eventBus = mitt<Events>();