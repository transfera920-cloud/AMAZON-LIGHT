import fs from 'node:fs';
import { build } from 'esbuild';

const out = './.prerender/server.mjs';
await build({
  entryPoints: ['src/entry-server.tsx'],
  bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', outfile: out,
  define: { 'import.meta.env.BASE_URL': '"/chapter25/"', 'process.env.NODE_ENV': '"production"' },
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
const { render } = await import(out);
const file = 'dist/chapter25/index.html';
const html = fs.readFileSync(file, 'utf-8');
const marker = '<div id="root"></div>';
if (!html.includes(marker)) throw new Error('#root not found');
fs.writeFileSync(file, html.replace(marker, () => `<div id="root">${render()}</div>`));
fs.rmSync('./.prerender', { recursive: true, force: true });
console.log('prerendered', file);
