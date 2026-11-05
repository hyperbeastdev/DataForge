/**
 * DataForge Dynamic Form Builder & Schema Editor Module
 * 
 * Responsibilities:
 * - Three-panel layout orchestration (Library, Live Canvas, Field Inspector)
 * - Schema-driven working memory state management & dirty tracking
 * - Field operations: Add, Select, Reorder (accessible Up/Down), Duplicate, Delete
 * - Contextual properties inspector for all 8 supported field types
 * - Live preview modal with client-side form validation
 * - Unsaved changes guard (dialog & beforeunload warning)
 * - Data integrity protection for existing form records
 */

import * as storage from './storage.js';
import * as state from './state.js';
import {
  FIELD_TYPES,
  SUPPORTED_FIELD_TYPES,
  createDefaultField,
  duplicateField,
  validateSchema
} from './schema.js';
import { validateFormData } from './validation.js';
import { escapeHtml } from './dashboard.js';
import { showToast, showConfirmDialog, navigateTo } from './app.js';

// Internal Builder State
let workingForm = null;
let savedSnapshot = '';
let selectedFieldId = null;
let isDirty = false;

/* ==========================================================================
   DOM ELEMENT SELECTORS
   ========================================================================== */

function getBuilderElements() {
  if (typeof document === 'undefined') return {};
  return {
    // Toolbar
    btnBack: document.getElementById('builder-btn-back'),
    titleInput: document.getElementById('builder-form-title'),
    descInput: document.getElementById('builder-form-desc'),
    unsavedBadge: document.getElementById('builder-unsaved-badge'),
    formIdBadge: document.getElementById('builder-form-id-badge'),
    btnPreview: document.getElementById('builder-btn-preview'),
    btnSave: document.getElementById('builder-btn-save'),
    
    // Layout & Panels
    layout: document.getElementById('builder-layout'),
    mobileTabs: document.getElementById('builder-mobile-tabs'),
    mobileFieldsCount: document.getElementById('mobile-fields-count'),
    canvasCountBadge: document.getElementById('canvas-field-count-badge'),
    canvasContainer: document.getElementById('canvas-fields-container'),
    
    // Inspector
    inspectorEmptyState: document.getElementById('inspector-empty-state'),
    inspectorForm: document.getElementById('inspector-form'),
    inspectorTypePill: document.getElementById('inspector-type-pill'),
    inspectorLabel: document.getElementById('inspector-label'),
    inspectorPlaceholderGroup: document.getElementById('inspector-placeholder-group'),
    inspectorPlaceholder: document.getElementById('inspector-placeholder'),
    inspectorRequired: document.getElementById('inspector-required'),
    inspectorNumberGroup: document.getElementById('inspector-number-group'),
    inspectorMin: document.getElementById('inspector-min'),
    inspectorMax: document.getElementById('inspector-max'),
    inspectorStep: document.getElementById('inspector-step'),
    inspectorOptionsGroup: document.getElementById('inspector-options-group'),
    inspectorOptionsList: document.getElementById('inspector-options-list'),
    inspectorOptionsCount: document.getElementById('inspector-options-count'),
    btnAddOption: document.getElementById('inspector-btn-add-option'),
    inspectorRatingGroup: document.getElementById('inspector-rating-group'),
    inspectorRatingMax: document.getElementById('inspector-rating-max'),
    inspectorTextareaGroup: document.getElementById('inspector-textarea-group'),
    inspectorTextareaRows: document.getElementById('inspector-textarea-rows'),
    inspectorFieldId: document.getElementById('inspector-field-id'),
    
    // Preview Modal
    previewModal: document.getElementById('builder-preview-modal'),
    previewTitle: document.getElementById('builder-preview-title'),
    previewContent: document.getElementById('builder-preview-content'),
    previewBtnClose: document.getElementById('builder-preview-btn-close'),
    previewBtnDismiss: document.getElementById('builder-preview-btn-dismiss')
  };
}

/* ==========================================================================
   DIRTY STATE & SYNC TRACKING
   ========================================================================== */

/**
 * Check if the in-memory form schema differs from the last saved snapshot.
 */
function evaluateDirtyState() {
  if (!workingForm) {
    isDirty = false;
    return;
  }
  const currentSnapshot = JSON.stringify(workingForm);
  isDirty = currentSnapshot !== savedSnapshot;

  const { unsavedBadge, mobileFieldsCount, canvasCountBadge } = getBuilderElements();
  if (unsavedBadge) {
    unsavedBadge.style.display = isDirty ? 'inline-flex' : 'none';
  }

  const fieldCount = Array.isArray(workingForm.fields) ? workingForm.fields.length : 0;
  if (mobileFieldsCount) mobileFieldsCount.textContent = String(fieldCount);
  if (canvasCountBadge) canvasCountBadge.textContent = `${fieldCount} ${fieldCount === 1 ? 'field' : 'fields'}`;
}

export function hasUnsavedChanges() {
  return isDirty;
}

/* ==========================================================================
   FORM LOADER & INITIALIZATION
   ========================================================================== */

/**
 * Load a form schema into the Form Builder by formId.
 * @param {string|null} formId
 */
export function loadFormIntoBuilder(formId) {
  let form = formId ? storage.getFormById(formId) : null;

  // Fallback 1: Take most recently updated form if id not found
  if (!form) {
    const allForms = storage.getForms();
    if (allForms.length > 0) {
      form = allForms[0];
      state.setState({ selectedFormId: form.id }, 'RESOLVE_DEFAULT_BUILDER_FORM');
      if (typeof window !== 'undefined' && window.location.hash !== `#builder?id=${form.id}`) {
        window.location.hash = `#builder?id=${form.id}`;
      }
    } else {
      // Fallback 2: If no forms exist in storage, create a default Untitled Form
      const newForm = {
        id: 'form_' + Date.now().toString(36),
        name: 'Untitled Form',
        description: 'Collect custom responses and insights.',
        fields: [
          createDefaultField(FIELD_TYPES.TEXT),
          createDefaultField(FIELD_TYPES.SELECT)
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      storage.saveForm(newForm);
      state.refreshData();
      form = newForm;
      state.setState({ selectedFormId: form.id }, 'CREATED_INITIAL_BUILDER_FORM');
      if (typeof window !== 'undefined') {
        window.location.hash = `#builder?id=${form.id}`;
      }
    }
  }

  // Deep clone to isolate in-memory builder modifications
  workingForm = JSON.parse(JSON.stringify(form));
  savedSnapshot = JSON.stringify(workingForm);
  isDirty = false;

  // Select first field if available
  selectedFieldId = Array.isArray(workingForm.fields) && workingForm.fields.length > 0
    ? workingForm.fields[0].id
    : null;

  // Update Toolbar
  const { titleInput, descInput, formIdBadge, unsavedBadge } = getBuilderElements();
  if (titleInput) titleInput.value = workingForm.name || '';
  if (descInput) descInput.value = workingForm.description || '';
  if (formIdBadge) formIdBadge.textContent = `ID: ${workingForm.id}`;
  if (unsavedBadge) unsavedBadge.style.display = 'none';

  // Render Canvas and Inspector
  renderCanvas();
  renderInspector();
}

/* ==========================================================================
   CANVAS RENDERING & FIELD PREVIEWS
   ========================================================================== */

/**
 * Render the live form canvas panel with all configured fields.
 */
export function renderCanvas() {
  const { canvasContainer } = getBuilderElements();
  if (!canvasContainer || !workingForm) return;

  const fields = workingForm.fields || [];

  if (fields.length === 0) {
    canvasContainer.innerHTML = `
      <div class="canvas-empty-state">
        <div class="canvas-empty-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h3 style="font-size: var(--text-sm); font-weight: var(--font-semibold); margin-bottom: 4px; color: var(--color-text);">Canvas is Empty</h3>
        <p style="font-size: var(--text-xs); color: var(--color-text-secondary); max-width: 260px; margin: 0 auto; line-height: var(--leading-normal);">
          Click any field type from the library on the left to start building your form schema.
        </p>
      </div>
    `;
    return;
  }

  let html = '';
  fields.forEach((field, index) => {
    const isSelected = field.id === selectedFieldId;
    const isFirst = index === 0;
    const isLast = index === fields.length - 1;
    const safeLabel = escapeHtml(field.label || 'Untitled Field');
    const typeLabel = (field.type || 'text').toUpperCase();
    const reqMark = field.required ? '<span class="required-mark" title="Required field">*</span>' : '';

    html += `
      <div class="canvas-field-card ${isSelected ? 'selected' : ''}" data-field-id="${field.id}" role="listitem" tabindex="0" aria-label="Field ${index + 1}: ${safeLabel}">
        <div class="canvas-field-header">
          <div class="canvas-field-title-wrap">
            <svg class="text-tertiary" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
            <span class="canvas-field-label">${safeLabel} ${reqMark}</span>
            <span class="badge badge-neutral" style="font-size: 10px; padding: 1px 6px;">${typeLabel}</span>
          </div>

          <div class="canvas-field-actions" onclick="event.stopPropagation();">
            <button type="button" class="btn-field-action btn-field-up" data-field-id="${field.id}" title="Move Up" ${isFirst ? 'disabled' : ''} aria-label="Move ${safeLabel} up">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
            <button type="button" class="btn-field-action btn-field-down" data-field-id="${field.id}" title="Move Down" ${isLast ? 'disabled' : ''} aria-label="Move ${safeLabel} down">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <button type="button" class="btn-field-action btn-field-dup" data-field-id="${field.id}" title="Duplicate Field" aria-label="Duplicate ${safeLabel}">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
            <button type="button" class="btn-field-action text-danger btn-field-del" data-field-id="${field.id}" title="Delete Field" aria-label="Delete ${safeLabel}">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>

        <!-- Realistic Live Preview -->
        <div class="canvas-field-preview" aria-hidden="true">
          ${renderFieldPreviewHtml(field)}
        </div>
      </div>
    `;
  });

  canvasContainer.innerHTML = html;
  evaluateDirtyState();
}

/**
 * Generate preview HTML for a field on the canvas.
 * @param {Object} field
 * @returns {string}
 */
function renderFieldPreviewHtml(field) {
  const placeholder = escapeHtml(field.placeholder || '');

  switch (field.type) {
    case FIELD_TYPES.TEXT:
    case FIELD_TYPES.EMAIL:
      return `<input type="text" class="form-input" placeholder="${placeholder || 'Text input...'}" readonly tabindex="-1">`;

    case FIELD_TYPES.NUMBER:
      return `<input type="number" class="form-input" placeholder="${placeholder || '0'}" readonly tabindex="-1">`;

    case FIELD_TYPES.DATE:
      return `<input type="date" class="form-input" readonly tabindex="-1">`;

    case FIELD_TYPES.SELECT: {
      const opts = Array.isArray(field.options) && field.options.length > 0 ? field.options : ['Select an option'];
      return `
        <select class="form-select" disabled tabindex="-1">
          ${opts.map(opt => `<option>${escapeHtml(opt)}</option>`).join('')}
        </select>
      `;
    }

    case FIELD_TYPES.RADIO: {
      const opts = Array.isArray(field.options) && field.options.length > 0 ? field.options : ['Option 1', 'Option 2'];
      return `
        <div class="canvas-radio-group">
          ${opts.map((opt, i) => `
            <label class="canvas-radio-item">
              <input type="radio" name="preview_${field.id}" disabled ${i === 0 ? 'checked' : ''} tabindex="-1">
              <span>${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
      `;
    }

    case FIELD_TYPES.RATING: {
      const max = field.max || 5;
      let stars = '';
      for (let s = 1; s <= max; s++) {
        stars += `
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="${s <= 3 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        `;
      }
      return `<div class="canvas-rating-stars">${stars} <span style="font-size: 11px; color: var(--color-text-secondary); margin-left: 4px;">(${max} stars)</span></div>`;
    }

    case FIELD_TYPES.TEXTAREA:
      return `<textarea class="form-textarea" rows="${field.rows || 2}" placeholder="${placeholder || 'Multi-line notes...'}" readonly tabindex="-1"></textarea>`;

    default:
      return `<input type="text" class="form-input" placeholder="Field input..." readonly tabindex="-1">`;
  }
}

/* ==========================================================================
   INSPECTOR RENDERING & PROPERTIES BINDING
   ========================================================================== */

/**
 * Render the inspector panel for the currently selected field.
 */
export function renderInspector() {
  const els = getBuilderElements();
  if (!els.inspectorForm || !workingForm) return;

  const activeField = workingForm.fields.find(f => f.id === selectedFieldId);

  // If no field is selected or field was deleted
  if (!activeField) {
    els.inspectorEmptyState.style.display = 'block';
    els.inspectorForm.style.display = 'none';
    if (els.inspectorTypePill) els.inspectorTypePill.textContent = 'None';
    return;
  }

  // Show Inspector Form
  els.inspectorEmptyState.style.display = 'none';
  els.inspectorForm.style.display = 'flex';
  if (els.inspectorTypePill) els.inspectorTypePill.textContent = activeField.type.toUpperCase();

  // Common Properties
  if (els.inspectorLabel) els.inspectorLabel.value = activeField.label || '';
  if (els.inspectorRequired) els.inspectorRequired.checked = !!activeField.required;
  if (els.inspectorFieldId) els.inspectorFieldId.textContent = activeField.id;

  // Placeholder (relevant for text, number, email, textarea)
  const hasPlaceholder = [FIELD_TYPES.TEXT, FIELD_TYPES.NUMBER, FIELD_TYPES.EMAIL, FIELD_TYPES.TEXTAREA].includes(activeField.type);
  if (els.inspectorPlaceholderGroup) {
    els.inspectorPlaceholderGroup.style.display = hasPlaceholder ? 'flex' : 'none';
    if (hasPlaceholder && els.inspectorPlaceholder) {
      els.inspectorPlaceholder.value = activeField.placeholder || '';
    }
  }

  // Number Specific Constraints
  if (els.inspectorNumberGroup) {
    const isNumber = activeField.type === FIELD_TYPES.NUMBER;
    els.inspectorNumberGroup.style.display = isNumber ? 'flex' : 'none';
    if (isNumber) {
      if (els.inspectorMin) els.inspectorMin.value = activeField.min !== null && activeField.min !== undefined ? activeField.min : '';
      if (els.inspectorMax) els.inspectorMax.value = activeField.max !== null && activeField.max !== undefined ? activeField.max : '';
      if (els.inspectorStep) els.inspectorStep.value = activeField.step || 1;
    }
  }

  // Dropdown / Radio Options
  if (els.inspectorOptionsGroup) {
    const hasOptions = [FIELD_TYPES.SELECT, FIELD_TYPES.RADIO].includes(activeField.type);
    els.inspectorOptionsGroup.style.display = hasOptions ? 'flex' : 'none';
    if (hasOptions) {
      renderOptionsEditor(activeField);
    }
  }

  // Rating Scale
  if (els.inspectorRatingGroup) {
    const isRating = activeField.type === FIELD_TYPES.RATING;
    els.inspectorRatingGroup.style.display = isRating ? 'flex' : 'none';
    if (isRating && els.inspectorRatingMax) {
      els.inspectorRatingMax.value = String(activeField.max || 5);
    }
  }

  // Textarea Rows
  if (els.inspectorTextareaGroup) {
    const isTextarea = activeField.type === FIELD_TYPES.TEXTAREA;
    els.inspectorTextareaGroup.style.display = isTextarea ? 'flex' : 'none';
    if (isTextarea && els.inspectorTextareaRows) {
      els.inspectorTextareaRows.value = String(activeField.rows || 3);
    }
  }
}

/**
 * Render the options editor list inside the inspector.
 * @param {Object} field
 */
function renderOptionsEditor(field) {
  const { inspectorOptionsList, inspectorOptionsCount } = getBuilderElements();
  if (!inspectorOptionsList) return;

  const options = Array.isArray(field.options) ? field.options : [];
  if (inspectorOptionsCount) inspectorOptionsCount.textContent = String(options.length);

  let html = '';
  options.forEach((opt, idx) => {
    html += `
      <div class="option-row" data-option-index="${idx}">
        <input type="text" class="form-input option-input" value="${escapeHtml(opt)}" data-option-index="${idx}" placeholder="Option ${idx + 1}" maxlength="60" required>
        <button type="button" class="btn-field-action text-danger btn-remove-option" data-option-index="${idx}" title="Remove option" ${options.length <= 1 ? 'disabled' : ''} aria-label="Remove option ${idx + 1}">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `;
  });

  inspectorOptionsList.innerHTML = html;
}

/* ==========================================================================
   FIELD OPERATIONS (ADD, SELECT, REORDER, DUPLICATE, DELETE)
   ========================================================================== */

/**
 * Add a new field of the specified type.
 * @param {string} type
 */
export function addField(type) {
  if (!workingForm) return;

  if (!SUPPORTED_FIELD_TYPES.includes(type)) {
    showToast('Error', `Field type "${type}" is not supported.`, 'error');
    return;
  }

  const newField = createDefaultField(type);
  workingForm.fields.push(newField);
  selectedFieldId = newField.id;

  renderCanvas();
  renderInspector();

  // Scroll new field into view on canvas
  const newEl = document.querySelector(`.canvas-field-card[data-field-id="${newField.id}"]`);
  newEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Switch to canvas tab on mobile / tablet
  const { layout } = getBuilderElements();
  if (window.innerWidth <= 1024 && layout) {
    switchMobileTab('canvas');
  }

  showToast('Field Added', `Added ${newField.label} (${type.toUpperCase()}).`, 'info', 2000);
}

/**
 * Select a field by ID for inspection.
 * @param {string} fieldId
 */
export function selectField(fieldId) {
  if (selectedFieldId === fieldId) return;
  selectedFieldId = fieldId;
  renderCanvas();
  renderInspector();
}

/**
 * Reorder field up or down accessible via buttons or keyboard.
 * @param {string} fieldId
 * @param {'up'|'down'} direction
 */
export function reorderField(fieldId, direction) {
  if (!workingForm || !Array.isArray(workingForm.fields)) return;

  const idx = workingForm.fields.findIndex(f => f.id === fieldId);
  if (idx === -1) return;

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= workingForm.fields.length) return;

  // Swap
  const temp = workingForm.fields[idx];
  workingForm.fields[idx] = workingForm.fields[targetIdx];
  workingForm.fields[targetIdx] = temp;

  renderCanvas();

  // Maintain focus on the moved button for accessibility
  const selector = direction === 'up'
    ? `.canvas-field-card[data-field-id="${fieldId}"] .btn-field-up`
    : `.canvas-field-card[data-field-id="${fieldId}"] .btn-field-down`;
  document.querySelector(selector)?.focus();
}

/**
 * Duplicate a field with a brand new stable ID.
 * @param {string} fieldId
 */
export function duplicateFieldAction(fieldId) {
  if (!workingForm || !Array.isArray(workingForm.fields)) return;

  const idx = workingForm.fields.findIndex(f => f.id === fieldId);
  if (idx === -1) return;

  const original = workingForm.fields[idx];
  const cloned = duplicateField(original);
  if (!cloned) return;

  // Insert immediately after original
  workingForm.fields.splice(idx + 1, 0, cloned);
  selectedFieldId = cloned.id;

  renderCanvas();
  renderInspector();

  showToast('Field Duplicated', `Created "${cloned.label}".`, 'info');
}

/**
 * Delete a field with data integrity check for existing response records.
 * @param {string} fieldId
 */
export async function deleteFieldAction(fieldId) {
  if (!workingForm || !Array.isArray(workingForm.fields)) return;

  const idx = workingForm.fields.findIndex(f => f.id === fieldId);
  if (idx === -1) return;

  const field = workingForm.fields[idx];

  // Data Integrity: Check if any collected records in storage reference this field
  const records = storage.getRecords(workingForm.id);
  const recordsWithData = records.filter(r => {
    const val = r.data ? r.data[fieldId] : r[fieldId];
    return val !== undefined && val !== null && val !== '';
  });

  if (recordsWithData.length > 0) {
    const confirmed = await showConfirmDialog({
      title: `Delete Field "${field.label}"?`,
      message: `Warning: This form already has ${recordsWithData.length} recorded response(s) containing data for "${field.label}". Deleting this field will permanently remove it from the form structure and future submissions. Are you sure you want to proceed?`,
      confirmText: 'Delete Field',
      isDanger: true
    });

    if (!confirmed) return;
  }

  // Remove field
  workingForm.fields.splice(idx, 1);

  // If deleted field was selected, select adjacent or none
  if (selectedFieldId === fieldId) {
    selectedFieldId = workingForm.fields.length > 0
      ? (workingForm.fields[idx]?.id || workingForm.fields[idx - 1]?.id || workingForm.fields[0].id)
      : null;
  }

  renderCanvas();
  renderInspector();

  showToast('Field Removed', `"${field.label}" was deleted.`, 'warning');
}

/* ==========================================================================
   SAVE FORM & PERSISTENCE
   ========================================================================== */

/**
 * Save current working schema into localStorage.
 */
export function saveCurrentForm() {
  if (!workingForm) return false;

  const validation = validateSchema(workingForm);
  if (!validation.valid) {
    showToast('Cannot Save Form', validation.errors[0], 'error');
    return false;
  }

  // Update timestamps, preserve original ID & creation date
  workingForm.updatedAt = new Date().toISOString();

  const success = storage.saveForm(workingForm);
  if (success) {
    savedSnapshot = JSON.stringify(workingForm);
    isDirty = false;
    evaluateDirtyState();
    state.refreshData();
    showToast('Form Saved', `"${workingForm.name}" was saved successfully.`, 'success');
    return true;
  } else {
    showToast('Save Error', 'Failed to save form to localStorage.', 'error');
    return false;
  }
}

/* ==========================================================================
   PREVIEW MODAL
   ========================================================================== */

/**
 * Open interactive client-side form preview modal.
 */
export function openPreviewModal() {
  if (!workingForm) return;

  const { previewModal, previewTitle, previewContent } = getBuilderElements();
  if (!previewModal || !previewContent) return;

  if (previewTitle) {
    previewTitle.textContent = workingForm.name || 'Form Preview';
  }

  const fields = workingForm.fields || [];

  let html = `
    <div style="margin-bottom: var(--space-4); padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-border);">
      <h2 style="font-size: var(--text-lg); font-weight: var(--font-bold); margin-bottom: 4px;">${escapeHtml(workingForm.name || 'Untitled Form')}</h2>
      <p style="font-size: var(--text-xs); color: var(--color-text-secondary);">${escapeHtml(workingForm.description || 'Fill out the form below.')}</p>
    </div>
    <form id="preview-test-form" novalidate>
  `;

  if (fields.length === 0) {
    html += `
      <div style="text-align: center; padding: var(--space-8) 0; color: var(--color-text-tertiary); font-size: var(--text-sm);">
        No fields have been added to this form yet.
      </div>
    `;
  } else {
    fields.forEach((field, idx) => {
      const safeLabel = escapeHtml(field.label);
      const req = field.required ? 'required' : '';
      const reqMark = field.required ? '<span class="required-mark">*</span>' : '';
      const placeholder = escapeHtml(field.placeholder || '');

      html += `<div class="form-group" style="margin-bottom: var(--space-4);">`;
      html += `<label class="form-label" for="preview_field_${field.id}">${safeLabel} ${reqMark}</label>`;

      switch (field.type) {
        case FIELD_TYPES.TEXT:
          html += `<input type="text" id="preview_field_${field.id}" name="${field.id}" class="form-input" placeholder="${placeholder}" ${req}>`;
          break;
        case FIELD_TYPES.NUMBER: {
          const min = field.min !== null && field.min !== undefined && field.min !== '' ? `min="${field.min}"` : '';
          const max = field.max !== null && field.max !== undefined && field.max !== '' ? `max="${field.max}"` : '';
          const step = field.step ? `step="${field.step}"` : 'step="any"';
          html += `<input type="number" id="preview_field_${field.id}" name="${field.id}" class="form-input" placeholder="${placeholder || '0'}" ${min} ${max} ${step} ${req}>`;
          break;
        }
        case FIELD_TYPES.EMAIL:
          html += `<input type="email" id="preview_field_${field.id}" name="${field.id}" class="form-input" placeholder="${placeholder || 'name@example.com'}" ${req}>`;
          break;
        case FIELD_TYPES.DATE:
          html += `<input type="date" id="preview_field_${field.id}" name="${field.id}" class="form-input" ${req}>`;
          break;
        case FIELD_TYPES.SELECT: {
          const opts = Array.isArray(field.options) ? field.options : [];
          html += `
            <select id="preview_field_${field.id}" name="${field.id}" class="form-select" ${req}>
              <option value="">-- Choose an option --</option>
              ${opts.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
            </select>
          `;
          break;
        }
        case FIELD_TYPES.RADIO: {
          const opts = Array.isArray(field.options) ? field.options : [];
          html += `<div style="display: flex; flex-direction: column; gap: 8px; margin-top: 4px;">`;
          opts.forEach((opt, oIdx) => {
            html += `
              <label style="display: flex; align-items: center; gap: 8px; font-size: var(--text-xs); cursor: pointer;">
                <input type="radio" name="${field.id}" value="${escapeHtml(opt)}" ${oIdx === 0 && field.required ? 'required' : ''}>
                <span>${escapeHtml(opt)}</span>
              </label>
            `;
          });
          html += `</div>`;
          break;
        }
        case FIELD_TYPES.RATING: {
          const max = field.max || 5;
          html += `<div style="display: flex; gap: 6px; margin-top: 4px;" id="rating_container_${field.id}">`;
          for (let s = 1; s <= max; s++) {
            html += `
              <label style="cursor: pointer;" title="${s} of ${max} stars">
                <input type="radio" name="${field.id}" value="${s}" style="display: none;" ${field.required ? 'required' : ''}>
                <svg class="preview-star" data-val="${s}" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </label>
            `;
          }
          html += `</div>`;
          break;
        }
        case FIELD_TYPES.TEXTAREA:
          html += `<textarea id="preview_field_${field.id}" name="${field.id}" class="form-textarea" rows="${field.rows || 3}" placeholder="${placeholder}" ${req}></textarea>`;
          break;
      }

      html += `</div>`;
    });

    html += `
      <div style="margin-top: var(--space-6); padding-top: var(--space-4); border-top: 1px solid var(--color-border); display: flex; justify-content: space-between; align-items: center;">
        <span class="text-tertiary" style="font-size: 11px;">Test validation without saving records</span>
        <button type="submit" class="btn btn-primary btn-sm">
          <span>Validate Form</span>
        </button>
      </div>
    `;
  }

  html += `</form>`;
  previewContent.innerHTML = html;

  // Star rating interactive highlight in preview
  previewContent.querySelectorAll('.preview-star').forEach(star => {
    star.parentElement.addEventListener('click', () => {
      const parent = star.closest('div');
      const val = parseInt(star.dataset.val, 10);
      parent.querySelectorAll('.preview-star').forEach(s => {
        const sVal = parseInt(s.dataset.val, 10);
        if (sVal <= val) {
          s.setAttribute('fill', '#fbbf24');
          s.setAttribute('stroke', '#fbbf24');
        } else {
          s.setAttribute('fill', 'none');
          s.setAttribute('stroke', '#d1d5db');
        }
      });
    });
  });

  // Test form submit validation via validation.js engine
  const testForm = document.getElementById('preview-test-form');
  testForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = {};
    workingForm.fields.forEach(field => {
      if (field.type === FIELD_TYPES.RADIO || field.type === FIELD_TYPES.RATING) {
        const checked = testForm.querySelector(`input[name="${field.id}"]:checked`);
        formData[field.id] = checked ? checked.value : '';
      } else {
        const input = testForm.querySelector(`[name="${field.id}"]`);
        formData[field.id] = input ? input.value : '';
      }
    });

    const validation = validateFormData(workingForm, formData);
    if (validation.isValid) {
      showToast('Validation Passed', 'All required fields and constraints are satisfied (Preview Mode — no records saved).', 'success');
    } else {
      const firstError = Object.values(validation.errors)[0];
      showToast('Validation Incomplete', firstError || 'Please fill all required fields correctly.', 'warning');
    }
  });

  previewModal.classList.add('open');
  previewModal.setAttribute('aria-hidden', 'false');
}

export function closePreviewModal() {
  const { previewModal } = getBuilderElements();
  if (!previewModal) return;
  previewModal.classList.remove('open');
  previewModal.setAttribute('aria-hidden', 'true');
}

/* ==========================================================================
   MOBILE TAB SWITCHER
   ========================================================================== */

function switchMobileTab(tab) {
  const { layout, mobileTabs } = getBuilderElements();
  if (layout) layout.dataset.tab = tab;

  if (mobileTabs) {
    mobileTabs.querySelectorAll('.builder-tab-btn').forEach(btn => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }
}

/* ==========================================================================
   INITIALIZATION & EVENT BINDINGS
   ========================================================================== */

export function initBuilder() {
  const els = getBuilderElements();

  // 1. Back button with unsaved check
  els.btnBack?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (isDirty) {
      const discard = await showConfirmDialog({
        title: 'Discard Unsaved Changes?',
        message: 'You have modified this form. If you leave now, your changes will be discarded. Do you wish to leave?',
        confirmText: 'Discard Changes',
        isDanger: true
      });
      if (discard) {
        isDirty = false;
        navigateTo('forms');
      }
    } else {
      navigateTo('forms');
    }
  });

  // 2. Title & Description live binding
  els.titleInput?.addEventListener('input', (e) => {
    if (!workingForm) return;
    workingForm.name = e.target.value.trim();
    evaluateDirtyState();
  });

  els.descInput?.addEventListener('input', (e) => {
    if (!workingForm) return;
    workingForm.description = e.target.value;
    evaluateDirtyState();
  });

  // 3. Save & Preview Buttons
  els.btnSave?.addEventListener('click', () => {
    saveCurrentForm();
  });

  els.btnPreview?.addEventListener('click', () => {
    openPreviewModal();
  });

  els.previewBtnClose?.addEventListener('click', closePreviewModal);
  els.previewBtnDismiss?.addEventListener('click', closePreviewModal);

  // 4. Field Library Button clicks
  document.querySelectorAll('.field-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.fieldType;
      if (type) addField(type);
    });
  });

  // 5. Canvas Event Delegation (Card selection, Up, Down, Dup, Del)
  els.canvasContainer?.addEventListener('click', (e) => {
    // Up action
    const upBtn = e.target.closest('.btn-field-up');
    if (upBtn) {
      e.stopPropagation();
      reorderField(upBtn.dataset.fieldId, 'up');
      return;
    }

    // Down action
    const downBtn = e.target.closest('.btn-field-down');
    if (downBtn) {
      e.stopPropagation();
      reorderField(downBtn.dataset.fieldId, 'down');
      return;
    }

    // Duplicate action
    const dupBtn = e.target.closest('.btn-field-dup');
    if (dupBtn) {
      e.stopPropagation();
      duplicateFieldAction(dupBtn.dataset.fieldId);
      return;
    }

    // Delete action
    const delBtn = e.target.closest('.btn-field-del');
    if (delBtn) {
      e.stopPropagation();
      deleteFieldAction(delBtn.dataset.fieldId);
      return;
    }

    // Select Field Card
    const card = e.target.closest('.canvas-field-card');
    if (card && card.dataset.fieldId) {
      selectField(card.dataset.fieldId);
      if (window.innerWidth <= 1024) {
        switchMobileTab('inspector');
      }
    }
  });

  // Canvas Keyboard selection & reorder
  els.canvasContainer?.addEventListener('keydown', (e) => {
    const card = e.target.closest('.canvas-field-card');
    if (!card) return;
    const fieldId = card.dataset.fieldId;

    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target === card) {
        e.preventDefault();
        selectField(fieldId);
      }
    } else if (e.key === 'ArrowUp' && (e.altKey || e.metaKey)) {
      e.preventDefault();
      reorderField(fieldId, 'up');
    } else if (e.key === 'ArrowDown' && (e.altKey || e.metaKey)) {
      e.preventDefault();
      reorderField(fieldId, 'down');
    }
  });

  // 6. Inspector Controls Live Binding
  els.inspectorLabel?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.label = e.target.value;
      renderCanvas();
    }
  });

  els.inspectorPlaceholder?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.placeholder = e.target.value;
      renderCanvas();
    }
  });

  els.inspectorRequired?.addEventListener('change', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.required = e.target.checked;
      renderCanvas();
    }
  });

  // Number limits
  els.inspectorMin?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.min = e.target.value !== '' ? parseFloat(e.target.value) : null;
      evaluateDirtyState();
    }
  });

  els.inspectorMax?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.max = e.target.value !== '' ? parseFloat(e.target.value) : null;
      evaluateDirtyState();
    }
  });

  els.inspectorStep?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.step = e.target.value !== '' ? parseFloat(e.target.value) : 1;
      evaluateDirtyState();
    }
  });

  // Rating Max Stars
  els.inspectorRatingMax?.addEventListener('change', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.max = parseInt(e.target.value, 10) || 5;
      renderCanvas();
    }
  });

  // Textarea Rows
  els.inspectorTextareaRows?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (field) {
      field.rows = parseInt(e.target.value, 10) || 3;
      renderCanvas();
    }
  });

  // Options Editor Delegation (input changes, delete option)
  els.inspectorOptionsList?.addEventListener('input', (e) => {
    if (!workingForm) return;
    const optInput = e.target.closest('.option-input');
    if (!optInput) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (!field || !Array.isArray(field.options)) return;
    const idx = parseInt(optInput.dataset.optionIndex, 10);
    field.options[idx] = optInput.value;
    renderCanvas();
  });

  els.inspectorOptionsList?.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.btn-remove-option');
    if (!removeBtn) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (!field || !Array.isArray(field.options) || field.options.length <= 1) return;
    const idx = parseInt(removeBtn.dataset.optionIndex, 10);
    field.options.splice(idx, 1);
    renderOptionsEditor(field);
    renderCanvas();
  });

  // Add Option button
  els.btnAddOption?.addEventListener('click', () => {
    if (!workingForm) return;
    const field = workingForm.fields.find(f => f.id === selectedFieldId);
    if (!field) return;
    if (!Array.isArray(field.options)) field.options = [];
    field.options.push(`Option ${field.options.length + 1}`);
    renderOptionsEditor(field);
    renderCanvas();

    // Focus newly added option input
    const inputs = els.inspectorOptionsList?.querySelectorAll('.option-input');
    if (inputs && inputs.length > 0) {
      inputs[inputs.length - 1].focus();
    }
  });

  // 7. Mobile Tabs Click Listener
  els.mobileTabs?.querySelectorAll('.builder-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (tab) switchMobileTab(tab);
    });
  });

  // Mobile back to canvas button from inspector
  document.getElementById('btn-inspector-back')?.addEventListener('click', () => {
    switchMobileTab('canvas');
  });

  // 8. Native beforeunload prompt if unsaved
  window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}
