// One preference, one existing settings key. No form or record access.
const KEY='dataforge_settings';
export const THEMES=['system','light','dark'];
export function readTheme(source) {
 try {const raw=source.getItem(KEY);if(raw===null)return {status:'ready',theme:'system'};const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value))return {status:'unavailable'};return {status:'ready',theme:THEMES.includes(value.theme)?value.theme:'system'};}catch{return {status:'unavailable'};}
}
export function writeTheme(source,theme) {
 if(!THEMES.includes(theme))return false;
 try {const raw=source.getItem(KEY);const value=raw===null?{}:JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value))return false;source.setItem(KEY,JSON.stringify({...value,theme}));return true;}catch{return false;}
}
export const resolveTheme=(preference,dark)=>preference==='system'?(dark?'dark':'light'):preference;
let preference='system';let message='';let failed=false;let initialized=false;
const media=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
function source(){try{return window.localStorage;}catch{return null;}}
export function applyTheme() {
 if(typeof document==='undefined')return;
 document.documentElement.classList.add('theme-changing');
 const resolved=resolveTheme(preference,!!media?.matches);
 for(const element of document.querySelectorAll('.df-system'))element.dataset.theme=resolved;
 document.documentElement.style.colorScheme=resolved;
 for(const select of document.querySelectorAll('[data-theme-select]'))select.value=preference;
 for(const status of document.querySelectorAll('[data-theme-status]')){
  if(status.dataset.themeMessage!==message){
   status.dataset.themeMessage=message;status.textContent=message;
   if(failed){const retry=document.createElement('button');retry.type='button';retry.className='df-button';retry.dataset.themeRetry='';retry.textContent='Retry saving theme';retry.addEventListener('click',()=>{if(persistPreference())document.querySelector('#workspace-shell:not([hidden]) select,#view-fill.active #runner-theme')?.focus();});status.append(retry);}
  }
  status.classList.toggle('theme-status-ok',!failed);
 }
 void document.documentElement.offsetHeight;
 document.documentElement.classList.remove('theme-changing');
}
export function bindThemeSelect(select) {
 if(!select||select.dataset.themeBound)return;
 select.dataset.themeBound='true';select.value=preference;
 select.addEventListener('change',()=>{
  if(!THEMES.includes(select.value))return;
  preference=select.value;
  persistPreference();
 });
}
function persistPreference(){const saved=writeTheme(source(),preference);failed=!saved;message=saved?'Theme preference saved in this browser.':'Theme applied for this session only. Preference could not be saved; check browser storage and retry.';applyTheme();return saved;}
export function initTheme() {
 if(initialized)return;initialized=true;
 const result=readTheme(source());
 if(result.status==='ready')preference=result.theme;else {failed=true;message='Theme preference could not be read. Using System for this session; existing settings are retained.';}
 for(const select of document.querySelectorAll('[data-theme-select]'))bindThemeSelect(select);
 media?.addEventListener('change',applyTheme);
 window.addEventListener('storage',event=>{if(event.key!==KEY&&event.key!==null)return;const next=readTheme(source());if(next.status==='ready'){preference=next.theme;failed=false;message='Theme preference updated from this browser.';}else {failed=true;message='Theme preference could not be read; current session appearance retained.';}applyTheme();});
 applyTheme();
}

export function reloadThemePreference(){const next=readTheme(source());if(next.status==='ready'){preference=next.theme;failed=false;message='Theme preference reloaded from browser settings.';}else{failed=true;message='Theme preference could not be read; current session appearance retained.';}applyTheme();}
