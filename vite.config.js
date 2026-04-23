import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueInspector from 'vite-plugin-vue-inspector'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    vue(),
    ...(command === 'serve'
      ? [
          vueInspector({
            launchEditor: 'code',
            toggleButtonVisibility: 'always',
            disableInspectorOnEditorOpen: true,
          }),
        ]
      : []),
  ],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  css: {
    devSourcemap: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
