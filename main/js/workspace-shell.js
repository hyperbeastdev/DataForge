import { isStorageAvailable } from './storage.js';
import { applyTheme,initTheme } from './theme.js';
export function updateWorkspaceShell(route,id) {
 document.getElementById('toast-container')?.replaceChildren();
 if(route==='settings'){const badge=document.getElementById('settings-storage-badge');const available=isStorageAvailable();if(badge){badge.textContent=available?'Available':'Unavailable';badge.className=available?'badge badge-success':'badge badge-danger';badge.title='Availability check only; individual writes can still fail.';}}
 const respondent=route==='fill';document.body.classList.toggle('workspace-active',!respondent);
 const header=document.getElementById('workspace-shell');header.hidden=respondent;
 const names={dashboard:'Dashboard',forms:'Forms',builder:'Builder',settings:'Settings',templates:'Templates',responses:'Responses',insights:'Insights'};
 document.getElementById('workspace-location').textContent=names[route]||'Workspace';
 const builder=document.getElementById('workspace-builder-link');builder.hidden=route!=='builder';builder.href='#builder?id='+encodeURIComponent(id||'');
 for(const link of header.querySelectorAll('[data-route]')){if(link.dataset.route===route)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
 header.querySelector('details').open=false;applyTheme();
}
export function initWorkspaceShell() {
 initTheme();const header=document.getElementById('workspace-shell');
 const trackHeaderHeight = () => document.documentElement.style.setProperty(
  '--workspace-header-height', Math.ceil(header.getBoundingClientRect().height) + 'px'
 );
 trackHeaderHeight();
 if (typeof ResizeObserver === 'function') new ResizeObserver(trackHeaderHeight).observe(header);
 header.addEventListener('keydown',event=>{if(event.key==='Escape'&&header.querySelector('details').open){event.preventDefault();header.querySelector('details').open=false;header.querySelector('summary').focus();}});
 header.addEventListener('click',event=>{if(event.target.closest('a')){header.querySelector('details').open=false;header.querySelector('summary').focus();}});
 document.addEventListener('click',event=>{if(!header.contains(event.target))header.querySelector('details').open=false;});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented)return;
  const dialog=event.target.closest('dialog[open]');if(!dialog)return;
  const controls=[...dialog.querySelectorAll('button,input,select,textarea,a')].filter(e=>!e.disabled&&e.getClientRects().length);
  if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls.at(-1)?.focus();}
  else if(!event.shiftKey&&document.activeElement===controls.at(-1)){event.preventDefault();controls[0]?.focus();}
 });
}
