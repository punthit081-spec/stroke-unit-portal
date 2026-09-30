const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const cwd = path.resolve(__dirname, '../stroke-learning');
const result = spawnSync(process.execPath, [path.join(cwd, 'node_modules/next/dist/bin/next'), 'build'], {
  cwd, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_BASE_PATH: '/learning', NEXT_TELEMETRY_DISABLED: '1' }
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);
const html = fs.readFileSync(path.join(cwd, 'out/index.html'), 'utf8');
if (!html.includes('/learning/_next/')) throw new Error('Learning export missing /learning base path');
console.log('Learning export ready at /learning/');
