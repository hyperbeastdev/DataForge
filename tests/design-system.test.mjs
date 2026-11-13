import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createEditor } from '../design/system/model.mjs';
const css=readFileSync(new URL('../main/css/tidal/tokens.css',import.meta.url),'utf8');
const themes=[...css.matchAll(/\.df-system(?:\[data-theme="dark"\])?\s*\{([^}]+)\}/g)].slice(0,2).map(m=>Object.fromEntries([...m[1].matchAll(/--df-([\w-]+):\s*(#[\da-f]{6})/g)].map(x=>[x[1],x[2]])));
function luminance(hex){const c=hex.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
function contrast(a,b){const [low,high]=[luminance(a),luminance(b)].sort((x,y)=>x-y);return(high+.05)/(low+.05);}
test('both themes meet text/action/status and essential boundary contrast budgets',()=>{
  assert.equal(themes.length,2);
  for(const theme of themes){for(const [fg,bg,min] of [['text','surface',4.5],['muted','surface',4.5],['muted','canvas',4.5],['text','selected',4.5],['on-action','action',4.5],['on-action','action-hover',4.5],['control','surface',3],['focus','surface',3],['focus','selected',3],['focus','canvas',3],...['danger','success','warning','info'].map(x=>[x,x+'-bg',4.5])])assert.ok(contrast(theme[fg],theme[bg])>=min,`${fg}/${bg}: ${contrast(theme[fg],theme[bg])}`);}
});
test('the entry field focus color contrasts with both control and surrounding surfaces',()=>{
  for(const theme of themes)for(const surface of ['surface','canvas','raised','selected','subtle']){
    assert.ok(contrast(theme.action,theme[surface])>=3,`action/${surface}`);
  }
});
test('selection and edits preserve separate draft values; invalid or preview commands cannot mutate them',()=>{
 const editor=createEditor();editor.rename('A longer name');assert.equal(editor.select(1),true);editor.rename('Access arrangements');assert.deepEqual(editor.snapshot().labels,['A longer name','Access arrangements']);assert.equal(editor.select(99),false);assert.equal(editor.preview(),true);assert.equal(editor.rename('lost'),false);assert.equal(editor.select(0),false);editor.edit();assert.deepEqual(editor.snapshot().labels,['A longer name','Access arrangements']);const snapshot=editor.snapshot();snapshot.labels[0]='external mutation';assert.equal(editor.snapshot().labels[0],'A longer name');
});
test('blank question blocks preview and retains the draft for correction',()=>{
 const editor=createEditor();editor.rename('   ');assert.equal(editor.preview(),false);assert.equal(editor.snapshot().mode,'edit');assert.equal(editor.snapshot().labels[0],'   ');editor.rename('Recovered');assert.equal(editor.preview(),true);
});
test('showcase static HTML, CSS and module references resolve locally',()=>{
 const base=resolve('design/system');for(const file of ['index.html','showcase.js','showcase.css']){const source=readFileSync(resolve(base,file),'utf8');const refs=[...source.matchAll(/(?:src|href)="([^"#]+)"/g),...source.matchAll(/from\s+'([^']+)'/g)];for(const m of refs){if(/^[a-z]+:/i.test(m[1]))continue;assert.ok(existsSync(resolve(dirname(resolve(base,file)),m[1])),`${file}: ${m[1]}`);}}
});
