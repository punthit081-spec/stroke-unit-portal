// สร้างหน้าเปิดของ portal ลงใน landing/out (Express เสิร์ฟที่ /landing/)
import { build } from 'esbuild';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
await rm(here('out'), { recursive: true, force: true });
await build({
  entryPoints: { landing: here('src/main.tsx') },
  outdir: here('out'),
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022',
  jsx: 'automatic', chunkNames: 'chunk-[hash]', legalComments: 'linked',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'info'
});
