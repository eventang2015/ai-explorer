import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  devToolbar: { enabled: false },
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwind()],
    optimizeDeps: { exclude: ['@electric-sql/pglite', '@electric-sql/pglite-pgvector'] },
  },
  build: { inlineStylesheets: 'never' },
})
