import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const isUserSite = repository?.endsWith('.github.io') ?? false;
const base =
  process.env.GITHUB_ACTIONS === 'true' && repository && !isUserSite
    ? `/${repository}/`
    : '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    allowedHosts: ['unit-forward-enabled-tar.trycloudflare.com', '.trycloudflare.com'],
  },
});
