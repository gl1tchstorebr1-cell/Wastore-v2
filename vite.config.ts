import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const loaded = loadEnv(mode, process.cwd(), '');
  const pickPublicEnv = (...keys: string[]): string => {
    for (const key of keys) {
      const value = (process.env[key] ?? loaded[key] ?? '').trim();
      if (value) return value;
    }
    return '';
  };

  const publicSupabaseUrl = pickPublicEnv(
    'VITE_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_URL'
  );
  const publicSupabaseAnonKey = pickPublicEnv(
    'VITE_SUPABASE_ANON_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_ANON_KEY',
    'SUPABASE_PUBLISHABLE_KEY'
  );

  const publicStoreName = pickPublicEnv('VITE_STORE_NAME', 'STORE_NAME');
  const publicAppBrandName = pickPublicEnv(
    'VITE_APP_BRAND_NAME',
    'APP_BRAND_NAME',
    'VITE_STORE_NAME',
    'STORE_NAME'
  );
  const manifestName = publicStoreName || publicAppBrandName || 'Loja Online';
  const manifestShortName = manifestName.slice(0, 12);

  return {
    define: {
      ...(publicSupabaseUrl
        ? {'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(publicSupabaseUrl)}
        : {}),
      ...(publicSupabaseAnonKey
        ? {'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(publicSupabaseAnonKey)}
        : {}),
      ...(publicStoreName
        ? {'import.meta.env.VITE_STORE_NAME': JSON.stringify(publicStoreName)}
        : {}),
      ...(publicAppBrandName
        ? {'import.meta.env.VITE_APP_BRAND_NAME': JSON.stringify(publicAppBrandName)}
        : {}),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: [
          'icon.svg',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'offline.html',
        ],
        manifest: {
          id: '/',
          name: manifestName,
          short_name: manifestShortName,
          description: 'Catálogo digital, pedidos via WhatsApp e painel administrativo.',
          lang: 'pt-BR',
          dir: 'ltr',
          theme_color: '#1d4ed8',
          background_color: '#ffffff',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'any',
          start_url: '/',
          scope: '/',
          categories: ['business', 'shopping', 'productivity'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Painel Admin',
              short_name: 'Painel',
              url: '/admin',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'Pedidos',
              short_name: 'Pedidos',
              url: '/admin/orders',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'Editor Visual',
              short_name: 'Editor',
              url: '/admin/editor',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('recharts') || id.includes('d3-')) return 'charts-vendor';
            if (id.includes('@dnd-kit')) return 'dnd-vendor';
            if (id.includes('@supabase')) return 'supabase-vendor';
            if (id.includes('lucide-react')) return 'icons-vendor';
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router')
            ) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@shared': path.resolve(__dirname, './packages/shared-types'),
        '@validation': path.resolve(__dirname, './packages/validation'),
        '@rules': path.resolve(__dirname, './packages/business-rules'),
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
