import { readWorkspace } from './workspace-data.js';
import { isExampleForm } from './example-data.js';
import { applyTheme } from './theme.js';
/**
 * DataForge My Forms & Workspace Management Module
 * 
 * Responsibilities:
 * - Pure filtering and sorting of workspace forms (search, sort, activity filter)
 * - Rendering responsive, ruled form rows
 * - Managing workspace lifecycle: Open, Fill, Edit Structure, Rename, Duplicate, Delete
 * - Native action disclosures with accessible focus management
 * - Synchronization with storage layer, reactive state, and dashboard metrics
 */

import * as state from './state.js';
import { validateSchema } from './schema.js';
import { readFormsWorkspace, createWorkspace, renameWorkspace, copyWorkspace, removeWorkspace } from './forms-workspace-data.js';
import { formatRelativeDate } from './dashboard.js';
import { navigateTo } from './app.js';

// Module state for active toolbar filters
let currentFilters = {
  query: '',
  sort: 'updated_desc',
  filter: 'all'
};

/**
 * Pure function to filter and sort workspace forms.
 * 
 * @param {Array<Object>} forms - List of form schemas
 * @param {Record<string, Array<Object>>} recordsMap - All records mapped by formId
 * @param {{ query: string, sort: string, filter: string }} filterOptions
 * @returns {Array<Object>} Filtered and sorted forms
 */
export function filterAndSortForms(forms = [], recordsMap = {}, { query = '', sort = 'updated_desc', filter = 'all' } = {}) {
  let result = Array.isArray(forms) ? [...forms] : [];

  // 1. Text Search (title and description)
  const q = (query || '').trim().toLowerCase();
  if (q) {
    result = result.filter(form => {
      const name = (form.name || '').toLowerCase();
      const desc = (form.description || '').toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }

  // 2. Activity Filter
  if (filter === 'has_responses') {
    result = result.filter(form => (recordsMap[form.id]?.length || 0) > 0);
  } else if (filter === 'empty') {
    result = result.filter(form => (recordsMap[form.id]?.length || 0) === 0);
  }

  // 3. Sorting
  result.sort((a, b) => {
    const timeAUpdated = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const timeBUpdated = new Date(b.updatedAt || b.createdAt || 0).getTime();
    const timeACreated = new Date(a.createdAt || 0).getTime();
    const timeBCreated = new Date(b.createdAt || 0).getTime();
    const recsA = recordsMap[a.id]?.length || 0;
    const recsB = recordsMap[b.id]?.length || 0;
    const nameA = (a.name || '').toLowerCase();
    const nameB = (b.name || '').toLowerCase();

    switch (sort) {
      case 'created_desc':
        return timeBCreated - timeACreated;
      case 'created_asc':
        return timeACreated - timeBCreated;
      case 'name_asc':
        return nameA.localeCompare(nameB);
      case 'responses_desc':
        return recsB - recsA || timeBUpdated - timeAUpdated;
      case 'updated_desc':
      default:
        return timeBUpdated - timeAUpdated;
    }
  });

  return result;
}

/** View policy only: an empty valid schema can be edited but cannot collect answers yet. */
export function getFormReadiness(form) {
  const valid = validateSchema(form).valid;
  const empty = valid && form.fields.length === 0;
  return { valid, empty, canFill: valid && !empty };
}

export function formDateLabel(value, relative = false) {
  if (typeof value !== 'string' || !value.trim() || !Number.isFinite(new Date(value).getTime())) return 'Date unavailable';
  return relative ? formatRelativeDate(value) : new Intl.DateTimeFormat('en-GB', { day:'numeric',month:'short',year:'numeric' }).format(new Date(value));
}

let operationBlocked = false;
let editorMode = 'create';
let activeFormId = null;
let returnId = null;
let returnAction = ".btn-workspace-menu";


function node(tag, classes, text) {
  const element = document.createElement(tag);
  if (classes) element.className = classes;
  if (text !== undefined) element.textContent = text;
  return element;
}
export function setFormsRouteActive(active) {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('forms-active',active);
  if (!active) {
    closeMenus();
    for (const id of ['forms-editor-dialog','forms-delete-dialog']) {
      const dialog = document.getElementById(id); if (dialog?.open) dialog.close();
    }
  }
  applyTheme();
}
export function focusFormsHeading() {
  document.getElementById('forms-heading')?.focus({preventScroll:true});
}
function feedback(text,kind = 'info') {
  const status = document.getElementById('forms-feedback');
  status.textContent = text; status.dataset.kind = kind;
}
function focusRow(id,action = '.btn-workspace-menu') {
  const row = [...document.querySelectorAll('#forms-grid-container .workspace-card')].find(item => item.dataset.formId === id);
  (row?.querySelector(action) || document.getElementById(operationBlocked?'forms-feedback':'forms-btn-create'))?.focus({preventScroll:true});
}
function closeMenus() {
  if (typeof document === 'undefined') return;
  for (const menu of document.querySelectorAll('#view-forms details[open]')) menu.open = false;
}
function placeActionsMenu(disclosure) {
  const trigger = disclosure.querySelector('summary');
  const menu = disclosure.querySelector('.workspace-dropdown-menu');
  const anchor = trigger.getBoundingClientRect();
  const headerBottom = document.getElementById('workspace-shell').getBoundingClientRect().bottom;
  if (anchor.bottom <= headerBottom || anchor.top >= window.innerHeight) {
    disclosure.open = false;
    return;
  }
  const below = window.innerHeight - anchor.bottom - 14;
  const above = anchor.top - headerBottom - 14;
  const opensUp = menu.scrollHeight + 2 > below && above > below;
  const margin = 12;
  const menuLeft = anchor.right - menu.offsetWidth;
  const lastLeft = document.documentElement.clientWidth - menu.offsetWidth - margin;
  const clampedLeft = Math.max(margin, Math.min(menuLeft, lastLeft));
  disclosure.toggleAttribute('data-open-up', opensUp);
  menu.style.setProperty('--forms-menu-shift', (clampedLeft - menuLeft) + 'px');
  menu.style.setProperty('--forms-menu-room', Math.max(0, opensUp ? above : below) + 'px');
}

function resetAllFilters() {
  document.getElementById('forms-search-input').value = '';
  document.getElementById('forms-sort-select').value = 'updated_desc';
  document.getElementById('forms-filter-select').value = 'all';
  refreshFormsList();
}
function emptyState(container,title,description,create = false) {
  const section = node('div','forms-empty');
  section.append(node('h2','',title),node('p','',description));
  const button = node('button','df-button',create ? 'Create a form' : 'Clear search and filters');
  button.type = 'button';
  if (create) {button.dataset.action = 'create-workspace-form';button.disabled = operationBlocked;}
  else button.addEventListener('click',()=>{resetAllFilters();document.getElementById('forms-search-input').focus();});
  section.append(button); container.append(section);
}

export function refreshFormsList() {
  const container = document.getElementById('forms-grid-container');
  if (!container) return;
  // Preserve the identity of a focused row control through subscription-triggered rerenders.
  const focused = document.activeElement;
  const focusedId = focused?.closest('.workspace-card')?.dataset.formId;
  const focusedAction = focused?.classList.contains('btn-action-edit') ? '.btn-action-edit' : focused?.classList.contains('btn-action-fill') ? '.btn-action-fill' : '.btn-workspace-menu';
  const snapshot = readWorkspace();
  const usable = snapshot.localWritable;
  const trulyEmpty = usable && snapshot.forms.length === 0;
  document.querySelector('#view-forms .forms-controls').hidden = trulyEmpty;
  document.querySelector('#view-forms .forms-result-row').hidden = trulyEmpty;
  document.getElementById('forms-btn-create').disabled = !usable || operationBlocked;
  container.replaceChildren();
  const count = document.getElementById('forms-total-count');
  const results = document.getElementById('forms-result-count');
  if (snapshot.issues.length) {
    const alert = node('div', 'df-alert df-alert--warning');
    alert.append(node('p', '', snapshot.issues.join(' ')));
    const retry = node('button', 'df-button', 'Retry reading');
    retry.addEventListener('click', refreshFormsList);
    const recovery = node('a', 'df-button df-button--quiet', 'Review local data in Settings');
    recovery.href = '#settings';
    alert.append(retry, recovery);
    container.append(alert);
  }
  const {forms,recordsMap} = snapshot;
  currentFilters = { query:document.getElementById('forms-search-input').value, sort:document.getElementById('forms-sort-select').value, filter:document.getElementById('forms-filter-select').value };
  const filtered = filterAndSortForms(forms,recordsMap,currentFilters);
  document.getElementById('forms-reset-filters').hidden = !currentFilters.query.trim() && currentFilters.sort==='updated_desc' && currentFilters.filter==='all';
  count.textContent = `${forms.length} ${forms.length===1?'form':'forms'}`;
  results.textContent = `${filtered.length} of ${forms.length} ${forms.length===1?'form':'forms'}`;
  if (!forms.length) {emptyState(container,'Your first form starts here','Create questions, save the form, and record answers in this browser. Forms and records are local to this browser and profile.',true);return;}
  if (!filtered.length) {emptyState(container,'No forms match','Try another name or description, or clear your search and activity filter. Your saved forms are still here.');return;}
  const list = node('ul','forms-list');
  for (const form of filtered) {
    const item = node('li','workspace-card'); item.dataset.formId = form.id;
    const {valid,empty,canFill} = getFormReadiness(form);
    const example = isExampleForm(form.id);
    const title = node('h2','workspace-title',form.name || 'Untitled form');
    const content = node('div','forms-row-content');content.append(title);
    if (form.description?.trim()) content.append(node('p','workspace-desc',form.description));
    const metadata = node('div','workspace-meta');
    const recordCount = recordsMap[form.id]?.length || 0;
    metadata.append(node('span','forms-meta-count',`${Array.isArray(form.fields)?form.fields.length:0} ${form.fields?.length===1?'question':'questions'}`),node('span','forms-meta-count',`${recordCount} ${example ? 'example + local' : 'local'} ${recordCount===1?'record':'records'}`));
    for (const [label,value,relative] of [['Updated',form.updatedAt || form.createdAt,true],['Created',form.createdAt,false]]) {
      const date = node('time','forms-meta-date',`${label} ${formDateLabel(value,relative)}`);
      if (formDateLabel(value)!=='Date unavailable') date.dateTime=value;
      metadata.append(date);
    }
    if (example) metadata.prepend(node('span', 'release-source', 'Protected example'));
    content.append(metadata);
    if (empty) {const help=node('p','forms-empty-guidance','Add a question before filling this form.');help.id='empty_'+form.id;content.append(help);}
    if (!valid) content.append(node('p','forms-review','Needs review · saved configuration is invalid. Existing data is retained.'));
    const actions = node('div','forms-row-actions');
    for (const [className,label,route] of [['btn-action-edit',empty?'Add questions':'Edit','builder'],['btn-action-fill','Fill locally','fill']]) {
      if (example && className === 'btn-action-edit') continue;
      const button = node('button','df-button '+className,label); button.type='button';button.dataset.formId=form.id;button.disabled=!valid || operationBlocked || (className==='btn-action-fill'&&!canFill);
      if (className==='btn-action-fill'&&empty) button.setAttribute('aria-describedby','empty_'+form.id);
      button.setAttribute('aria-label',`${label}: ${form.name}`);button.addEventListener('click',()=>navigateTo(`${route}?id=${form.id}`));actions.append(button);
    }
    const disclosure = node('details','workspace-menu-wrap');
    const summary = node('summary','df-button btn-workspace-menu','Actions');summary.setAttribute('aria-label',`Actions for ${form.name}`);
    const options = node('div','workspace-dropdown-menu');
    for (const [className,label,handler] of [
      ['btn-action-rename','Rename',()=>openRenameDialog(form.id)],
      ['btn-action-duplicate',example ? 'Make editable copy' : 'Duplicate form only',()=>duplicateWorkspace(form.id)],
      ['btn-action-responses','View responses',()=>navigateTo(`responses?id=${encodeURIComponent(form.id)}`)],
      ['btn-action-insights','View insights',()=>navigateTo(`insights?id=${encodeURIComponent(form.id)}`)],
      ['btn-action-delete','Delete form and records',()=>deleteWorkspace(form.id)]
    ]) {
      if (example && ['btn-action-rename', 'btn-action-delete'].includes(className)) continue;
      const button = node('button','df-button '+className,label);button.type='button';button.dataset.formId=form.id;
      button.disabled = operationBlocked || (className==='btn-action-duplicate'&&(!valid || !usable));
      button.addEventListener('click',()=>{disclosure.open=false;handler();});options.append(button);
    }
    disclosure.addEventListener('toggle', () => {
      if (!disclosure.open) return;
      for (const other of list.querySelectorAll('details[open]')) {
        if (other !== disclosure) other.open = false;
      }
      placeActionsMenu(disclosure);
    });
    disclosure.append(summary,options);actions.append(disclosure);item.append(content,actions);list.append(item);
  }
  container.append(list);
  if (focusedId) focusRow(focusedId,focusedAction);
}

function showEditor(mode,id = null) {
  const snapshot = readFormsWorkspace();
  if (snapshot.status !== 'ready' || operationBlocked) {feedback('Local data is unavailable. Retry reading before editing.','error');return;}
  const form = snapshot.forms.find(item=>item.id===id);
  if (mode==='rename'&&!form) {feedback('That form is no longer available. Refresh the collection.','error');return;}
  editorMode=mode;activeFormId=id;returnId=id;returnAction=mode==='create'?'.btn-action-edit':'.btn-workspace-menu';
  document.getElementById('forms-editor-title').textContent = mode==='create'?'Create a local form':'Rename form';
  const name = document.getElementById('forms-editor-name'); name.value=form?.name || '';name.setAttribute('aria-invalid','false');
  document.getElementById('forms-editor-description').value='';document.getElementById('forms-editor-description-group').hidden=mode!=='create';
  document.getElementById('forms-editor-error').textContent='';
  const dialog = document.getElementById('forms-editor-dialog');dialog.showModal();name.focus();name.select();
}
export function openRenameDialog(id) {showEditor('rename',id);}
export function closeRenameDialog() {document.getElementById('forms-editor-dialog').close();}

function operationMessage(result) {
  if(result.status==='invalid-name')return 'Use a form name with 1 to 100 characters.';
  if(result.status==='missing')return 'This form is no longer available. Your other forms have not been changed.';
  if(result.status==='invalid-schema')return 'This form has an invalid saved configuration. It cannot be duplicated.';
  if(result.recoveryRequired)return 'Deletion did not complete and some local data may have changed. Stop editing. Export remaining data in Settings and review a previous backup before repairs. No successful deletion is claimed.';
  return 'Could not save the change in this browser. Your saved data was not replaced. Check browser storage and retry.';
}
export function duplicateWorkspace(id) {
  if(operationBlocked)return;
  const result = copyWorkspace(id);
  if(result.status==='saved') {
    state.refreshData();resetAllFilters();feedback(`Created “${result.form.name}” without copying records. Search and filters reset.`,'success');focusRow(result.form.id,'.btn-action-edit');
  } else {feedback(operationMessage(result),'error');focusRow(id);}
  return result;
}
export function deleteWorkspace(id) {
  const snapshot = readFormsWorkspace();
  if(snapshot.status!=='ready'||operationBlocked){feedback('Local data could not be read. Deletion is unavailable.','error');return;}
  const form = snapshot.forms.find(item=>item.id===id);
  if(!form){feedback('This form is no longer available.','error');return;}
  activeFormId=id;returnId=id;returnAction='.btn-workspace-menu';
  document.getElementById('forms-delete-title').textContent=`Delete “${form.name}”?`;
  const count=snapshot.recordsMap[id]?.length || 0;
  document.getElementById('forms-delete-description').textContent=`This permanently deletes this form and its ${count} local ${count===1?'record':'records'}. Other forms are unaffected. There is no undo. Back up in Settings first if you need a copy.`;
  document.getElementById('forms-delete-error').textContent='';document.getElementById('forms-delete-cancel').textContent='Keep form';
  document.getElementById('forms-delete-dialog').showModal();document.getElementById('forms-delete-cancel').focus();
}

export function initFormsList() {
  for(const id of ['forms-search-input','forms-sort-select','forms-filter-select'])document.getElementById(id).addEventListener(id==='forms-search-input'?'input':'change',()=>{if(document.getElementById('forms-feedback').dataset.kind==='success')feedback('');refreshFormsList();});
  document.getElementById('forms-reset-filters').addEventListener('click',()=>{resetAllFilters();document.getElementById('forms-search-input').focus();});
  document.getElementById('view-forms').addEventListener('click', event => {
    if (!event.target.closest('[data-action="create-workspace-form"]')) return;
    closeMenus();
    showEditor('create');
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('#view-forms .workspace-menu-wrap')) closeMenus();
  });
  const repositionActions = () => {
    const open = document.querySelector('#view-forms .workspace-menu-wrap[open]');
    if (open) placeActionsMenu(open);
  };
  window.addEventListener('resize', repositionActions);
  window.addEventListener('scroll', repositionActions, { passive: true });
  document.getElementById('view-forms').addEventListener('keydown',event=>{
    if(event.key==='Escape'){const menu=event.target.closest('details[open]');if(menu){event.preventDefault();menu.open=false;menu.querySelector('summary').focus();}}
  });
  const editor=document.getElementById('forms-editor-dialog'), deletion=document.getElementById('forms-delete-dialog');
  for(const dialog of [editor,deletion]) {
    dialog.addEventListener('close',()=>{if(document.body.classList.contains('forms-active'))focusRow(returnId,returnAction);});
    // Explicit wrap also covers browser-chrome focus at native dialog boundaries.
    dialog.addEventListener('keydown',event=>{
      if(event.key!=='Tab')return;
      const controls=[...dialog.querySelectorAll('button,input,textarea,a')].filter(item=>!item.disabled&&item.getClientRects().length);
      if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls.at(-1)?.focus();}
      else if(!event.shiftKey&&document.activeElement===controls.at(-1)){event.preventDefault();controls[0]?.focus();}
    });
  }
  document.getElementById('forms-editor-cancel').addEventListener('click',()=>editor.close());
  document.getElementById('forms-delete-cancel').addEventListener('click',()=>deletion.close());
  document.getElementById('forms-editor-form').addEventListener('submit',event=>{
    event.preventDefault();if(operationBlocked || !editor.open)return;
    const name=document.getElementById('forms-editor-name');
    const result=editorMode==='create'?createWorkspace(name.value,document.getElementById('forms-editor-description').value):renameWorkspace(activeFormId,name.value);
    if(result.status!=='saved') {
      document.getElementById('forms-editor-error').textContent=operationMessage(result);name.setAttribute('aria-invalid',String(result.status==='invalid-name'));name.focus();return;
    }
    returnId=result.form.id;state.refreshData();
    if(editorMode==='create')resetAllFilters();
    editor.close();feedback(`${editorMode==='create'?'Created':'Renamed'} “${result.form.name}” in this browser.${editorMode==='create'?' Search and filters reset.':''}`,'success');
    focusRow(returnId,editorMode==='create'?'.btn-action-edit':'.btn-workspace-menu');
  });
  document.getElementById('forms-delete-confirm').addEventListener('click',()=>{
    if(operationBlocked || !deletion.open)return;
    const ids=[...document.querySelectorAll('.workspace-card')].map(item=>item.dataset.formId);const index=ids.indexOf(activeFormId);
    const result=removeWorkspace(activeFormId);
    if(result.status!=='saved') {
      document.getElementById('forms-delete-error').textContent=operationMessage(result);
      if(result.recoveryRequired){operationBlocked=true;document.getElementById('forms-delete-confirm').disabled=true;document.getElementById('forms-delete-cancel').textContent='Close and review recovery';feedback(operationMessage(result),'error');refreshFormsList();}
      return;
    }
    returnId=ids[index+1] || ids[index-1] || null;
    state.refreshData();refreshFormsList();deletion.close();feedback('Form and its associated local records deleted. Other forms are unchanged.','success');focusRow(returnId);
  });
  refreshFormsList();
}
