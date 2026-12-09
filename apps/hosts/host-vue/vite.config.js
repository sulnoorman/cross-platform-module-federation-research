import { fileURLToPath } from 'node:url'
import process from 'node:process'
import federation from '@originjs/vite-plugin-federation'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const remoteReactUrl =
    env.VITE_REMOTE_REACT || 'http://localhost:5174/assets/remoteEntry.js'

  return {
    plugins: [
      vue(),
      federation({
        name: 'hostVue',
        remotes: {
          remoteReact: remoteReactUrl,
        },
        shared: {},
      }),
      tailwindcss(),
    ],
    server: {
      port: 5175,
      strictPort: true,
    },
    preview: {
      port: 5175,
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
