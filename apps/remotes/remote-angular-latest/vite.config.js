import { fileURLToPath } from 'node:url'
import federation from '@originjs/vite-plugin-federation'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    federation({
      name: 'remoteAngular',
      filename: 'remoteEntry.js',
      exposes: {
        './mountAdapter': './src/exposes/mountAdapter.ts',
      },
      shared: {},
    }),
  ],
  preview: {
    port: 4203,
    strictPort: true,
    cors: true,
  },
  server: {
    port: 4203,
    strictPort: true,
    cors: true,
  },
  build: {
    target: 'esnext',
    minify: false,
    sourcemap: true,
    cssCodeSplit: false,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
