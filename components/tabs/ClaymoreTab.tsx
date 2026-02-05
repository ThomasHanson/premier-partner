import { ClipboardCopyIcon, ClipboardIcon } from 'lucide-react';
import React from 'react';
import ClaymoreDetails, { type ClaymoreProps } from '@/components/ClaymoreDetails';
import TabContainer from '@/components/TabContainer';
import { Button } from '@/components/ui/button';
import { usePayload } from '@/hooks/usePayload';
import { useSavedContact } from '@/hooks/useSavedContact';
import { sendToContentScript } from '@/lib/messaging';

const ClaymoreTab = () => {
  const { payload, loading } = usePayload(); // Get the current payload
  const { savedContact, saveContact } = useSavedContact(); // Use the saved contact hook
  const [successOnPaste, setSuccessOnPaste] = React.useState<boolean | null>(null);

  const pasteContact = async () => {
    if (savedContact) {
      const success = await sendToContentScript({
        name: 'paste-contact',
        body: savedContact,
      });
      setSuccessOnPaste(success);
    }
  };

  if (loading) {
    return (
      <TabContainer>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent mb-3"></div>
            <p className="text-sm text-muted-foreground">Loading contact data...</p>
          </div>
        </div>
      </TabContainer>
    );
  }

  if (!payload) {
    return (
      <TabContainer>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center max-w-md mx-auto p-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <ClipboardIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Contact Data Available</h3>
            <p className="text-sm text-muted-foreground mb-4">
              The Claymore tab requires configuration to function properly. Make sure you've set up the field mappings in the Settings page.
            </p>
            <Button variant="outline" onClick={() => chrome.runtime.openOptionsPage()}>
              Open Settings
            </Button>
          </div>
        </div>
      </TabContainer>
    );
  }

  // Check if current contact and saved contact are the same
  const isSameContact = JSON.stringify(payload) === JSON.stringify(savedContact);

  const currentClaymoreProps: ClaymoreProps = {
    header: 'Current Contact',
    payloadData: payload,
    children: (
      <Button className="w-full" onClick={() => saveContact(payload)}>
        <ClipboardCopyIcon className="mr-2 h-4 w-4" /> Copy Contact
      </Button>
    ),
    // Add "ON SCREEN" badge for current contact
    badges: ['ON SCREEN'],
  };

  const savedClaymoreProps: ClaymoreProps = {
    header: 'Saved Contact',
    payloadData: savedContact,
    savedDetails: !isSameContact, // Only show "OLD" if contacts are different
    children: (
      <Button onClick={pasteContact} className="w-full">
        <ClipboardIcon className="mr-2 h-4 w-4" /> Paste Contact
      </Button>
    ),
  };

  return (
    <TabContainer>
      <div className="grid grid-cols-2">
        <div className="col-span-1">
          <ClaymoreDetails {...currentClaymoreProps} />
        </div>
        <ClaymoreDetails {...savedClaymoreProps} />
      </div>
    </TabContainer>
  );
};

export default ClaymoreTab;
