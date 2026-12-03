import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

import tailwindcss from '@tailwindcss/vite'

// Google AdSense site verification. With VITE_ADSENSE_CLIENT=ca-pub-… in .env:
//   - every page gets <meta name="google-adsense-account" content="ca-pub-…">
//     (choose "Meta tag" when AdSense asks how to verify the site),
//   - the site gets /ads.txt with Google's line, unless public/ads.txt exists (then that one
//     is served as it is; add the line from Admin > Sign-in & services yourself).
// The ad code itself is loaded by the store (src/utils/adsense.js) once AdSense is turned on in
// Admin > Sign-in & services, on store pages only.
function adsense(client) {
  const valid = /^ca-pub-\d{10,20}$/.test(client);
  if (client && !valid) console.warn(`VITE_ADSENSE_CLIENT "${client}" is not a publisher ID like ca-pub-1234567890123456: ignored`);
  const ownFile = () => fs.existsSync(path.resolve('public/ads.txt'));
  const line = valid ? `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n` : '';
  return {
    name: 'trendjr-adsense',
    transformIndexHtml() {
      return valid ? [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: client }, injectTo: 'head' }] : [];
    },
    configureServer(server) {
      if (!valid) return;
      server.middlewares.use('/ads.txt', (req, res, next) => {
        if (ownFile()) return next();
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(line);
      });
    },
    generateBundle() {
      if (valid && !ownFile()) this.emitFile({ type: 'asset', fileName: 'ads.txt', source: line });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), tailwindcss(), adsense(String(env.VITE_ADSENSE_CLIENT || '').trim())],

    publicDir: 'public',
  };
});
