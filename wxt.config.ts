import {defineConfig} from 'wxt';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

// See https://wxt.dev/api/config.html
export default defineConfig({
    manifest: {
        permissions: ["activeTab", "scripting", "sidePanel", "storage", "tabs"],
        host_permissions: ["https://*/*"],
        action: {},
        name: '__MSG_extName__',
        description: '__MSG_extDescription__',
        default_locale: "en",
    },
    vite: () => ({
        plugins: [react()],
    }),
    hooks: {
        'build:manifestGenerated': (wxt, manifest) => {
            // Add options_ui with open_in_tab to the manifest
            manifest.options_ui = {
                page: 'options.html',
                open_in_tab: true,
            };
        },
    },
});
