import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { knowledgeGraphPlugin } from './scripts/knowledge-graph'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), knowledgeGraphPlugin()],
  publicDir: 'public',
  base: '/',
})
