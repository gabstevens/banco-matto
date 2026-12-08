import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(
  fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version?: string; releaseNotes?: string };

const appVersion = pkg.version || '1.0.0';
const releaseNotes =
  typeof pkg.releaseNotes === 'string' && pkg.releaseNotes.trim()
    ? pkg.releaseNotes.trim()
    : undefined;
const buildDate = new Date().toISOString();

let gitCommit = '';
try {
  gitCommit = execSync('git rev-parse --short HEAD', {
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .toString()
    .trim();
} catch {
  gitCommit = '';
}

function makeVersionPayload(): string {
  return JSON.stringify(
    {
      version: appVersion,
      buildDate,
      ...(releaseNotes ? { notes: releaseNotes } : {}),
      ...(gitCommit ? { commit: gitCommit } : {}),
    },
    null,
    2,
  );
}

function versionManifestPlugin(): Plugin {
  return {
    name: 'banco-matto-version-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${makeVersionPayload()}\n`,
      });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanPath = (req.url || '').split('?')[0];
        if (cleanPath === '/version.json') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
          res.end(`${makeVersionPayload()}\n`);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanPath = (req.url || '').split('?')[0];
        if (cleanPath === '/version.json' || cleanPath === '/sw.js') {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
        next();
      });
    },
  };
}

const rawBase = process.env.VITE_BASE_PATH || '/';
const baseWithLeading = rawBase.startsWith('/') ? rawBase : `/${rawBase}`;
const base = baseWithLeading.endsWith('/') ? baseWithLeading : `${baseWithLeading}/`;

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __BUILD_DATE__: JSON.stringify(buildDate),
    __APP_COMMIT__: JSON.stringify(gitCommit),
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    allowedHosts: true,
  },
  plugins: [
    react(),
    tailwindcss(),
    versionManifestPlugin(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: false,
      workbox: {
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,jpg,woff2,mp3,json}'],
        globIgnores: ['**/version.json', 'version.json', 'photos/**'],
        navigateFallbackDenylist: [/\/version\.json/],
        runtimeCaching: [
          {
            urlPattern: /\/version\.json(\?.*)?$/,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/photos\/.*\.webp$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'banco-photos-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
