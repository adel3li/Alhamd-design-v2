import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// Content translations (src/content-i18n/) are drafts until a reviewer approves them.
// Drafts show in dev and in Vercel preview deployments, never in production.
// A local `bun run build` hides them unless SHOW_DRAFT_TRANSLATIONS=1.
function showDraftTranslations(mode: string): boolean {
  if (process.env.SHOW_DRAFT_TRANSLATIONS === '1') return true;
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV !== 'production';
  return mode !== 'production';
}

export default defineConfig(({ mode }) => {
  return {
    define: {
      __SHOW_DRAFT_TRANSLATIONS__: JSON.stringify(showDraftTranslations(mode)),
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          landing: path.resolve(__dirname, 'landing/index.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
