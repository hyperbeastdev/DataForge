import { readWorkspace } from './workspace-data.js';
import { readWorkspaceResponses, responseResults, formName } from './response-data.js';
import { isExampleForm } from './example-data.js';
import { responseActivity } from './insights-data.js';
import { TEMPLATE_CATALOG } from './template-catalog.js';
import { element, link, feedback, bars } from './release-ui.js';
/** Local workspace overview and create-form dialog. */

import * as state from './state.js';
import { createWorkspace } from './forms-workspace-data.js';
import { showToast } from './app.js';

/**
 * Escape HTML to prevent XSS in user-controlled form names and descriptions.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Pure calculation function for dashboard metrics.
 * Evaluates metrics exclusively from genuine stored data.
 * 
 * @param {Array<Object>} forms - List of form schemas
 * @param {Record<string, Array<Object>>} recordsMap - All records mapped by formId
 * @param {Date} [now=new Date()] - Reference date for time comparisons
 * @returns {{ totalForms: number, totalResponses: number, recentResponses: number }}
 */
export function calculateDashboardMetrics(forms = [], recordsMap = {}, now = new Date()) {
  const totalForms = Array.isArray(forms) ? forms.length : 0;
  
  let totalResponses = 0;
  let recentResponses = 0;
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  if (recordsMap && typeof recordsMap === 'object') {
    for (const formId in recordsMap) {
      const records = recordsMap[formId];
      if (Array.isArray(records)) {
        totalResponses += records.length;
        for (const record of records) {
          if (record && record.createdAt) {
            const recordDate = new Date(record.createdAt);
            if (!isNaN(recordDate.getTime()) && recordDate >= sevenDaysAgo && recordDate <= now) {
              recentResponses++;
            }
          }
        }
      }
    }
  }

  return {
    totalForms,
    totalResponses,
    recentResponses
  };
}

/**
 * Format relative date for recent form cards.
 * @param {string} isoDateString
 * @param {Date} [now=new Date()]
 * @returns {string}
 */
export function formatRelativeDate(isoDateString, now = new Date()) {
  if (!isoDateString) return 'Recently';
  const date = new Date(isoDateString);
  if (isNaN(date.getTime())) return 'Recently';

  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay < 0) return 'Just now';
  if (diffDay === 0) {
    if (diffMin < 2) return 'Just now';
    if (diffHour < 1) return `${diffMin}m ago`;
    return 'Today';
  }
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;

  const day = String(date.getDate()).padStart(2, '0');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

let activitySource = 'all';

export function refreshDashboard() {
  const container = document.getElementById('dashboard-recent-forms');
  if (!container) return;
  const workspace = readWorkspace();
  const collection = readWorkspaceResponses();
  const result = responseResults(collection, { formId: null, query: '', sort: 'newest', page: 1, pageSize: 4 });
  const examples = result.matches.filter(entry => entry.source === 'example').length;
  document.getElementById('metric-total-forms').textContent = workspace.forms.length.toLocaleString();
  document.getElementById('metric-example-responses').textContent = examples.toLocaleString();
  document.getElementById('metric-local-responses').textContent = workspace.localRecordsStatus === 'ready'
    ? (result.count - examples).toLocaleString() : 'Unavailable';
  const issues = [...workspace.issues];
  if (result.invalid || result.malformed) issues.push('Some invalid records were excluded. Open Responses to review their status.');
  feedback(document.getElementById('dashboard-feedback'), issues, { recovery: workspace.issues.length > 0 });
  const activityResult = responseResults(collection, { formId: null, query: '', sort: 'newest', page: 1, pageSize: 4, source: activitySource });
  const activity = responseActivity(activityResult.matches);
  const activityRegion = document.getElementById('dashboard-activity');
  activityRegion.replaceChildren();
  if (activity.values.length) {
    const chart = bars('Submissions over time', activity.values);
    chart.classList.add('release-activity');
    activityRegion.append(element('p', activity.from + ' to ' + activity.to + ' · UTC · ' + (activitySource === 'local' ? 'added on this device' : activitySource === 'example' ? 'fictional examples' : 'includes fictional examples'), 'release-muted'), chart);
  }
  if (!activity.values.length) activityRegion.append(element('p', workspace.localRecordsStatus !== 'ready' && activitySource === 'local'
    ? 'Local responses are unavailable. See the storage warning above.' : activityResult.count ? 'Submission dates are unavailable.' : 'No responses added on this device yet. Fill a form locally to see its activity here.', 'release-empty release-muted'));
  const latest = document.getElementById('dashboard-latest');
  latest.replaceChildren();
  for (const entry of activityResult.rows) {
    const item = element('li');
    const open = link(formName(collection, entry.formId), '#responses?id=' + encodeURIComponent(entry.formId) + '&record=' + encodeURIComponent(entry.record.id), 'dashboard-response-link');
    open.append(element('span', (entry.source === 'example' ? 'Example' : 'Added on this device') + ' · ' + (entry.source === 'example' ? entry.record.createdAt.slice(0, 10) : formatRelativeDate(entry.record.createdAt)), 'release-muted'));
    item.append(open); latest.append(item);
  }
  if (!activityResult.rows.length) latest.append(element('li', workspace.localRecordsStatus !== 'ready' && activitySource === 'local' ? 'Local responses could not be read.' : 'Your next local submission will appear here.', 'release-empty release-muted'));
  const forms = [...workspace.forms].sort((a, b) => Number(isExampleForm(a.id)) - Number(isExampleForm(b.id))
    || (isExampleForm(a.id) ? 0 : (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0))).slice(0, 5);
  const list = element('ul', '', 'dashboard-form-list');
  for (const form of forms) {
    const item = element('li');
    const example = isExampleForm(form.id);
    const rows = collection.groups.get(form.id)?.entries ?? [];
    const body = element('div');
    body.append(link(form.name, '#' + (example ? 'insights' : 'builder') + '?id=' + encodeURIComponent(form.id), 'dashboard-form-name'),
      element('p', (example ? 'Protected example' : 'Local form') + ' · ' + rows.length + ' responses · ' + (form.fields?.length ?? 0) + ' questions', 'release-muted'));
    const actions = element('div', '', 'release-actions');
    for (const [label, route] of [['Fill locally', 'fill'], ['Responses', 'responses'], ['Insights', 'insights']]) actions.append(link(label, '#' + route + '?id=' + encodeURIComponent(form.id), 'dash-link'));
    item.append(body, actions); list.append(item);
  }
  container.replaceChildren(list);
  const templates = document.getElementById('dashboard-templates');
  templates.replaceChildren();
  for (const template of TEMPLATE_CATALOG.slice(0, 3)) {
    const item = element('div');
    item.append(element('p', template.category, 'release-eyebrow'), link(template.name + ' →', '#templates', 'dashboard-form-name'),
      element('p', template.fields.length + ' questions · editable copy', 'release-muted'));
    templates.append(item);
  }
}

/* ==========================================================================
   CREATE NEW FORM MODAL WORKFLOW
   ========================================================================== */

let isSubmitting = false;

function getModalElements() {
  return {
    createDialog: document.getElementById('create-form-dialog'),
    createFormEl: document.getElementById('create-form-element'),
    feedback: document.getElementById('create-form-feedback'),
    nameInput: document.getElementById('new-form-name'),
    nameError: document.getElementById('new-form-name-error'),
    descInput: document.getElementById('new-form-description'),
    btnCancel: document.getElementById('create-form-btn-cancel'),
    btnClose: document.getElementById('create-form-btn-close'),
    btnSubmit: document.getElementById('create-form-btn-submit')
  };
}

/**
 * Open the Create New Form dialog.
 */
let createReturnFocus=null;
export function openCreateFormDialog() {
  const { createDialog, nameInput, descInput, nameError, btnSubmit, feedback } = getModalElements();
  if (!createDialog) return;

  feedback.textContent = '';
  // Reset inputs and validation state
  if (nameInput) {
    nameInput.value = '';
    nameInput.classList.remove('input-error');
    nameInput.removeAttribute('aria-invalid');
  }
  if (descInput) {
    descInput.value = '';
  }
  if (nameError) {
    nameError.style.display = 'none';
  }
  isSubmitting = false;
  if (btnSubmit) {
    btnSubmit.disabled = false;
  }

  createReturnFocus=document.activeElement;
  createDialog.showModal();
  createDialog.classList.add('open');
  createDialog.setAttribute('aria-hidden', 'false');

  // Focus input
  nameInput?.focus();
}

/**
 * Close the Create New Form dialog.
 */
export function closeCreateFormDialog() {
  const { createDialog } = getModalElements();
  if (!createDialog) return;
  if(createDialog.open)createDialog.close();
  createDialog.classList.remove('open');
  const target=createReturnFocus?.isConnected?createReturnFocus:document.getElementById('btn-create-form-welcome');
  target?.focus({preventScroll:true});
  createDialog.setAttribute('aria-hidden', 'true');
}

/**
 * Handle submission of the Create New Form modal.
 * @param {Event} e
 */
function handleCreateFormSubmit(e) {
  e.preventDefault();

  if (isSubmitting) return;

  const { nameInput, nameError, descInput, btnSubmit, feedback } = getModalElements();

  const rawName = nameInput ? nameInput.value : '';
  const trimmedName = rawName.trim();
  const rawDesc = descInput ? descInput.value : '';
  const trimmedDesc = rawDesc.trim();

  feedback.textContent = '';
  // Validate required form name
  if (!trimmedName) {
    if (nameInput) {
      nameInput.classList.add('input-error');
      nameInput.setAttribute('aria-invalid', 'true');
      nameInput.focus();
    }
    if (nameError) {
      nameError.style.display = 'flex';
      const textSpan = nameError.querySelector('.error-text');
      if (textSpan) textSpan.textContent = 'Form name is required.';
    }
    return;
  }

  // Prevent duplicate submissions
  isSubmitting = true;
  if (btnSubmit) btnSubmit.disabled = true;

  try {
    const result = createWorkspace(trimmedName, trimmedDesc);
    if (result.status === 'saved') {
      const newForm = result.form;
      // Refresh centralized state
      state.refreshData();

      // Close dialog
      closeCreateFormDialog();

      // Provide clear feedback toast
      showToast('Form Created', `"${newForm.name}" workspace is ready.`, 'success');

      // Refresh dashboard view
      refreshDashboard();
    } else {
      feedback.textContent = 'Couldn’t save this form. Check browser storage and try again.';
    }
  } catch (err) {
    console.error('DataForge: Error creating form', err);
    feedback.textContent = 'Couldn’t create this form. Your entries are still here.';
  } finally {
    isSubmitting = false;
    if (btnSubmit) btnSubmit.disabled = false;
  }
}

/* ==========================================================================
   INITIALIZATION & EVENT BINDINGS
   ========================================================================== */

/**
 * Initialize all dashboard listeners and bind modal handlers.
 */
export function initDashboard() {
  for (const control of document.querySelectorAll('[data-dashboard-source]')) control.addEventListener('click', () => {
    activitySource = control.dataset.dashboardSource;
    for (const other of document.querySelectorAll('[data-dashboard-source]')) other.setAttribute('aria-pressed', String(other === control));
    refreshDashboard();
  });
  const { createDialog, createFormEl, nameInput, nameError, btnCancel, btnClose } = getModalElements();

  createDialog?.addEventListener('cancel',event=>{event.preventDefault();closeCreateFormDialog();});
  // Bind all triggers that open the Create Form dialog
  document.addEventListener('click', (e) => {
    // 1. Any element with data-action="create-form" or #btn-create-form-welcome
    const createTrigger = e.target.closest('[data-action="create-form"], #btn-create-form-welcome');
    if (createTrigger) {
      e.preventDefault();
      openCreateFormDialog();
      return;
    }

    if (e.target.closest('[data-action="retry-dashboard"]')) {
      refreshDashboard();
      const target = document.querySelector('[data-action="retry-dashboard"]') || document.getElementById('btn-create-form-welcome');
      target.focus();
    }
  });

  // Dialog Cancel and Close buttons
  btnCancel?.addEventListener('click', closeCreateFormDialog);
  btnClose?.addEventListener('click', closeCreateFormDialog);

  // Close dialog on clicking overlay backdrop
  createDialog?.addEventListener('click', (e) => {
    if (e.target === createDialog) {
      closeCreateFormDialog();
    }
  });

  // Modal Escape key handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && createDialog?.classList.contains('open')) {
      closeCreateFormDialog();
    }
  });

  // Clear validation error upon typing
  nameInput?.addEventListener('input', () => {
    if (nameInput.classList.contains('input-error')) {
      nameInput.classList.remove('input-error');
      nameInput.removeAttribute('aria-invalid');
      if (nameError) nameError.style.display = 'none';
    }
  });

  // Dialog form submission
  createFormEl?.addEventListener('submit', handleCreateFormSubmit);

  // Initial dashboard render
  refreshDashboard();
}

