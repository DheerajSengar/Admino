import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const emptyModulePath = path.resolve(__dirname, './src/config/emptyModule.ts');

function stubNativeSvgModules(): Plugin {
  return {
    name: 'stub-native-svg-modules',
    resolveId(source) {
      if (/NativeSvg(Sound|Renderable|View)Module/.test(source)) {
        return emptyModulePath;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [stubNativeSvgModules(), react()],
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
  },
  resolve: {
    alias: [
      { find: 'react-native', replacement: 'react-native-web' },
      {
        find: '@react-native/assets-registry/registry',
        replacement: 'react-native-web/dist/modules/AssetRegistry',
      },
      { find: '@', replacement: path.resolve(__dirname, './src') },
      {
        find: /.*NativeSvg(Sound|Renderable|View)Module.*/,
        replacement: emptyModulePath,
      },
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],
  },
  optimizeDeps: {
    rolldownOptions: {
      plugins: [stubNativeSvgModules()],
      resolve: {
        extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],
      },
    },
  },
});
