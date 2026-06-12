import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/embed.ts'),
      name: 'NexusWidget',
      formats: ['iife'],
      fileName: () => 'embed.iife.js',
    },
    outDir: 'dist',
    emptyOutDir: false,  // preserve the lib build output
  },
})