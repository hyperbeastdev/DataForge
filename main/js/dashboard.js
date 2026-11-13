/** Local workspace overview and create-form dialog. */

import * as state from './state.js';
import { readFormsWorkspace, createWorkspace } from './forms-workspace-data.js';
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

function renderDashboardMetrics(metrics) {
  const counts = [
    ['metric-total-forms', metrics?.totalForms],
    ['metric-total-responses', metrics?.totalResponses],
    ['metric-recent-responses', metrics?.recentResponses]
  ];
  for (const [id, count] of counts) {
    document.getElementById(id).textContent = count?.toLocaleString() ?? '—';
  }
}

function renderRecentForms(container, forms, recordsMap) {
  if (!forms.length) {
    container.innerHTML = `
      <div class="dash-message">
        <h3>No forms yet</h3>
        <p>Create your first form to start collecting responses.</p>
      </div>`;
    return;
  }

  const updatedTime = form => Date.parse(form.updatedAt || form.createdAt) || 0;
  const recent = [...forms].sort((a, b) => updatedTime(b) - updatedTime(a)).slice(0, 5);
  const rows = recent.map(form => {
    const count = Object.hasOwn(recordsMap, form.id) ? recordsMap[form.id].length : 0;
    const updated = updatedTime(form) ? formatRelativeDate(form.updatedAt || form.createdAt) : null;
    return `<li>
      <a class="dash-form-row" href="#builder?id=${encodeURIComponent(form.id)}">
        <span class="dash-form-title">${escapeHtml(form.name)}</span>
        <span class="dash-form-meta">${count.toLocaleString()} ${count === 1 ? 'response' : 'responses'}
          ${updated ? `<span>${updated}</span>` : ''}
        </span>
        <span class="dash-arrow" aria-hidden="true">→</span>
      </a>
    </li>`;
  });
  container.innerHTML = `<ul class="dash-forms">${rows.join('')}</ul>`;
}

export function refreshDashboard() {
  const container = document.getElementById('dashboard-recent-forms');
  if (!container) return;
  const workspace = readFormsWorkspace();
  const ready = workspace.status === 'ready';
  renderDashboardMetrics(ready ? calculateDashboardMetrics(workspace.forms, workspace.recordsMap) : null);
  if (ready) {
    renderRecentForms(container, workspace.forms, workspace.recordsMap);
  } else {
    container.innerHTML = `<div class="dash-message" role="status">
      <h3>Workspace data unavailable</h3>
      <p>DataForge couldn’t read the forms or responses in this browser.</p>
      <button type="button" class="df-button" data-action="retry-dashboard">Try again</button>
    </div>`;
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

