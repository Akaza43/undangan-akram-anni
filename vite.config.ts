import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * Social preview images (WhatsApp/Facebook) need a full https:// address.
 * On Vercel the production domain is known at build time, so it is filled in here.
 * You can also set SITE_URL yourself (e.g. a custom domain) in Vercel → Settings → Environment Variables.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercelDomain =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  return vercelDomain ? `https://${vercelDomain}` : '';
}

function siteUrlHtmlPlugin(): Plugin {
  return {
    name: 'site-url-html',
    transformIndexHtml(html) {
      return html.replaceAll('__SITE_URL__', resolveSiteUrl());
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      siteUrlHtmlPlugin(),
    ],
    build: {
      sourcemap: false,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
