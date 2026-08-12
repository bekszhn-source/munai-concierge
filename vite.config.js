import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base задаётся через переменную окружения, чтобы одинаково работали
// локальный dev (`/`) и публикация на GitHub Pages (`/<repo>/`).
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
  build: { outDir: 'dist', assetsDir: 'assets' },
})
