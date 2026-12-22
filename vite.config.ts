import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Caminhos relativos: o site funciona em raiareco.github.io/solar-analytics/ e em um domínio próprio.
  base: './',
  plugins: [react()],
  test: { environment: 'jsdom', globals: true, testTimeout: 30000, hookTimeout: 60000, include: ['src/**/*.teste.{ts,tsx}'] },
})
