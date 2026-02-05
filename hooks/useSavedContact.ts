import { useEffect, useState } from 'react';
import { Storage } from '@/lib/storage';

const storage = new Storage();

export const useSavedContact = () => {
  const [savedContact, setSavedContact] = useState<any | null>(null);

  useEffect(() => {
    const fetchSavedContact = async () => {
      const data = await storage.get('savedContact');
      if (data) {
        setSavedContact(JSON.parse(data));
      }
    };

    fetchSavedContact();

    // Watch for changes to savedContact
    storage.watch({
      savedContact: (c) => {
        if (!c.newValue) {
          setSavedContact(null);
        }
      },
    });
  }, []);

  const saveContact = async (contact: any) => {
    console.log('Saving contact!', contact);
    await storage.set('savedContact', JSON.stringify(contact));
    const data = await storage.get('savedContact');
    if (data) {
      setSavedContact(JSON.parse(data));
    }
  };

  return { savedContact, saveContact };
};
