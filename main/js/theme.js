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
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
function cancelThemeMotion() {
 if(typeof document==='undefined')return;
 for(const icon of document.querySelectorAll('.theme-icon')) icon.getAnimations?.().forEach(animation=>animation.cancel());
}
reduced?.addEventListener('change',event=>{if(event.matches)cancelThemeMotion();});
const media=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
function source(){try{return window.localStorage;}catch{return null;}}
export function applyTheme() {
 if(typeof document==='undefined')return;
 cancelThemeMotion();
 document.documentElement.classList.add('theme-changing');
 const resolved=resolveTheme(preference,!!media?.matches);
 for(const element of document.querySelectorAll('.df-system'))element.dataset.theme=resolved;
 document.documentElement.style.colorScheme=resolved;
 document.documentElement.dataset.theme=resolved;
 for(const control of document.querySelectorAll('.theme-control')){
  control.dataset.preference=preference;
  control.dataset.appearance=resolved;
  const button=control.querySelector('[data-theme-toggle]');
  const next=resolved==='dark'?'light':'dark';
  const label=`Switch to ${next} theme. Current theme: ${resolved}${preference==='system'?' (system)':''}.`;
  button.setAttribute('aria-label',label);
  button.title=label;
  control.querySelector('[data-theme-system]').hidden=preference==='system';
 }
 for(const status of document.querySelectorAll('[data-theme-status]')){
  if(status.dataset.themeMessage!==message){
   status.dataset.themeMessage=message;status.textContent=message;
   if(failed){const retry=document.createElement('button');retry.type='button';retry.className='df-button';retry.dataset.themeRetry='';retry.textContent='Retry saving theme';retry.addEventListener('click',()=>{if(persistPreference())status.parentElement.querySelector('[data-theme-toggle]')?.focus();});status.append(retry);}
  }
  status.classList.toggle('theme-status-ok',!failed);
 }
 void document.documentElement.offsetHeight;
 document.documentElement.classList.remove('theme-changing');
}
export function createThemeControl(id) {
 const control=document.createElement('div');
 control.className='theme-control';
 control.id=id;
 // Static icons. The button's accessible name is set from the resolved theme.
 control.innerHTML=`<button type="button" class="theme-toggle df-button df-button--quiet" data-theme-toggle>
  <svg class="theme-icon theme-icon--light" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">
   <circle cx="12" cy="12" r="4"/><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4"/>
  </svg>
  <svg class="theme-icon theme-icon--dark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round">
   <path d="M20.8 14.2A9.1 9.1 0 0 1 9.8 3.2a9.1 9.1 0 1 0 11 11Z"/>
  </svg>
 </button><button type="button" class="theme-system df-button df-button--quiet" data-theme-system hidden>Use system</button>`;
 const toggle=control.querySelector('[data-theme-toggle]');
 const system=control.querySelector('[data-theme-system]');
 function choose(next) {
  const before=control.dataset.appearance;
  preference=next;
  persistPreference();
  cancelThemeMotion();
  if(before===control.dataset.appearance||reduced?.matches||!toggle.querySelector('.theme-icon').animate)return;
  const motion={duration:220,easing:'cubic-bezier(.2,0,0,1)'};
  toggle.querySelector('.theme-icon--'+before).animate(
   [{opacity:1,transform:'rotate(0deg) scale(1)'},{opacity:0,transform:'rotate(70deg) scale(.65)'}],motion);
  toggle.querySelector('.theme-icon--'+control.dataset.appearance).animate(
   [{opacity:0,transform:'rotate(-70deg) scale(.65)'},{opacity:1,transform:'rotate(0deg) scale(1)'}],motion);
 }
 toggle.addEventListener('click',()=>choose(control.dataset.appearance==='dark'?'light':'dark'));
 system.addEventListener('click',()=>{choose('system');toggle.focus();});
 return control;
}
function persistPreference(){const saved=writeTheme(source(),preference);failed=!saved;message=saved?'Theme preference saved in this browser.':'Theme applied for this session only. Preference could not be saved; check browser storage and retry.';applyTheme();return saved;}
export function initTheme() {
 if(initialized)return;initialized=true;
 const result=readTheme(source());
 if(result.status==='ready')preference=result.theme;else {failed=true;message='Theme preference could not be read. Using System for this session; existing settings are retained.';}
 document.querySelector('[data-workspace-theme]')?.replaceWith(createThemeControl('workspace-theme'));
 document.querySelector('[data-landing-theme]')?.replaceWith(createThemeControl('landing-theme'));
 media?.addEventListener('change',applyTheme);
 window.addEventListener('storage',event=>{if(event.key!==KEY&&event.key!==null)return;const next=readTheme(source());if(next.status==='ready'){preference=next.theme;failed=false;message='Theme preference updated from this browser.';}else {failed=true;message='Theme preference could not be read; current session appearance retained.';}applyTheme();});
 applyTheme();
}

export function reloadThemePreference(){const next=readTheme(source());if(next.status==='ready'){preference=next.theme;failed=false;message='Theme preference reloaded from browser settings.';}else{failed=true;message='Theme preference could not be read; current session appearance retained.';}applyTheme();}
