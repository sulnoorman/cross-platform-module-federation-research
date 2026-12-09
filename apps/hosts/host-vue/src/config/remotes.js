export const REMOTES = {
  remoteReact: {
    url:
      import.meta.env.VITE_REMOTE_REACT ||
      'http://localhost:5174/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-react',
  },
  remoteVue: {
    url:
      import.meta.env.VITE_REMOTE_VUE ||
      'http://localhost:5176/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-vue',
  },
  remoteAngular: {
    url:
      import.meta.env.VITE_REMOTE_ANGULAR ||
      'http://localhost:4203/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-angular-latest',
  },
}
