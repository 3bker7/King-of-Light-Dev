import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
// @ts-ignore plain .mjs build helper, unit-tested directly
import {injectEntryModulePreloads} from './scripts/entry-module-preload.mjs';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      // V3.129: boot stamp from the ONE version source
      // (src/game/updateGuard.ts GAME_VERSION). index.html carries
      // __GAME_VERSION__; build injects it, gate verifies dist.
      {
        name: 'inject-game-version',
        transformIndexHtml(html: string): string {
          const src = fs.readFileSync(path.resolve(__dirname, 'src/game/updateGuard.ts'), 'utf8');
          const m = src.match(/GAME_VERSION = '(V[0-9.]+)'/);
          if (!m) throw new Error('GAME_VERSION not found in updateGuard.ts');
          return html.replaceAll('__GAME_VERSION__', m[1]);
        },
      },
      // V3.2687: modulepreload the App import closure
      // (App + initializeGame + shared chunks) from the
      // generated HTML so cold entry does not wait for
      // the boot chunk to discover 2.7MB of modules.
      // Fetch timing only; lazy chunks stay lazy.
      {
        name: 'entry-module-preload',
        apply: 'build' as const,
        transformIndexHtml(html: string, ctx: {bundle?: Record<string, {fileName: string}>}) {
          if (!ctx.bundle) return html;
          return injectEntryModulePreloads(
            html,
            Object.values(ctx.bundle).map((entry) => entry.fileName),
          );
        },
      },
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
