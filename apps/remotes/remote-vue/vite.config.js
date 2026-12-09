import { fileURLToPath } from 'node:url'
import federation from '@originjs/vite-plugin-federation'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    federation({
      name: 'remoteVue',
      filename: 'remoteEntry.js',
      exposes: {
        './VueActivityCard': './src/exposes/VueActivityCard.vue',
        './mountAdapter': './src/exposes/mountAdapter.js',
      },
      shared: {
        vue: {
          eager: true,
          singleton: true,
          requiredVersion: '^3.5.13',
        },
      },
    }),
  ],
  preview: {
    port: 5176,
    strictPort: true,
    cors: true,
  },
  server: {
    port: 5176,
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
