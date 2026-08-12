import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base задаётся через переменную окружения, чтобы одинаково работали
// локальный dev (`/`) и публикация на GitHub Pages (`/<repo>/`).
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Постоянные имена без хеша: закешированный index.html всегда находит файлы.
    // Иначе при новой публикации старый HTML в кеше браузера ловит 404 и страница пустая.
    rollupOptions: {
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/app.[ext]',
      },
    },
  },
})
