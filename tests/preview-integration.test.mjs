import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';
test('the application opts only its component preview into Tidal assets',()=>{
  const optedIn=readdirSync('main').filter(f=>f.endsWith('.html')).filter(f=>/css\/tidal\//.test(readFileSync('main/'+f,'utf8')));
  assert.deepEqual(optedIn,['_preview.html']);
  const preview=readFileSync('main/_preview.html','utf8');
  assert.ok(preview.includes('css/components.css')&&preview.includes('css/tidal/components.css'),'legacy and new components coexist');
  const script=readFileSync('main/js/preview-components.js','utf8');
  assert.doesNotMatch(script,/\b(?:localStorage|sessionStorage|fetch)\b|\bimport\s/,'preview must not access persistent data or application modules');
});
test('migration aliases and bridge selectors are opt-in, never global token overrides',()=>{
  const css=readFileSync('main/css/tidal/preview.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  for(const m of css.matchAll(/([^{}]+)\{/g)){
    const selector=m[1].trim();if(selector.startsWith('@'))continue;
    for(const part of selector.split(/,(?![^()]*\))/))assert.match(part.trim(),/^(?:\.tidal-preview\b|html\.tidal-preview-document\b)/,part);
  }
  assert.match(css,/--color-primary:\s*var\(--df-action\)/);
  assert.doesNotMatch(css,/:root\s*\{/);
});
