import { defineConfig } from 'astro/config';
import { ASSETS_DIR } from './src/lib/security-headers.mjs';

// Static output, no inline scripts or styles so the strict CSP (SRS-025) holds.
export default defineConfig({
  site: 'http://localhost:4321',
  output: 'static',
  server: { port: 4321, host: true },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never', assets: ASSETS_DIR },
  vite: { build: { assetsInlineLimit: 0 } },
});
