export const REMOTES = {
  remoteReact: {
    url: 'http://localhost:5174/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-react',
  },
  remoteVue: {
    url: 'http://localhost:5176/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-vue',
  },
  remoteAngular: {
    url: 'http://localhost:4203/assets/remoteEntry.js',
    devCommand: 'bun run dev:remote-angular-latest',
  },
} as const

export type RemoteName = keyof typeof REMOTES
