import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function resolveBuildId(): string {
  const buildTime = new Date().toISOString().slice(0, 19).replace('T', ' ') + 'Z';
  try {
    const hash = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (hash) {
      return `${hash} · ${buildTime}`;
    }
  } catch {
    // Fallback to timestamp only if git metadata is unavailable
  }
  return buildTime;
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: {
    __APP_BUILD_ID__: JSON.stringify(resolveBuildId()),
  },
  server: {
    port: 3000,
    host: true,
  },
});
