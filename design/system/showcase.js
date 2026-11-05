import { createEditor } from './model.mjs';
const root=document.documentElement;
const theme=document.getElementById('theme');
const query=new URLSearchParams(location.search);
const media=matchMedia('(prefers-color-scheme: dark)');
theme.value=['light','dark'].includes(query.get('theme'))?query.get('theme'):'system';
function applyTheme(){root.dataset.theme=theme.value==='system'?(media.matches?'dark':'light'):theme.value;}
applyTheme();media.addEventListener('change',applyTheme);theme.addEventListener('change',applyTheme);
const announce=text=>{document.getElementById('demo-status').textContent=text;};
document.getElementById('control-form').addEventListener('submit',e=>{
  e.preventDefault();const email=document.getElementById('email');const invalid=!email.validity.valid;
  email.setAttribute('aria-invalid',String(invalid));document.getElementById('email-error').hidden=!invalid;
  if(invalid)email.focus();announce(invalid?'Correct the email example. Your text is retained.':'Email example is valid. Nothing submitted.');
});
const states={empty:['No responses yet','This is an empty dataset example.'],loading:['Loading example','No network request is running.'],error:['Records could not be loaded','A read failure is not an empty dataset. Preserve the last view and offer retry.'],denied:['Access unavailable','A future product must verify ownership before showing records.'],closed:['This form is closed','No answers can be submitted in this demonstration.'],invalid:['This form cannot be opened','Preserve the original schema and offer explicit recovery; never create a replacement silently.']};
function showState(){const state=document.getElementById('state').value;const target=document.getElementById('state-example');target.replaceChildren();const h=document.createElement('h3');h.textContent=states[state][0];const p=document.createElement('p');p.textContent=states[state][1];target.append(h,p);target.setAttribute('aria-busy',String(state==='loading'));if(state==='loading'){const skeleton=document.createElement('div');skeleton.className='df-skeleton';skeleton.setAttribute('aria-hidden','true');target.append(skeleton);}}
document.getElementById('state').addEventListener('change',showState);showState();
const editor=createEditor();const label=document.getElementById('question-label');
function render(){const s=editor.snapshot();const previewing=s.mode==='preview';document.querySelectorAll('[data-select]').forEach((b,i)=>{b.textContent=String(i+1).padStart(2,'0')+' / '+(s.labels[i]||'Untitled question');b.setAttribute('aria-pressed',String(i===s.selected));b.disabled=previewing;});if(document.activeElement!==label)label.value=s.labels[s.selected];const invalid=!s.labels[s.selected].trim();label.setAttribute('aria-invalid',String(invalid));document.getElementById('question-error').hidden=!invalid;document.getElementById('selection-note').textContent='Question '+(s.selected+1)+' of '+s.labels.length+' selected. Changes affect only this temporary reference.';document.getElementById('editor').hidden=previewing;document.getElementById('preview').hidden=!previewing;document.getElementById('mode-label').textContent=previewing?'Respondent preview · no submission':'Editing · temporary draft';document.getElementById('mode').textContent=previewing?'Return to editing':'Enter preview';document.getElementById('mode').setAttribute('aria-pressed',String(previewing));}
document.querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>{editor.select(Number(b.dataset.select));render();label.focus();}));
label.addEventListener('input',()=>{editor.rename(label.value);render();});
document.getElementById('mode').addEventListener('click',()=>{if(editor.snapshot().mode==='preview'){editor.edit();document.getElementById('preview').replaceChildren();}else{if(!editor.preview()){editor.select(editor.snapshot().labels.findIndex(text=>!text.trim()));render();announce('Add a label to every question before previewing.');label.focus();return;}const target=document.getElementById('preview');target.replaceChildren();editor.snapshot().labels.forEach((text,i)=>{const wrapper=document.createElement('label');wrapper.className='df-field';const span=document.createElement('span');span.textContent=text;const input=document.createElement(i===0?'input':'textarea');input.className='df-input';wrapper.append(span,input);target.append(wrapper);});}render();announce('Mode changed. Draft retained; preview answers are cleared when returning to editing.');});render();
function renderTable(){const count=Number(document.getElementById('column-count').value);const table=document.getElementById('records');table.replaceChildren();const caption=table.createCaption();caption.textContent=count+' columns · 2 fictional records';const head=table.createTHead().insertRow();const names=['Response','Name','Received · IST'];for(let i=0;i<count;i++){const th=document.createElement('th');th.scope='col';th.textContent=names[i]||'Question '+(i-2);head.append(th);}const body=table.createTBody();for(let r=0;r<2;r++){const row=body.insertRow();for(let i=0;i<count;i++){const cell=row.insertCell();cell.textContent=i===0?'DF–00'+(48-r):i===1?['Ananya Krishnamurthy–Fernandes','Mira Sen'][r]:i===2?'06 Nov 2026 · 10:42':i===3?'Please confirm the step-free route and provide written instructions before the session.':'No answer';}}}
document.getElementById('column-count').addEventListener('change',renderTable);renderTable();
const dialog=document.getElementById('dialog');let opener;
for(const id of ['open-dialog','open-delete'])document.getElementById(id).addEventListener('click',e=>{opener=e.currentTarget;dialog.showModal();});
dialog.addEventListener('close',()=>{opener?.focus();announce(dialog.returnValue==='discard'?'Example confirmed; no data deleted.':'Confirmation cancelled; no data changed.');});
document.querySelectorAll('button:not([id]):not([data-select]):not([disabled])').forEach(b=>{if(!b.closest('form'))b.addEventListener('click',()=>announce('Appearance example only. Nothing changed.'));});
document.getElementById('primary-demo').addEventListener('click',()=>announce('Primary action appearance demonstrated. No save operation exists here.'));

// Keep the two-action confirmation cycle predictable even when the browser would move focus to its chrome.
dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const buttons=[...dialog.querySelectorAll('button:not(:disabled)')];
  const first=buttons[0],last=buttons.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
