import { fileURLToPath } from 'node:url'
import federation from '@originjs/vite-plugin-federation'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    federation({
      name: 'remoteReact',
      filename: 'remoteEntry.js',
      exposes: {
        './FeatureRoutes': './src/exposes/FeatureRoutes.jsx',
        './DirectoryPickerModal': './src/exposes/DirectoryPickerModal.jsx',
        './DirectoryItemRow': './src/exposes/DirectoryItemRow.jsx',
        './mountAdapter': './src/exposes/mountAdapter.jsx',
      },
      shared: {
        react: {
          eager: true,
          singleton: true,
          requiredVersion: '^19.1.1',
        },
        'react-dom': {
          eager: true,
          singleton: true,
          requiredVersion: '^19.1.1',
        },
        'react-router-dom': {
          eager: true,
          singleton: true,
          requiredVersion: '7.13.2',
        },
        '@radix-ui/react-dialog': { singleton: true, eager: true },
        '@radix-ui/react-tooltip': { singleton: true, eager: true },
      },
    }),
    react(),
    tailwindcss(),
  ],
  preview: {
    port: 5174,
    strictPort: true,
    cors: true,
  },
  server: {
    port: 5174,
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
