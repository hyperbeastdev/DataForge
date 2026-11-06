// Component-reference interactions only. No application modules, routes or storage.
const root=document.body;
const theme=document.getElementById('preview-theme');
const preference=matchMedia('(prefers-color-scheme: dark)');
const query=new URLSearchParams(location.search);
theme.value=['light','dark'].includes(query.get('theme'))?query.get('theme'):'system';
function applyTheme(){root.dataset.theme=theme.value==='system'?(preference.matches?'dark':'light'):theme.value;}
applyTheme();theme.addEventListener('change',applyTheme);preference.addEventListener('change',applyTheme);
const status=document.getElementById('preview-status');
const announce=text=>{status.textContent=text;};
const dialog=document.getElementById('preview-dialog');
const opener=document.getElementById('preview-open-dialog');
opener.addEventListener('click',()=>{dialog.returnValue='';dialog.showModal();});
dialog.addEventListener('close',()=>{opener.focus();announce(dialog.returnValue==='confirm'?'Confirmation example completed. Nothing deleted.':'Confirmation cancelled. Nothing changed.');});
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const buttons=[...dialog.querySelectorAll('button')];
  if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus();}
  else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus();}
});
const email=document.querySelector('input[type=email]');
const error=document.getElementById(email.getAttribute('aria-describedby'));
document.getElementById('preview-check-email').addEventListener('click',()=>{
  const invalid=!email.value.trim()||!email.validity.valid;
  email.setAttribute('aria-invalid',String(invalid));email.classList.toggle('input-error',invalid);error.hidden=!invalid;
  if(invalid)email.focus();announce(invalid?'Correct the email example. Your text is retained.':'Email example is valid. Nothing submitted.');
});
for(const button of document.querySelectorAll('button:not([id])')) {
  if(button.closest('dialog'))continue;
  button.addEventListener('click',()=>announce('Appearance example only. No application data was changed.'));
}
