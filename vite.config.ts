import { defineConfig } from 'vite';
import { addonRepoPlugin } from './tools/addon-repo';

// Relative base so the build works under any GitHub Pages path.
export default defineConfig({ base: './', worker: { format: 'es' }, plugins: [addonRepoPlugin()] });
