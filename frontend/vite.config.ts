import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: true,
  },
  server: {
    port: 3000,
    watch: {
      ignored: ['**/android/**'],
    },
  },
  optimizeDeps: {
    entries: ['app.html', 'src/main.tsx'],
    include: [
      '@aparajita/capacitor-biometric-auth',
      '@aparajita/capacitor-secure-storage',
      '@capacitor/camera',
      '@capacitor/core',
      '@capacitor/preferences',
      'mixpanel-browser',
      'recharts',
      'zod',
    ],
  },
  build: {
    // Old Android System WebView builds (API 24 devices) choke on modern
    // syntax; targeting es2017 keeps the bundle loadable on legacy devices.
    target: 'es2017',
    rollupOptions: {
      // La vitrine (page de reference Hallam) est servie en racine via public/index.html.
      // L'application React (plateforme Hallam Station) est buildée depuis app.html.
      input: fileURLToPath(new URL('./app.html', import.meta.url)),
      output: {
        manualChunks(id) {
          const moduleId = id.replace(/\\/g, '/');
          if (!moduleId.includes('/node_modules/')) return;
          if (moduleId.includes('/react/') || moduleId.includes('/react-dom/') || moduleId.includes('/react-router') || moduleId.includes('/scheduler/')) return 'react-core';
          if (moduleId.includes('/framer-motion/')) return 'motion';
          if (moduleId.includes('/recharts/') || moduleId.includes('/d3-')) return 'charts';
          if (moduleId.includes('/lucide-react/')) return 'icons';
          if (moduleId.includes('/@supabase/')) return 'supabase';
          if (moduleId.includes('/mixpanel-browser/')) return 'analytics';
          if (moduleId.includes('/i18next') || moduleId.includes('/react-i18next/')) return 'i18n';
          if (
            moduleId.includes('/@radix-ui/')
            || moduleId.includes('/react-hook-form/')
            || moduleId.includes('/@hookform/')
            || moduleId.includes('/zod/')
            || moduleId.includes('/date-fns/')
            || moduleId.includes('/sonner/')
            || moduleId.includes('/vaul/')
            || moduleId.includes('/cmdk/')
            || moduleId.includes('/input-otp/')
            || moduleId.includes('/embla-carousel-react/')
            || moduleId.includes('/class-variance-authority/')
            || moduleId.includes('/clsx/')
            || moduleId.includes('/tailwind-merge/')
          ) return 'ui-vendor';
          return 'vendor';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
