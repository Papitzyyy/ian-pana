import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The page must open by double-click as well as from any web host, so every path is relative and
// the script is a plain one: browsers refuse module scripts from file://.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    modulePreload: false,
    assetsInlineLimit: 0,
    cssCodeSplit: false, // one stylesheet file, linked in the head, instead of styles added by the script
    rollupOptions: { output: { format: 'iife', entryFileNames: 'assets/[name]-[hash].js' } },
  },
})
