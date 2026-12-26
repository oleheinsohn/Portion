import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
const policy = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url))).headers[0].headers
export default defineConfig({
  preview: { headers: Object.fromEntries(policy.map(({key,value})=>[key,value])) },
  worker: { format: 'es' },
  plugins: [react()],
  build: { target: ['chrome92','safari15.4','firefox95'], chunkSizeWarningLimit: 650 },
})
