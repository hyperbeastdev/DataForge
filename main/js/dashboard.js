/**
 * DataForge Dashboard Module
 * 
 * Responsibilities:
 * - Pure calculation of dashboard metrics (Total Forms, Total Responses, Active Templates, Recent Responses)
 * - Rendering dashboard greeting, metric cards, and recent forms
 * - Rendering honest empty states when no data exists
 * - Managing the "Create New Form" dialog workflow with client-side validation
 * - Synchronizing with centralized state and storage
 */

import * as storage from './storage.js';
import * as state from './state.js';
import { BUILTIN_TEMPLATES, createDefaultSchema } from './schema.js';
import { showToast, navigateTo } from './app.js';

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
 * @param {number} templatesCount - Number of built-in templates
 * @param {Date} [now=new Date()] - Reference date for time comparisons
 * @returns {{ totalForms: number, totalResponses: number, activeTemplates: number, recentResponses: number }}
 */
export function calculateDashboardMetrics(forms = [], recordsMap = {}, templatesCount = 0, now = new Date()) {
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
    activeTemplates: templatesCount,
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

/**
 * Generate a dynamic greeting based on the current local hour.
 * @param {Date} [now=new Date()]
 * @returns {string}
 */
export function getDynamicGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ==========================================================================
   DOM RENDERING FUNCTIONS
   ========================================================================== */

/**
 * Update the dynamic greeting in the dashboard banner.
 */
export function renderDashboardGreeting() {
  const greetingEl = document.getElementById('dashboard-greeting');
  if (greetingEl) {
    const greeting = getDynamicGreeting();
    greetingEl.textContent = `${greeting} — Turn Your Data Into Meaningful Insights`;
  }
}

/**
 * Render the four metric cards with computed metrics.
 * @param {{ totalForms: number, totalResponses: number, activeTemplates: number, recentResponses: number }} metrics
 */
export function renderDashboardMetrics(metrics) {
  const formsEl = document.getElementById('metric-total-forms');
  const responsesEl = document.getElementById('metric-total-responses');
  const templatesEl = document.getElementById('metric-active-templates');
  const recentEl = document.getElementById('metric-recent-responses');

  if (formsEl) formsEl.textContent = metrics.totalForms.toLocaleString();
  if (responsesEl) responsesEl.textContent = metrics.totalResponses.toLocaleString();
  if (templatesEl) templatesEl.textContent = metrics.activeTemplates.toLocaleString();
  if (recentEl) recentEl.textContent = metrics.recentResponses.toLocaleString();
}

/**
 * Render the recent forms list or its contextual empty state.
 * @param {Array<Object>} forms
 * @param {Record<string, Array<Object>>} recordsMap
 */
export function renderRecentForms(forms = [], recordsMap = {}) {
  const container = document.getElementById('dashboard-recent-forms');
  const countBadge = document.getElementById('recent-forms-count');
  const viewAllLink = document.getElementById('recent-forms-view-all');

  if (!container) return;

  const count = forms.length;
  if (countBadge) {
    countBadge.textContent = `${count} ${count === 1 ? 'form' : 'forms'}`;
  }

  // Toggle View All visibility
  if (viewAllLink) {
    viewAllLink.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  // Empty state when no forms exist
  if (count === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: var(--space-8) var(--space-4);">
        <div class="empty-state-icon" style="width: 44px; height: 44px; margin-bottom: var(--space-3);">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h4 style="font-size: var(--text-sm); font-weight: var(--font-semibold); color: var(--color-text); margin-bottom: 4px;">No forms created yet</h4>
        <p style="font-size: var(--text-xs); color: var(--color-text-secondary); margin-bottom: var(--space-4); max-width: 240px; line-height: var(--leading-normal);">Create your first form workspace or start from a prebuilt template.</p>
        <button type="button" class="btn btn-primary btn-sm" data-action="create-form">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span>Create Your First Form</span>
        </button>
      </div>
    `;
    return;
  }

  // Sort by updatedAt descending (newest activity first)
  const sortedForms = forms.slice().sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  // Display top 5 most recently updated forms
  const recentForms = sortedForms.slice(0, 5);

  let html = '<div class="recent-forms-list">';
  recentForms.forEach(form => {
    const formRecords = recordsMap[form.id] || [];
    const recCount = formRecords.length;
    const badgeClass = recCount > 0 ? 'badge-primary' : 'badge-neutral';
    const relativeTime = formatRelativeDate(form.updatedAt || form.createdAt);
    const safeName = escapeHtml(form.name);
    const safeDesc = form.description ? escapeHtml(form.description) : 'No description provided';

    html += `
      <div class="recent-form-item" data-form-id="${form.id}">
        <div class="recent-form-info">
          <div class="recent-form-header">
            <h4 class="recent-form-name" title="${safeName}">${safeName}</h4>
            <span class="badge ${badgeClass}" style="font-size: 11px;">${recCount} ${recCount === 1 ? 'record' : 'records'}</span>
          </div>
          <p class="recent-form-desc" title="${safeDesc}">${safeDesc}</p>
          <div class="recent-form-meta">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>Updated ${relativeTime}</span>
          </div>
        </div>
        <div class="recent-form-actions">
          <button type="button" class="btn btn-sm btn-secondary btn-open-form" data-form-id="${form.id}" aria-label="Open ${safeName} workspace">
            <span>Open</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>
    `;
  });
  html += '</div>';

  container.innerHTML = html;
}

/**
 * Master dashboard refresh routine.
 * Called on page initialization and whenever application state updates.
 */
export function refreshDashboard() {
  const currentState = state.getState();
  const forms = currentState.forms || [];
  const recordsMap = storage.getAllRecordsMap();
  const templatesCount = BUILTIN_TEMPLATES.length;

  // 1. Calculate pure metrics
  const metrics = calculateDashboardMetrics(forms, recordsMap, templatesCount);

  // 2. Render UI components
  renderDashboardGreeting();
  renderDashboardMetrics(metrics);
  renderRecentForms(forms, recordsMap);
}

/* ==========================================================================
   CREATE NEW FORM MODAL WORKFLOW
   ========================================================================== */

let isSubmitting = false;

function getModalElements() {
  return {
    createDialog: document.getElementById('create-form-dialog'),
    createFormEl: document.getElementById('create-form-element'),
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
  const { createDialog, nameInput, descInput, nameError, btnSubmit } = getModalElements();
  if (!createDialog) return;

  // Reset inputs and validation state
  if (nameInput) {
    nameInput.value = '';
    nameInput.classList.remove('input-error');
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

  const { nameInput, nameError, descInput, btnSubmit } = getModalElements();

  const rawName = nameInput ? nameInput.value : '';
  const trimmedName = rawName.trim();
  const rawDesc = descInput ? descInput.value : '';
  const trimmedDesc = rawDesc.trim();

  // Validate required form name
  if (!trimmedName) {
    if (nameInput) {
      nameInput.classList.add('input-error');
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
    // Create new form schema
    const newForm = createDefaultSchema(trimmedName, trimmedDesc);

    // Save using storage layer
    const saved = storage.saveForm(newForm);

    if (saved) {
      // Refresh centralized state
      state.refreshData();

      // Close dialog
      closeCreateFormDialog();

      // Provide clear feedback toast
      showToast('Form Created', `"${newForm.name}" workspace is ready.`, 'success');

      // Refresh dashboard view
      refreshDashboard();
    } else {
      showToast('Error', 'Failed to save form to local storage.', 'error');
    }
  } catch (err) {
    console.error('DataForge: Error creating form', err);
    showToast('Error', 'An unexpected error occurred while creating the form.', 'error');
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

    // 2. Open form button clicked inside recent forms
    const openBtn = e.target.closest('.btn-open-form');
    if (openBtn) {
      e.preventDefault();
      const formId = openBtn.dataset.formId;
      if (formId) {
        navigateTo('forms');
      }
      return;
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
      if (nameError) nameError.style.display = 'none';
    }
  });

  // Dialog form submission
  createFormEl?.addEventListener('submit', handleCreateFormSubmit);

  // Initial dashboard render
  refreshDashboard();
}

