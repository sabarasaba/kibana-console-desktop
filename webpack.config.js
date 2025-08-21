const path = require('path');

module.exports = {
  mode: 'development',
  entry: './src/renderer/app.tsx',
  output: {
    path: path.resolve(__dirname, 'renderer'),
    filename: 'app.js'
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif|ttf|woff|woff2|eot)$/,
        type: 'asset/resource'
      }
    ]
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js', '.jsx']
  },
  target: 'electron-renderer',
  node: {
    __dirname: false,
    __filename: false
  }
};