import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The built app may only talk to the place it was served from.
const csp: Plugin = {
  name: 'csp', apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">`),
}

export default defineConfig(({ mode }) => mode === 'preview'
  ? { plugins: [react(), viteSingleFile()], publicDir: false, build: { outDir: 'preview' } }
  : {
    base: './',
    build: { assetsInlineLimit: 0 }, // inlined fonts would break the content security policy
    plugins: [react(), csp, VitePWA({
      registerType: 'autoUpdate', injectRegister: 'script-defer',
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'], cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true },
      manifest: {
        name: 'Dope Sauce', short_name: 'Dope Sauce', id: './', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
        background_color: '#FFF4FA', theme_color: '#FFF4FA',
        icons: [192, 512].flatMap((n) => (['any', 'maskable'] as const).map((purpose) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose }))),
      },
    })],
  })
