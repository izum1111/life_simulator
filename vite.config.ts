import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue(), {
    name: 'file-entry',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace('<script type="module"', '<script defer').replaceAll(' crossorigin', ''),
    },
  }],
  build: {
    // A classic local bundle also runs when opening dist/index.html directly.
    rollupOptions: { output: { format: 'iife' } },
    modulePreload: false,
  },
})
