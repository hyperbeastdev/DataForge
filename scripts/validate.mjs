import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

export function trackedFiles(root) {
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0').filter(Boolean);
}

export function checkSyntax(root, files) {
  const errors = [];
  const scripts = files.filter(file => /\.(?:mjs|cjs|js)$/.test(file));
  for (const file of scripts) {
    const result = spawnSync(process.execPath,
      ['--experimental-default-type=module', '--check', path.resolve(root, file)],
      { encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status !== 0) errors.push(`${file}: ${result.stderr.trim()}`);
  }
  return { count: scripts.length, errors };
}

export function checkProhibited(files) {
  const errors = [];
  for (const file of files) {
    const parts = file.toLowerCase().split('/');
    const name = parts.at(-1);
    if (parts.some(part => /^\.env(?:\.|$)/.test(part)
      || ['.envrc', '.netrc', '.npmrc', '.git-credentials', '.ds_store', 'thumbs.db', 'node_modules', '.vercel', '.supabase',
        '.playwright-mcp', '.aws', '.ssh'].includes(part))
      || /\.(?:pem|key|p12|pfx|log|sqlite|sqlite3|db)$/.test(name)
      || /^(?:id_rsa|id_ed25519|credentials|credentials\.json|service-account(?:[-.].*)?\.json)$/.test(name)
      || /(?:^|\/)supabase\/(?:\.temp|\.branches)(?:\/|$)/i.test(file)) {
      errors.push(`${file}: prohibited credential, environment, local-tool, or runtime file`);
    }
  }
  return { count: files.length, errors };
}

// Static-reference checks for this vanilla site, not a general HTML/JS parser.
// Computed URLs, template-generated markup, srcset and inline JS need browser QA.
export function checkAssets(root, files) {
  const tracked = new Set(files);
  const site = path.resolve(root, 'main');
  const errors = [];
  let count = 0;
  function reference(source, value) {
    const url = value.trim().replaceAll('&amp;', '&');
    if (!url || url.startsWith('#') || url.startsWith('//')
      || /^[a-z][a-z0-9+.-]*:/i.test(url)) return;
    count++;
    try {
      const pathname = decodeURIComponent(url.split(/[?#]/, 1)[0]);
      const resolved = path.resolve(url.startsWith('/') ? site : path.dirname(path.resolve(root, source)),
        url.startsWith('/') ? `.${pathname}` : pathname);
      const relative = path.relative(root, resolved).split(path.sep).join('/');
      const withinSite = path.relative(site, resolved);
      if (withinSite === '..' || withinSite.startsWith(`..${path.sep}`) || path.isAbsolute(withinSite)) {
        throw new Error('escapes the main/ static-site root');
      }
      if (!tracked.has(relative) || !statSync(resolved).isFile()) {
        throw new Error('target is missing, not a file, or not tracked by Git');
      }
    } catch (error) {
      errors.push(`${source}: ${JSON.stringify(url)} — ${error.message}`);
    }
  }
  for (const file of files.filter(file => /^main\/.*\.(?:html|css|js|mjs)$/.test(file))) {
    const text = readFileSync(path.resolve(root, file), 'utf8');
    if (file.endsWith('.html')) {
      const html = text.replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,
          block => block.slice(0, block.indexOf('>') + 1));
      for (const tag of html.matchAll(/<[a-z][^>]*>/gi)) {
        for (const match of tag[0].matchAll(/\b(?:src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
          reference(file, match[1] ?? match[2] ?? match[3]);
        }
      }
    }
    if (/\.(?:html|css)$/.test(file)) {
      const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const match of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)) {
        reference(file, match[1] ?? match[2] ?? match[3]);
      }
      for (const match of css.matchAll(/@import\s+["']([^"']+)["']/gi)) reference(file, match[1]);
    }
    if (/\.(?:js|mjs)$/.test(file)) {
      for (const match of text.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"\r\n]+)['"]/g)) {
        reference(file, match[1]);
      }
      for (const match of text.matchAll(/\bimport\s*\(\s*['"]([^'"\r\n]+)['"]\s*\)/g)) reference(file, match[1]);
    }
  }
  return { count, errors };
}

export function checkWhitespace(root, env = process.env) {
  let range;
  if (env.GITHUB_EVENT_PATH) {
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
    if (env.GITHUB_EVENT_NAME === 'pull_request') {
      // Inspect the PR's complete change range, not merely its latest commit.
      range = [`${event.pull_request.base.sha}...${event.pull_request.head.sha}`];
    } else if (env.GITHUB_EVENT_NAME === 'push') {
      const before = /^0+$/.test(event.before)
        ? git(root, 'hash-object', '-t', 'tree', '--stdin') : event.before;
      range = [before, event.after];
    } else throw new Error(`Unsupported CI event: ${env.GITHUB_EVENT_NAME}`);
  } else range = [git(root, 'merge-base', 'origin/develop', 'HEAD')];
  const result = spawnSync('git', ['-c', 'core.whitespace=blank-at-eol,blank-at-eof,space-before-tab',
    'diff', '--check', ...range, '--'], { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  return { count: 1, errors: result.status === 0 ? [] : [(result.stdout + result.stderr).trim()] };
}

export function run(mode, root = process.cwd()) {
  const files = trackedFiles(root);
  const checks = { syntax: checkSyntax, assets: checkAssets, prohibited: (_, list) => checkProhibited(list),
    whitespace: root => checkWhitespace(root) };
  if (!Object.hasOwn(checks, mode)) throw new Error('Use syntax, assets, whitespace, or prohibited');
  const result = checks[mode](root, files);
  for (const error of result.errors) console.error(error);
  console.log(`${mode}: ${result.errors.length ? 'FAIL' : 'PASS'} (${result.count} items checked)`);
  return result.errors.length === 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = run(process.argv[2]) ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
