import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkAssets, checkProhibited, checkSyntax, checkWhitespace } from './validate.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'dataforge-validator-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(file, text) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return { root, write };
}

test('syntax checker rejects invalid JavaScript without executing valid scripts', t => {
  const { root, write } = fixture(t);
  write('good.js', 'throw new Error("must never execute");\n');
  write('bad.js', 'export const = ;\n');
  assert.equal(checkSyntax(root, ['good.js']).errors.length, 0);
  assert.equal(checkSyntax(root, ['bad.js']).errors.length, 1);
});

test('prohibited-file policy covers nested/case variants without rejecting normal source', () => {
  const rejected = ['.env', 'config/.env.production', 'config/.ENV.local', 'main/.DS_Store',
    'credentials.json', 'service-account.json', '.envrc', '.netrc', '.npmrc', '.git-credentials',
    'secret.pem', 'id_ed25519', '.aws/config', '.vercel/project.json',
    'node_modules/a.js', 'supabase/.temp/key', 'output.sqlite', 'debug.log'];
  assert.equal(checkProhibited(rejected).errors.length, rejected.length);
  assert.deepEqual(checkProhibited(['main/app.html', 'docs/source/blueprint-v2-extracted.txt',
    'supabase/migrations/001.sql', 'scripts/validate.test.mjs']).errors, []);
});

test('asset validator handles HTML/CSS/modules, root URLs, queries, Unicode and external URLs', t => {
  const { root, write } = fixture(t);
  write('main/index.html', '<!-- <img src="missing.png"> --><link href="css/base.css?v=1">\n'
    + '<script src="js/app.js"></script><img src="/image%20one.svg#icon">\n'
    + '<a href="#route">route</a><a href="https://example.com">external</a>\n');
  write('main/css/base.css', '@import "extra.css"; a { background: url("../image%20one.svg"); }');
  write('main/css/extra.css', 'a { background: url(data:image/svg+xml;base64,AAAA); }');
  write('main/js/app.js', 'import { x } from "./other.js";\nimport("./other.js");\n');
  write('main/js/other.js', 'export const x = 1;\n');
  write('main/image one.svg', '<svg/>');
  const files = ['main/index.html', 'main/css/base.css', 'main/css/extra.css',
    'main/js/app.js', 'main/js/other.js', 'main/image one.svg'];
  assert.deepEqual(checkAssets(root, files).errors, []);
  write('main/js/other.js', 'export { x } from "./missing.js";\n');
  assert.match(checkAssets(root, files).errors.join('\n'), /missing\.js/);
});

test('asset validator rejects missing/untracked assets and paths escaping the site', t => {
  const { root, write } = fixture(t);
  write('main/index.html', '<img src="missing.png"><img src="untracked.png">'
    + '<a href="../outside.txt">escape</a><img src="%ZZ.png">');
  write('main/untracked.png', 'exists locally but will not be deployed');
  write('outside.txt', 'outside site');
  assert.equal(checkAssets(root, ['main/index.html', 'outside.txt']).errors.length, 4);
});

test('whitespace checks the whole PR range and push range, including initial pushes', t => {
  const { root, write } = fixture(t);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Validator Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  write('file.txt', 'clean\n');
  git('add', '.'); git('commit', '-qm', 'clean baseline');
  const base = git('rev-parse', 'HEAD');
  write('file.txt', 'bad  \n');
  git('add', '.'); git('commit', '-qm', 'earlier whitespace defect');
  write('other.txt', 'clean latest commit\n');
  git('add', '.'); git('commit', '-qm', 'clean latest change');
  const head = git('rev-parse', 'HEAD');
  const eventPath = path.join(root, 'event.json');
  writeFileSync(eventPath, JSON.stringify({ pull_request: { base: { sha: base }, head: { sha: head } } }));
  assert.equal(checkWhitespace(root, { GITHUB_EVENT_NAME: 'pull_request', GITHUB_EVENT_PATH: eventPath }).errors.length, 1);
  for (const before of [base, '0'.repeat(40)]) {
    writeFileSync(eventPath, JSON.stringify({ before, after: head }));
    assert.equal(checkWhitespace(root, { GITHUB_EVENT_NAME: 'push', GITHUB_EVENT_PATH: eventPath }).errors.length, 1);
  }
  writeFileSync(eventPath, JSON.stringify({ before: head, after: head }));
  assert.deepEqual(checkWhitespace(root, { GITHUB_EVENT_NAME: 'push', GITHUB_EVENT_PATH: eventPath }).errors, []);
});
