import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

// Build outside the Studio asset tree so only participant files are published.
const dir = '.wrangler/participant';
const config = await readFile('wrangler.production.toml', 'utf8');
const bucket = config.match(/binding = "STUDIO_CONTENT"\s+bucket_name = "([^"]+)"/)?.[1];
if (!bucket) throw new Error('Missing photo wall storage binding');
await mkdir(dir + '/assets', { recursive: true });
await build({
  entryPoints: ['participant/entry.js'],
  bundle: true,
  format: 'esm',
  outfile: dir + '/assets/participant.js',
});
await copyFile('participant/index.html', dir + '/assets/index.html');
for (const file of ['year-end.css', 'year-end-participant.css', 'year-end-pdf-lib.js',
  'year-end-pdf-license.txt', 'yiqiyihui-web-logo-dark.svg']) {
  await copyFile('site/' + file, dir + '/assets/' + file);
}
await writeFile(dir + '/wrangler.json', JSON.stringify({
  name: 'yi-qiyihui-event',
  main: '../../participant/worker.js',
  compatibility_date: '2026-11-05',
  workers_dev: true,
  preview_urls: false,
  routes: [{ pattern: 'event.yi-qiyihui.tokyo', custom_domain: true }],
  assets: { directory: './assets', binding: 'ASSETS', run_worker_first: true },
  r2_buckets: [{ binding: 'WALL_BUCKET', bucket_name: bucket }],
}, null, 2));
