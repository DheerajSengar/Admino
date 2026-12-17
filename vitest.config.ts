import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(true),
  },
  resolve: {
    alias: [
      { find: 'react-native', replacement: 'react-native-web' },
      {
        find: 'react-native-svg',
        replacement: 'react-native-svg/lib/module/ReactNativeSVG.web.js',
      },
      {
        find: '@react-native/assets-registry/registry',
        replacement: 'react-native-web/dist/modules/AssetRegistry',
      },
      { find: '@', replacement: path.resolve(__dirname, './src') },
      {
        find: /.*NativeSvgSoundModule.*/,
        replacement: path.resolve(__dirname, './src/config/emptyModule.ts'),
      },
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],
  },
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    passWithNoTests: false,
    server: {
      deps: {
        inline: ['react-native-web', 'lucide-react-native', 'react-native-svg'],
      },
    },
  },
});
