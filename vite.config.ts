import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages project site: https://<user>.github.io/telegram-workout-tracker/
// Local development/build keeps base at '/'.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.VITE_GITHUB_PAGES ? '/telegram-workout-tracker/' : '/',
});
