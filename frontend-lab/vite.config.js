import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    visualizer({ filename: 'dist/stats.html', gzipSize: true, open: false }),
  ],
  build: {
    sourcemap: true,
    chunkSizeWarningLimit: 250,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /(?:^|\/)node_modules\/(?:react|react-dom|react-router-dom)\//,
            },
            {
              name: 'query',
              test: /(?:^|\/)node_modules\/@tanstack\/react-query\//,
            },
          ],
        },
      },
    },
  },
});
