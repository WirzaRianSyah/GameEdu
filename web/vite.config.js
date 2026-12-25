import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host terbuka: HP di Wi-Fi yang sama bisa membuka http://<IP laptop>:5173/main
  server: { host: true },
})
