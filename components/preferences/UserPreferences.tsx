/**
 * User Preferences Page
 *
 * Main settings page with professional two-tier sidebar navigation
 */

import React from 'react';
import { Toaster } from "@/components/ui/sonner";
import SettingsLayout from './SettingsLayout';

const UserPreferences = () => {
  return (
    <>
      <SettingsLayout />
      <Toaster />
    </>
  );
};

export default UserPreferences;