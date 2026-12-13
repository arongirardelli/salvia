// Config só da auditoria (build SSR em Node), sem o plugin da Cloudflare.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
export default defineConfig({ plugins: [react()], publicDir: false })
