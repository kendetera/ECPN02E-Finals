import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // In development, API calls go to the Express server on port 3000.
    proxy: { '/api': 'http://localhost:3000' },
    // The payroll and POS rules live in ../shared, used by both the client and the server.
    fs: { allow: ['..'] },
  },
});
