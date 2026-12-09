import { fileURLToPath } from 'node:url'
import process from 'node:process'
import federation from '@originjs/vite-plugin-federation'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const remoteReactUrl =
    env.VITE_REMOTE_REACT || 'http://localhost:5174/assets/remoteEntry.js'

  return {
    plugins: [
      federation({
        name: 'hostReact',
        remotes: {
          remoteReact: remoteReactUrl,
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
          '@radix-ui/react-dialog': {
            singleton: true,
            eager: true,
            requiredVersion: '^1.1.15',
            version: '^1.1.15',
          },
          '@radix-ui/react-tooltip': {
            singleton: true,
            eager: true,
            requiredVersion: '^1.2.8',
            version: '^1.2.8',
          },
        },
      }),
      react(),
      tailwindcss(),
    ],
    server: {
      port: 5173,
      strictPort: true,
    },
    preview: {
      port: 5173,
      strictPort: true,
    },
    build: {
      target: 'esnext',
      minify: false,
      sourcemap: true,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
