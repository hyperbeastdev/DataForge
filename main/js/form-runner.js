/**
 * DataForge Dynamic Form Runner & Submission Interface
 * 
 * Responsibilities:
 * - Dynamic form rendering from saved schemas (#fill?id={formId})
 * - Support for all 8 field types (Text, Number, Email, Date, Select, Radio, Rating, Textarea)
 * - Real-time client-side validation integration via validation.js
 * - Safe response collection, local persistence in storage.js, and state sync
 * - Accessible error display, focus management, and duplicate submission prevention
 * - Polished post-submission success state with quick actions
 * - Graceful handling of missing, empty, or malformed schemas
 */

import * as storage from './storage.js';
import * as state from './state.js';
import { FIELD_TYPES } from './schema.js';
import { validateFormData, validateFieldValue } from './validation.js';
import { escapeHtml } from './dashboard.js';
import { showToast, navigateTo } from './app.js';

// Module State
let currentForm = null;
let fieldValues = {};
let isSubmitting = false;

/* ==========================================================================
   FORM RUNNER INITIALIZATION & ROUTE LOADING
   ========================================================================== */

/**
 * Load and render a form into the Form Runner view.
 * @param {string|null} formId
 */
export function loadFormRunner(formId) {
  const container = document.getElementById('form-runner-container');
  if (!container) return;

  // Case 1: Missing or Invalid form ID
  if (!formId) {
    const allForms = storage.getForms();
    if (allForms.length > 0) {
      // Pick first form if available and update hash
      navigateTo(`fill?id=${allForms[0].id}`);
      return;
    } else {
      renderNoFormsState(container);
      return;
    }
  }

  const form = storage.getFormById(formId);

  // Case 2: Form not found in storage
  if (!form) {
    renderNotFoundState(container, formId);
    return;
  }

  // Case 3: Form exists but has 0 fields
  if (!Array.isArray(form.fields) || form.fields.length === 0) {
    renderEmptyFormState(container, form);
    return;
  }

  // Case 4: Valid form with fields
  currentForm = form;
  fieldValues = {};
  isSubmitting = false;

  renderFormRunner(container, form);
}

/* ==========================================================================
   DOM RENDERING: FORM RUNNER INTERFACE
   ========================================================================== */

/**
 * Render the full form runner experience.
 * @param {HTMLElement} container
 * @param {Object} form
 */
function renderFormRunner(container, form) {
  const safeName = escapeHtml(form.name || 'Untitled Form');
  const safeDesc = form.description ? escapeHtml(form.description) : 'Please fill out the information below.';
  const fields = form.fields;

  let fieldsHtml = '';
  fields.forEach((field, index) => {
    fieldsHtml += renderFieldInputGroup(field, index);
  });

  container.innerHTML = `
    <div class="runner-container">
      
      <!-- Runner Top Navigation Bar -->
      <div class="runner-nav-bar">
        <a href="#forms" class="btn btn-ghost btn-sm" id="runner-btn-back">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          <span>Back to Forms</span>
        </a>

        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <span class="header-status-pill" title="Responses are saved directly in your browser's localStorage">
            <span class="status-dot"></span>
            <span>Local Storage</span>
          </span>
          <a href="#builder?id=${form.id}" class="btn btn-secondary btn-sm" title="Edit form structure in Form Builder">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>Edit Form</span>
          </a>
        </div>
      </div>

      <!-- Main Form Card -->
      <div class="runner-card">
        
        <!-- Header -->
        <div class="runner-header">
          <div class="runner-brand-eyebrow">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span>DataForge Form Collection</span>
          </div>
          <h1 class="runner-title">${safeName}</h1>
          <p class="runner-desc">${safeDesc}</p>
        </div>

        <!-- Dynamic Form Element -->
        <form id="runner-submission-form" novalidate>
          <div class="runner-fields-list">
            ${fieldsHtml}
          </div>

          <!-- Actions Footer -->
          <div class="runner-actions">
            <button type="button" class="btn btn-ghost btn-sm" id="runner-btn-reset">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              <span>Clear Form</span>
            </button>

            <div style="display: flex; align-items: center; gap: var(--space-3);">
              <button type="submit" class="btn btn-primary" id="runner-btn-submit">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Submit Response</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  `;

  bindRunnerFormEvents(container, form);
}

/**
 * Generate semantic HTML for an individual field input group.
 * @param {Object} field
 * @param {number} index
 * @returns {string}
 */
function renderFieldInputGroup(field, index) {
  const safeLabel = escapeHtml(field.label || `Field ${index + 1}`);
  const reqMark = field.required ? '<span class="required-mark" title="Required field">*</span>' : '';
  const placeholder = escapeHtml(field.placeholder || '');
  const fieldId = field.id;

  let controlHtml = '';

  switch (field.type) {
    case FIELD_TYPES.TEXT:
      controlHtml = `
        <input type="text" id="field_${fieldId}" name="${fieldId}" class="form-input runner-input" placeholder="${placeholder}" autocomplete="off">
      `;
      break;

    case FIELD_TYPES.NUMBER: {
      const min = field.min !== null && field.min !== undefined && field.min !== '' ? `min="${field.min}"` : '';
      const max = field.max !== null && field.max !== undefined && field.max !== '' ? `max="${field.max}"` : '';
      const step = field.step ? `step="${field.step}"` : 'step="any"';
      controlHtml = `
        <input type="number" id="field_${fieldId}" name="${fieldId}" class="form-input runner-input" placeholder="${placeholder || '0'}" ${min} ${max} ${step}>
      `;
      break;
    }

    case FIELD_TYPES.EMAIL:
      controlHtml = `
        <input type="email" id="field_${fieldId}" name="${fieldId}" class="form-input runner-input" placeholder="${placeholder || 'name@example.com'}" autocomplete="email">
      `;
      break;

    case FIELD_TYPES.DATE:
      controlHtml = `
        <input type="date" id="field_${fieldId}" name="${fieldId}" class="form-input runner-input">
      `;
      break;

    case FIELD_TYPES.SELECT: {
      const options = Array.isArray(field.options) ? field.options : [];
      controlHtml = `
        <select id="field_${fieldId}" name="${fieldId}" class="form-select runner-input">
          <option value="">-- Select an option --</option>
          ${options.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
        </select>
      `;
      break;
    }

    case FIELD_TYPES.RADIO: {
      const options = Array.isArray(field.options) ? field.options : [];
      controlHtml = `
        <div class="form-radio-group" role="radiogroup" aria-labelledby="label_${fieldId}">
          ${options.map((opt, optIdx) => `
            <label class="form-radio-label">
              <input type="radio" name="${fieldId}" value="${escapeHtml(opt)}" class="runner-input-radio" id="field_${fieldId}_${optIdx}">
              <span>${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
      `;
      break;
    }

    case FIELD_TYPES.RATING: {
      const max = field.max || 5;
      let starsHtml = '';
      for (let s = 1; s <= max; s++) {
        starsHtml += `
          <button type="button" class="rating-star-btn" data-field-id="${fieldId}" data-value="${s}" aria-label="${s} of ${max} stars" role="radio" aria-checked="false">
            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </button>
        `;
      }
      controlHtml = `
        <div class="form-rating-widget" role="radiogroup" aria-labelledby="label_${fieldId}" data-field-id="${fieldId}">
          ${starsHtml}
          <span class="rating-text-feedback" id="rating_text_${fieldId}" style="margin-left: 8px; font-size: var(--text-xs); color: var(--color-text-secondary);"></span>
          <input type="hidden" id="field_${fieldId}" name="${fieldId}" value="" class="runner-input-hidden">
        </div>
      `;
      break;
    }

    case FIELD_TYPES.TEXTAREA:
      controlHtml = `
        <textarea id="field_${fieldId}" name="${fieldId}" class="form-textarea runner-input" rows="${field.rows || 3}" placeholder="${placeholder}"></textarea>
      `;
      break;
  }

  return `
    <div class="runner-form-group" id="group_${fieldId}">
      <label class="form-label" id="label_${fieldId}" for="field_${fieldId}">
        ${safeLabel} ${reqMark}
      </label>
      ${controlHtml}
      
      <!-- Inline Error Message Container -->
      <span class="form-error" id="error_${fieldId}" style="display: none;">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span class="error-text"></span>
      </span>
    </div>
  `;
}

/* ==========================================================================
   EVENT HANDLERS & VALIDATION CLEARING
   ========================================================================== */

/**
 * Bind live input listeners, rating stars, and submission handling.
 * @param {HTMLElement} container
 * @param {Object} form
 */
function bindRunnerFormEvents(container, form) {
  const formEl = container.querySelector('#runner-submission-form');
  const btnReset = container.querySelector('#runner-btn-reset');

  // 1. Text, number, email, textarea inputs
  formEl?.addEventListener('input', (e) => {
    const input = e.target;
    const fieldId = input.name;
    if (!fieldId) return;

    fieldValues[fieldId] = input.value;
    clearFieldError(fieldId);
  });

  // 2. Select and radio changes
  formEl?.addEventListener('change', (e) => {
    const input = e.target;
    const fieldId = input.name;
    if (!fieldId) return;

    fieldValues[fieldId] = input.value;
    clearFieldError(fieldId);
  });

  // 3. Interactive Star Rating handling
  container.querySelectorAll('.rating-star-btn').forEach(starBtn => {
    starBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const fieldId = starBtn.dataset.fieldId;
      const val = parseInt(starBtn.dataset.value, 10);
      setRatingValue(container, fieldId, val);
    });

    // Keyboard support for rating buttons (Arrow keys, Space, Enter)
    starBtn.addEventListener('keydown', (e) => {
      const fieldId = starBtn.dataset.fieldId;
      const currentVal = parseInt(starBtn.dataset.value, 10);
      const field = form.fields.find(f => f.id === fieldId);
      const max = field?.max || 5;

      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        const nextVal = Math.min(max, currentVal + 1);
        setRatingValue(container, fieldId, nextVal);
        container.querySelector(`.rating-star-btn[data-field-id="${fieldId}"][data-value="${nextVal}"]`)?.focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        const prevVal = Math.max(1, currentVal - 1);
        setRatingValue(container, fieldId, prevVal);
        container.querySelector(`.rating-star-btn[data-field-id="${fieldId}"][data-value="${prevVal}"]`)?.focus();
      }
    });
  });

  // 4. Form Submit Handler
  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleFormSubmission(container, form);
  });

  // 5. Clear Form Handler
  btnReset?.addEventListener('click', () => {
    formEl?.reset();
    fieldValues = {};
    container.querySelectorAll('.form-rating-widget').forEach(widget => {
      const fieldId = widget.dataset.fieldId;
      resetRatingWidget(widget);
      clearFieldError(fieldId);
    });
    form.fields.forEach(f => clearFieldError(f.id));
    showToast('Form Cleared', 'All entered values have been reset.', 'info');
  });
}

/**
 * Update rating value and visual star states.
 * @param {HTMLElement} container
 * @param {string} fieldId
 * @param {number} val
 */
function setRatingValue(container, fieldId, val) {
  fieldValues[fieldId] = val;
  const hiddenInput = container.querySelector(`#field_${fieldId}`);
  if (hiddenInput) hiddenInput.value = String(val);

  const textFeedback = container.querySelector(`#rating_text_${fieldId}`);
  if (textFeedback) textFeedback.textContent = `${val} star${val === 1 ? '' : 's'}`;

  const stars = container.querySelectorAll(`.rating-star-btn[data-field-id="${fieldId}"]`);
  stars.forEach(btn => {
    const starVal = parseInt(btn.dataset.value, 10);
    const isFilled = starVal <= val;
    btn.classList.toggle('active', isFilled);
    btn.setAttribute('aria-checked', starVal === val ? 'true' : 'false');
    const svg = btn.querySelector('svg');
    if (svg) {
      svg.setAttribute('fill', isFilled ? 'currentColor' : 'none');
    }
  });

  clearFieldError(fieldId);
}

/**
 * Reset a rating widget to empty.
 * @param {HTMLElement} widget
 */
function resetRatingWidget(widget) {
  const hiddenInput = widget.querySelector('.runner-input-hidden');
  if (hiddenInput) hiddenInput.value = '';
  const textFeedback = widget.querySelector('.rating-text-feedback');
  if (textFeedback) textFeedback.textContent = '';
  widget.querySelectorAll('.rating-star-btn').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-checked', 'false');
    const svg = btn.querySelector('svg');
    if (svg) svg.setAttribute('fill', 'none');
  });
}

/**
 * Clear validation error state for a field.
 * @param {string} fieldId
 */
function clearFieldError(fieldId) {
  const group = document.getElementById(`group_${fieldId}`);
  const errorEl = document.getElementById(`error_${fieldId}`);
  if (group) {
    group.classList.remove('has-error');
    const input = group.querySelector('.runner-input, .runner-input-radio, .form-select');
    input?.classList.remove('input-error');
  }
  if (errorEl) {
    errorEl.style.display = 'none';
  }
}

/**
 * Display inline validation error on a field.
 * @param {string} fieldId
 * @param {string} message
 */
function showFieldError(fieldId, message) {
  const group = document.getElementById(`group_${fieldId}`);
  const errorEl = document.getElementById(`error_${fieldId}`);
  if (group) {
    group.classList.add('has-error');
    const input = group.querySelector('.runner-input, .form-select');
    input?.classList.add('input-error');
  }
  if (errorEl) {
    const textSpan = errorEl.querySelector('.error-text');
    if (textSpan) textSpan.textContent = message;
    errorEl.style.display = 'flex';
  }
}

/* ==========================================================================
   FORM SUBMISSION WORKFLOW
   ========================================================================== */

/**
 * Handle form submission with full validation, record creation, and storage sync.
 * @param {HTMLElement} container
 * @param {Object} form
 */
export function handleFormSubmission(container, form) {
  if (isSubmitting) return;

  // 1. Gather all current form values
  const submissionData = {};
  for (const field of form.fields) {
    let val = fieldValues[field.id];
    if (val === undefined) {
      // Check DOM element
      if (field.type === FIELD_TYPES.RADIO) {
        const checked = container.querySelector(`input[name="${field.id}"]:checked`);
        val = checked ? checked.value : '';
      } else {
        const input = container.querySelector(`#field_${field.id}`);
        val = input ? input.value : '';
      }
    }
    submissionData[field.id] = val;
  }

  // 2. Validate using validation engine
  const validation = validateFormData(form, submissionData);

  if (!validation.isValid) {
    // Clear previous errors first
    form.fields.forEach(f => clearFieldError(f.id));

    // Display inline errors
    for (const [fieldId, errorMsg] of Object.entries(validation.errors)) {
      showFieldError(fieldId, errorMsg);
    }

    // Focus first invalid field
    if (validation.firstInvalidFieldId) {
      const firstEl = container.querySelector(`#field_${validation.firstInvalidFieldId}, input[name="${validation.firstInvalidFieldId}"]`);
      firstEl?.focus();
    }

    showToast('Validation Error', 'Please complete the required fields correctly.', 'warning');
    return;
  }

  // 3. Valid Submission: Prevent double-click
  isSubmitting = true;
  const submitBtn = container.querySelector('#runner-btn-submit');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Saving...</span>';
  }

  // 4. Construct Field Metadata Snapshot for long-term historical data integrity
  const fieldMetaSnapshot = {};
  for (const f of form.fields) {
    fieldMetaSnapshot[f.id] = {
      label: f.label,
      type: f.type,
      required: !!f.required
    };
  }

  // 5. Persist Record to localStorage
  const record = storage.addRecord(form.id, submissionData, fieldMetaSnapshot);

  if (record) {
    // 6. Refresh Application Reactive State & Metrics
    state.refreshData();

    // 7. Render Polished Success Completion Screen
    renderSuccessScreen(container, form);
    showToast('Response Submitted', 'Your response has been saved locally.', 'success');
  } else {
    showToast('Submission Failed', 'Failed to store response in local storage.', 'error');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>Submit Response</span>';
    }
  }

  isSubmitting = false;
}

/* ==========================================================================
   SUCCESS & EDGE CASE COMPLETION SCREENS
   ========================================================================== */

/**
 * Render polished success completion screen after response is saved.
 * @param {HTMLElement} container
 * @param {Object} form
 */
function renderSuccessScreen(container, form) {
  const safeName = escapeHtml(form.name);

  container.innerHTML = `
    <div class="runner-container">
      <div class="runner-card runner-success-card">
        <div class="runner-success-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <h2 class="runner-success-title">Response Submitted Successfully</h2>
        <p class="runner-success-desc">
          Your response for <strong>"${safeName}"</strong> has been recorded and safely stored in this browser's local storage.
        </p>

        <div class="runner-success-actions">
          <button type="button" class="btn btn-primary" id="btn-submit-another">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Submit Another Response</span>
          </button>
          
          <a href="#responses?id=${form.id}" class="btn btn-secondary">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
            <span>View Responses</span>
          </a>

          <a href="#forms" class="btn btn-ghost">
            <span>Return to My Forms</span>
          </a>
        </div>
      </div>
    </div>
  `;

  // Submit another response listener
  container.querySelector('#btn-submit-another')?.addEventListener('click', () => {
    loadFormRunner(form.id);
  });
}

/**
 * Render not found state when formId does not match any stored workspace.
 * @param {HTMLElement} container
 * @param {string} formId
 */
function renderNotFoundState(container, formId) {
  container.innerHTML = `
    <div class="runner-container">
      <div class="runner-card" style="text-align: center; padding: var(--space-12) var(--space-6);">
        <div class="runner-state-icon text-warning">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 style="font-size: var(--text-lg); font-weight: var(--font-bold); margin-bottom: var(--space-2);">Form Not Found</h2>
        <p style="font-size: var(--text-sm); color: var(--color-text-secondary); max-width: 400px; margin: 0 auto var(--space-6);">
          The form workspace <code>${escapeHtml(formId)}</code> could not be located in your browser's local storage. It may have been deleted or renamed.
        </p>
        <a href="#forms" class="btn btn-primary">Return to My Forms</a>
      </div>
    </div>
  `;
}

/**
 * Render empty form state when a form exists but has no fields configured.
 * @param {HTMLElement} container
 * @param {Object} form
 */
function renderEmptyFormState(container, form) {
  container.innerHTML = `
    <div class="runner-container">
      <div class="runner-card" style="text-align: center; padding: var(--space-12) var(--space-6);">
        <div class="runner-state-icon text-primary">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h2 style="font-size: var(--text-lg); font-weight: var(--font-bold); margin-bottom: var(--space-2);">No Fields Configured</h2>
        <p style="font-size: var(--text-sm); color: var(--color-text-secondary); max-width: 440px; margin: 0 auto var(--space-6);">
          <strong>"${escapeHtml(form.name)}"</strong> does not have any input fields yet. Open this form in the Form Builder to add and configure fields before collecting submissions.
        </p>
        <div style="display: flex; justify-content: center; gap: var(--space-3); flex-wrap: wrap;">
          <a href="#builder?id=${form.id}" class="btn btn-primary">Open in Form Builder</a>
          <a href="#forms" class="btn btn-secondary">Back to My Forms</a>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render no forms state when the entire system has 0 forms.
 * @param {HTMLElement} container
 */
function renderNoFormsState(container) {
  container.innerHTML = `
    <div class="runner-container">
      <div class="runner-card" style="text-align: center; padding: var(--space-12) var(--space-6);">
        <div class="runner-state-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h2 style="font-size: var(--text-lg); font-weight: var(--font-bold); margin-bottom: var(--space-2);">No Forms Created Yet</h2>
        <p style="font-size: var(--text-sm); color: var(--color-text-secondary); max-width: 400px; margin: 0 auto var(--space-6);">
          You haven't created any forms yet. Create a new form or use a template to start collecting responses.
        </p>
        <button type="button" class="btn btn-primary" data-action="create-form">Create New Form</button>
      </div>
    </div>
  `;
}

/* ==========================================================================
   MODULE INITIALIZATION
   ========================================================================== */

export function initFormRunner() {
  // Global hooks if any (e.g., keyboard shortcuts)
}

