import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const [ref, name, requestedRevision] = process.argv.slice(2);
assert.ok(ref && name, 'Usage: node scripts/add-snapshot.mjs <git-ref> <public-name> [version-id]');

const cwd = new URL('../', import.meta.url);
const commit = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], {
  cwd, encoding: 'utf8'
}).trim();
const revision = requestedRevision ?? commit;
assert.match(revision, /^[a-z0-9][a-z0-9._-]{0,39}$/, 'Invalid published version ID');

const html = execFileSync('git', ['show', commit + ':public/index.html'], {
  cwd, encoding: 'utf8', maxBuffer: 25 * 1024 * 1024
});
assert.match(html, /<meta name="ains-revision" content="[^"]+">/, 'Choose a revision with the public annotation interface.');

const registry = new URL('./published-branches.json', import.meta.url);
const snapshots = JSON.parse(readFileSync(registry, 'utf8'));
assert.ok(!snapshots.some(item => item.revision === revision || item.aliases?.includes(revision)), 'Version ID is already registered');
snapshots.push({name, revision, commit});
writeFileSync(registry, JSON.stringify(snapshots, null, 2) + '\n');
