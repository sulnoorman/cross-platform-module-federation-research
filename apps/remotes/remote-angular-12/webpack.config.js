const ModuleFederationPlugin = require('webpack/lib/container/ModuleFederationPlugin')

module.exports = {
  output: {
    uniqueName: 'remoteAngular12',
    publicPath: 'auto',
  },
  optimization: {
    runtimeChunk: false,
  },
  devServer: {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Origin, Content-Type, Accept',
    },
  },
  plugins: [
    new ModuleFederationPlugin({
      name: 'remoteAngular12',
      filename: 'remoteEntry.js',
      exposes: {
        './mountAdapter': './src/exposes/mountAdapter.ts',
      },
      shared: {},
    }),
  ],
}
