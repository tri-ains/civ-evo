import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/pages/', root);
const catalog = JSON.parse(readFileSync(new URL('public/versions.json', root), 'utf8'));
const snapshots = JSON.parse(readFileSync(new URL('./published-branches.json', import.meta.url), 'utf8'));
const versionId = /^[a-z0-9][a-z0-9._-]{0,39}$/;
const revisionMarker = /<meta name="ains-revision" content="[^"]+">/;

rmSync(output, {recursive: true, force: true});
mkdirSync(output, {recursive: true});
cpSync(new URL('public/', root), output, {recursive: true});
const versions = new URL('versions/', output);
mkdirSync(versions, {recursive: true});

for (const {name, revision, commit, aliases = []} of snapshots) {
  assert.match(commit, /^[0-9a-f]{40}$/, 'Pin each published version to a full commit SHA');
  const html = execFileSync('git', ['show', commit + ':public/index.html'], {
    cwd: root, encoding: 'utf8', maxBuffer: 25 * 1024 * 1024
  });
  assert.match(html, revisionMarker, 'Each branch needs the public annotation interface');
  const snapshot = html.replace(revisionMarker, '<meta name="ains-revision" content="' + revision + '">');

  for (const id of [revision, ...aliases]) {
    assert.match(id, versionId, 'Invalid published version ID');
    const directory = new URL(id + '/', versions);
    mkdirSync(directory);
    writeFileSync(new URL('index.html', directory), snapshot);
  }
  catalog.push({name, path: '/versions/' + revision + '/', revision});
}

writeFileSync(new URL('versions.json', output), JSON.stringify(catalog, null, 2) + '\n');
copyFileSync(new URL('worker.mjs', root), new URL('_worker.js', output));
writeFileSync(new URL('_routes.json', output), JSON.stringify({
  version: 1,
  include: ['/api/annotations', '/api/transcribe'],
  exclude: []
}) + '\n');
