export const REMOTES = {
  remoteReact: {
    url:
      import.meta.env.VITE_REMOTE_REACT ||
      'http://localhost:5174/assets/remoteEntry.js',
    type: 'module',
    devCommand: 'bun run dev:remote-react',
  },
  remoteVue: {
    url:
      import.meta.env.VITE_REMOTE_VUE ||
      'http://localhost:5176/assets/remoteEntry.js',
    type: 'module',
    devCommand: 'bun run dev:remote-vue',
  },
  remoteAngular: {
    url:
      import.meta.env.VITE_REMOTE_ANGULAR ||
      'http://localhost:4203/assets/remoteEntry.js',
    type: 'module',
    devCommand: 'bun run dev:remote-angular-latest',
  },
  remoteAngular12: {
    url:
      import.meta.env.VITE_REMOTE_ANGULAR_12 ||
      'http://localhost:4204/remoteEntry.js',
    type: 'script',
    scope: 'remoteAngular12',
    devCommand: 'nvm use 16 && npm run dev:remote-angular-12',
  },
}
