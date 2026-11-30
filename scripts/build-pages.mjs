import {copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';

const output = new URL('../dist/pages/', import.meta.url);
rmSync(output, {recursive: true, force: true});
mkdirSync(output, {recursive: true});
cpSync(new URL('../public/', import.meta.url), output, {recursive: true});
copyFileSync(new URL('../worker.mjs', import.meta.url), new URL('_worker.js', output));
writeFileSync(new URL('_routes.json', output), JSON.stringify({
  version: 1,
  include: ['/api/annotations', '/api/transcribe'],
  exclude: []
}) + '\n');
