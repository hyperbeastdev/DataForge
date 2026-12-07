import { isStorageAvailable } from './storage.js';
import { applyTheme,initTheme } from './theme.js';
export function updateWorkspaceShell(route,id) {
 document.getElementById('toast-container')?.replaceChildren();
 if(route==='settings'){const badge=document.getElementById('settings-storage-badge');const available=isStorageAvailable();if(badge){badge.textContent=available?'Available':'Unavailable';badge.className=available?'badge badge-success':'badge badge-danger';badge.title='Availability check only; individual writes can still fail.';}}
 const respondent=route==='fill';document.body.classList.toggle('workspace-active',!respondent);
 const header=document.getElementById('workspace-shell');header.hidden=respondent;
 const names={dashboard:'Dashboard',forms:'Forms',builder:'Builder',settings:'Settings',templates:'Templates',responses:'Responses',insights:'Insights'};
 const location=names[route]||'Dashboard';
 document.getElementById('workspace-location').textContent=location;
 document.getElementById('forms-nav-summary').setAttribute('aria-label', 'Workspace navigation, ' + location);
 const builder=document.getElementById('workspace-builder-link');builder.hidden=route!=='builder';builder.href='#builder?id='+encodeURIComponent(id||'');
 for(const link of header.querySelectorAll('[data-route]')){if(link.dataset.route===route)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
 document.getElementById('forms-nav-summary').setAttribute('aria-expanded','false');
 applyTheme();
}
export function initWorkspaceShell() {
 initTheme();const header=document.getElementById('workspace-shell');
 const trackHeaderHeight = () => document.documentElement.style.setProperty(
  '--workspace-header-height', Math.ceil(header.getBoundingClientRect().height) + 'px'
 );
 trackHeaderHeight();
 if (typeof ResizeObserver === 'function') new ResizeObserver(trackHeaderHeight).observe(header);
 const navToggle = document.getElementById('forms-nav-summary');
 const menu = document.getElementById('workspace-nav-links');
 const isOpen = () => navToggle.getAttribute('aria-expanded') === 'true';
 const closeMenu = () => navToggle.setAttribute('aria-expanded', 'false');
 navToggle.addEventListener('click', () => navToggle.setAttribute('aria-expanded', String(!isOpen())));
 header.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !isOpen()) return;
  event.preventDefault();
  closeMenu();
  navToggle.focus();
 });
 menu.addEventListener('click', event => {
  if (!event.target.closest('a') || !isOpen()) return;
  closeMenu();
  navToggle.focus({ preventScroll: true });
 });
 document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !navToggle.contains(event.target)) closeMenu();
 });
 header.querySelector('.workspace-nav').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
 });
 const compact = matchMedia('(max-width: 56rem)');
 compact.addEventListener('change', () => {
  closeMenu();
  if (compact.matches && menu.contains(document.activeElement)) navToggle.focus();
  if (!compact.matches && document.activeElement === navToggle) menu.querySelector('[aria-current="page"]')?.focus();
 });
 document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.defaultPrevented)return;
  const dialog=event.target.closest('dialog[open]');if(!dialog)return;
  const controls=[...dialog.querySelectorAll('button,input,select,textarea,a[href]')].filter(e=>!e.disabled&&e.getClientRects().length);
  if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls.at(-1)?.focus();}
  else if(!event.shiftKey&&document.activeElement===controls.at(-1)){event.preventDefault();controls[0]?.focus();}
 });
}
