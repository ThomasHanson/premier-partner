import { MailWarning } from 'lucide-react';
import React from 'react';

const NoTemplate = () => {
  return (
    <div className="pt-[5rem] text-center">
      <div className="mb-4">
        <MailWarning size={48} className="inline-block align-middle" /> 
      </div>
      <div className="mb-1 text-lg font-bold">
        No email template selected
      </div>
      <div className="text-lg">
        Choose one from the left side
      </div>
    </div>
  );
};

export default NoTemplate;
