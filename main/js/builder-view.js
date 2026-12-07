import { applyTheme } from './theme.js';
export const applyBuilderTheme=applyTheme;
export function setBuilderRouteActive(active) {
  if(typeof document==='undefined')return;
  document.body.classList.toggle('builder-active',active);
  const confirmation=document.getElementById('confirm-dialog');
  confirmation?.classList.add('df-system');
  confirmation?.classList.toggle('tidal-builder-overlay',active);
  const toasts=document.getElementById('toast-container');
  toasts?.classList.add('df-system');
  toasts?.classList.toggle('tidal-builder-toasts',active);
  if(!active) {
    toasts?.removeAttribute('data-theme');
    confirmation?.removeAttribute('data-theme');
    const preview=document.getElementById('builder-preview-modal');
    if(preview?.open) preview.close();
    const reorder = document.getElementById('builder-reorder-dialog');
    if (reorder?.open) reorder.close();
  }
  applyBuilderTheme();
}
export function initBuilderTheme() {applyTheme();}
export function renderOutline(fields, selected) {
  if(typeof document==='undefined')return;
  const outline=document.getElementById('builder-outline');
  if(!outline)return;
  outline.replaceChildren();
  for(const [index,field] of fields.entries()) {
    const item=document.createElement('li');
    const button=document.createElement('button');
    button.type='button';button.className='outline-question';button.dataset.fieldId=field.id;
    const number=document.createElement('span');number.className='outline-number';number.textContent=String(index+1).padStart(2,'0');
    const text=document.createElement('span');text.textContent=field.label||'Untitled question';
    const type=document.createElement('small');type.textContent=field.type;
    text.append(type);button.append(number,text);item.append(button);outline.append(item);
  }
  syncSelection(selected);
}
export function syncSelection(id) {
  if(typeof document==='undefined')return;
  for(const element of document.querySelectorAll('#builder-outline [data-field-id],#canvas-fields-container .canvas-field-card')) {
    const selected=element.dataset.fieldId===id;
    element.classList.toggle('selected',selected);
    if(selected)element.setAttribute('aria-current','true');else element.removeAttribute('aria-current');
  }
}
export function revealQuestion(id) {
  if(typeof document==='undefined')return;
  const element=document.querySelector(`#canvas-fields-container [data-field-id="${id}"]`);
  if(!element || !element.getClientRects().length)return;
  const bounds=element.getBoundingClientRect();
  if(bounds.top<0||bounds.bottom>innerHeight)element.scrollIntoView({block:'nearest',behavior:'auto'});
}
export function builderMessage(text,kind='info') {
  if(typeof document==='undefined')return;
  const message=document.getElementById('builder-feedback');
  if(message){message.textContent=text;message.dataset.kind=kind;}
}
