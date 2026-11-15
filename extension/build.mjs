import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';

const env = Object.fromEntries((await readFile(new URL('.env', import.meta.url), 'utf8').catch(() => '')).split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith('#')).map(line => {
  const index = line.indexOf('=');
  return index < 0 ? [line.trim(), ''] : [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^['"]|['"]$/g, '')];
}));
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['service-worker.js'], bundle: true, format: 'esm', outfile: 'dist/service-worker.js', define: { __GEMINI_API_KEY__: JSON.stringify(env.GEMINI_API_KEY || '') } });
await build({ entryPoints: ['content.js'], bundle: true, format: 'iife', outfile: 'dist/content.js' });
console.log(env.GEMINI_API_KEY ? 'Built with local GEMINI_API_KEY.' : 'Built without an API key. Add GEMINI_API_KEY to .env and rebuild.');
