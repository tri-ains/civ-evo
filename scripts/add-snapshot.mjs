import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const [ref, name] = process.argv.slice(2);
assert.ok(ref && name, 'Usage: node scripts/add-snapshot.mjs <git-ref> <public-name>');
const revision = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], {encoding: 'utf8'}).trim();
const html = execFileSync('git', ['show', revision + ':public/index.html'], {encoding: 'utf8'});
const marker = /<meta name="ains-revision" content="[^"]+">/;
assert.ok(marker.test(html), 'Choose a revision with the public AINS interface.');
const directory = 'public/versions/' + revision;
const path = '/versions/' + revision + '/';
mkdirSync(directory, {recursive: true});
writeFileSync(directory + '/index.html', html.replace(marker, '<meta name="ains-revision" content="' + revision + '">'), {flag: 'wx'});
const catalog = JSON.parse(readFileSync('public/versions.json', 'utf8'));
catalog.push({name, path, revision});
writeFileSync('public/versions.json', JSON.stringify(catalog, null, 2) + '\n');
