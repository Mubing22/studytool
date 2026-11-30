import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { userDataServer } from './backend/userDataServer'

// https://vitejs.dev/config/
export default defineConfig({
  // Package only assets referenced by the application, never whole folders.
  publicDir: false,
  plugins: [react(), userDataServer(__dirname)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@types': path.resolve(__dirname, './src/types'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
})
