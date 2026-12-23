import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  const isBuild = command === 'build';
  const rawBase = process.env.VITE_BASE_PATH || '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  const runtimeCaching: Array<{
    urlPattern: RegExp | ((opts: {url: URL; request?: Request}) => boolean);
    handler: 'NetworkOnly' | 'CacheFirst' | 'NetworkFirst' | 'StaleWhileRevalidate';
    options?: Record<string, unknown>;
  }> = [
    {
      urlPattern: ({url}) =>
        url.origin === self.location.origin && url.pathname === '/api/version',
      handler: 'NetworkOnly',
    },
    {
      urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts-cache',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 60 * 60 * 24 * 365,
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'gstatic-fonts-cache',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 60 * 60 * 24 * 365,
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    {
      urlPattern: ({url}) =>
        url.origin === self.location.origin &&
        (url.pathname.includes('/audio/') ||
          url.pathname.includes('/assets/')),
      handler: 'CacheFirst',
      options: {
        cacheName: 'vanguard-static-media-cache',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 60 * 60 * 24 * 90,
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
    {
      urlPattern: ({url}) =>
        url.origin === self.location.origin &&
        (url.pathname.endsWith('/api/voices/manifest') ||
          url.pathname.endsWith('/api/ranked')),
      handler: 'NetworkFirst',
      options: {
        cacheName: 'vanguard-api-fallback-cache',
        networkTimeoutSeconds: 2,
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 60 * 60 * 24 * 7,
        },
        cacheableResponse: {
          statuses: [0, 200],
        },
      },
    },
  ];

  // In dev preview, enable NetworkFirst runtime caching so the live dev app also launches & plays offline
  if (!isBuild) {
    runtimeCaching.push(
      {
        urlPattern: ({request, url}) =>
          request?.mode === 'navigate' && url.origin === self.location.origin,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'vanguard-dev-pages-cache',
          networkTimeoutSeconds: 2,
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24 * 7,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
      {
        urlPattern: ({url}) =>
          url.origin === self.location.origin &&
          !url.pathname.startsWith('/api/') &&
          !url.pathname.startsWith('/ws') &&
          !url.pathname.endsWith('/sw.js') &&
          !url.pathname.endsWith('/dev-sw.js') &&
          !url.pathname.endsWith('/pwa-sw.js'),
        handler: 'NetworkFirst',
        options: {
          cacheName: 'vanguard-dev-modules-cache',
          networkTimeoutSeconds: 2,
          expiration: {
            maxEntries: 600,
            maxAgeSeconds: 60 * 60 * 24 * 7,
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      }
    );
  }

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        filename: 'pwa-sw.js',
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'favicon.ico',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'assets/aistudio/1797278009374_2c02334d.jpg',
        ],
        manifest: {
          id: base,
          name: 'Vanguard Ops: 3D Tactical Deathmatch',
          short_name: 'VanguardOps',
          description: 'High-octane 3D tactical arena shooter featuring iconic heroes, realistic combat physics, custom camera zoom, and offline arena skirmishes.',
          lang: 'en',
          dir: 'ltr',
          prefer_related_applications: false,
          theme_color: '#0a0d14',
          background_color: '#08090c',
          display: 'fullscreen',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'landscape',
          start_url: base,
          scope: base,
          categories: ['games', 'action'],
          icons: [
            {
              src: `${base}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: isBuild ? `${base}index.html` : undefined,
          navigateFallbackDenylist: [/^\/api\//, /\/sw\.js$/, /\/dev-sw\.js$/, /\/pwa-sw\.js$/],
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,webp,svg,woff,woff2,wav,mp3}'],
          globIgnores: ['**/sw.js', '**/dev-sw.js', '**/pwa-sw.js', '**/assets/aistudio/**'],
          runtimeCaching,
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
