// Dev local só com React (sem o workerd da Cloudflare), para testar telas no navegador.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
export default defineConfig({ plugins: [react()] })
