import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}
const cap = env.LICTOR_TARGET === 'cap'
const isVercel = !!env.VERCEL
const webBase = isVercel ? '/' : '/lictor/'

export default defineConfig(({ command, isPreview }) => ({
  optimizeDeps: { entries: ['index.html'] },
  base: cap ? './' : (command === 'build' || isPreview) ? webBase : '/',
  plugins: [
    react(),
    ...(cap
      ? []
      : [
          VitePWA({
            strategies: 'injectManifest',
            srcDir: 'src',
            filename: 'sw.ts',
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            injectManifest: { globPatterns: ['**/*.{js,css,html,svg,woff2,webp,png}'] },
            manifest: {
              name: 'Lictor',
              short_name: 'Lictor',
              description: 'План на день с повторяющимися задачами и напоминаниями',
              lang: 'ru',
              theme_color: '#faf8f3',
              background_color: '#faf8f3',
              display: 'standalone',
              start_url: webBase,
              scope: webBase,
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }
              ]
            }
          })
        ])
  ]
}))
