/**
 * DataForge My Forms & Workspace Management Module
 * 
 * Responsibilities:
 * - Pure filtering and sorting of workspace forms (search, sort, activity filter)
 * - Rendering responsive workspace card grid
 * - Managing workspace lifecycle: Open, Fill, Edit Structure, Rename, Duplicate, Delete
 * - Contextual action dropdowns with accessible focus management
 * - Synchronization with storage layer, reactive state, and dashboard metrics
 */

import * as storage from './storage.js';
import * as state from './state.js';
import { duplicateSchema } from './schema.js';
import { formatRelativeDate, escapeHtml } from './dashboard.js';
import { showToast, showConfirmDialog, navigateTo } from './app.js';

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

/* ==========================================================================
   DOM RENDERING FUNCTIONS
   ========================================================================== */

/**
 * Render the complete My Forms workspace view.
 */
export function refreshFormsList() {
  const container = document.getElementById('forms-grid-container');
  const countBadge = document.getElementById('forms-total-count');
  const resetBtn = document.getElementById('forms-reset-filters');

  if (!container) return;

  const currentState = state.getState();
  const allForms = currentState.forms || [];
  const recordsMap = storage.getAllRecordsMap();

  // Read toolbar inputs
  const searchInput = document.getElementById('forms-search-input');
  const sortSelect = document.getElementById('forms-sort-select');
  const filterSelect = document.getElementById('forms-filter-select');

  if (searchInput) currentFilters.query = searchInput.value;
  if (sortSelect) currentFilters.sort = sortSelect.value;
  if (filterSelect) currentFilters.filter = filterSelect.value;

  // Toggle Reset button
  const hasActiveFilters = currentFilters.query.trim() !== '' ||
                           currentFilters.sort !== 'updated_desc' ||
                           currentFilters.filter !== 'all';
  if (resetBtn) {
    resetBtn.style.display = hasActiveFilters ? 'inline-flex' : 'none';
  }

  // Apply filtering and sorting
  const filteredForms = filterAndSortForms(allForms, recordsMap, currentFilters);

  if (countBadge) {
    countBadge.textContent = `${allForms.length} ${allForms.length === 1 ? 'workspace' : 'workspaces'}`;
  }

  // Case A: No workspaces exist at all in the system
  if (allForms.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: var(--space-12) var(--space-6); background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl);">
        <div class="empty-state-icon" style="width: 56px; height: 56px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h3 class="empty-state-title">No form workspaces yet</h3>
        <p class="empty-state-description">Create your first form workspace to start defining schemas, gathering responses, and generating analytical insights.</p>
        <button type="button" class="btn btn-primary" data-action="create-form">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span>Create New Form</span>
        </button>
      </div>
    `;
    return;
  }

  // Case B: Workspaces exist, but none match the search/filter criteria
  if (filteredForms.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: var(--space-10) var(--space-6); background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl);">
        <div class="empty-state-icon" style="width: 48px; height: 48px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </div>
        <h3 class="empty-state-title">No matching workspaces</h3>
        <p class="empty-state-description">No forms matched "${escapeHtml(currentFilters.query)}" with the selected filter. Try adjusting your search query or sorting options.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-clear-filters">
          <span>Clear Filters</span>
        </button>
      </div>
    `;

    document.getElementById('btn-empty-clear-filters')?.addEventListener('click', resetAllFilters);
    return;
  }

  // Case C: Render responsive grid of workspace cards
  let html = '<div class="workspaces-grid">';
  filteredForms.forEach(form => {
    const formRecords = recordsMap[form.id] || [];
    const recCount = formRecords.length;
    const fieldCount = Array.isArray(form.fields) ? form.fields.length : 0;
    const badgeClass = recCount > 0 ? 'badge-primary' : 'badge-neutral';
    const relativeUpdated = formatRelativeDate(form.updatedAt || form.createdAt);
    const relativeCreated = formatRelativeDate(form.createdAt);
    const safeName = escapeHtml(form.name);
    const safeDesc = form.description ? escapeHtml(form.description) : 'No description provided';

    html += `
      <div class="workspace-card" data-form-id="${form.id}">
        <div class="workspace-card-header">
          <div class="workspace-title-wrap">
            <div class="workspace-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div class="workspace-title-box">
              <h3 class="workspace-title" title="${safeName}">${safeName}</h3>
              <span class="workspace-created-date">Created ${relativeCreated}</span>
            </div>
          </div>
          <div class="workspace-status-badge">
            <span class="badge ${badgeClass}">${recCount} ${recCount === 1 ? 'response' : 'responses'}</span>
          </div>
        </div>

        <p class="workspace-desc" title="${safeDesc}">${safeDesc}</p>

        <div class="workspace-meta">
          <span class="workspace-meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            <span>${fieldCount} ${fieldCount === 1 ? 'field' : 'fields'}</span>
          </span>
          <span class="workspace-meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>Updated ${relativeUpdated}</span>
          </span>
        </div>

        <div class="workspace-card-footer">
          <div class="workspace-primary-actions">
            <button type="button" class="btn btn-sm btn-primary btn-action-fill" data-form-id="${form.id}" title="Collect responses using this form">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Fill Form</span>
            </button>
            <button type="button" class="btn btn-sm btn-secondary btn-action-edit" data-form-id="${form.id}" title="Edit form schema and fields">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              <span>Edit</span>
            </button>
          </div>

          <!-- Dropdown menu for more options -->
          <div class="workspace-menu-wrap">
            <button type="button" class="btn btn-sm btn-icon btn-ghost btn-workspace-menu" data-form-id="${form.id}" aria-label="More options for ${safeName}" aria-haspopup="true" aria-expanded="false">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
            </button>
            <div class="workspace-dropdown-menu" id="menu-${form.id}" role="menu" aria-label="Workspace actions">
              <button type="button" class="dropdown-item btn-action-responses" data-form-id="${form.id}" role="menuitem">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                <span>View Responses</span>
              </button>
              <button type="button" class="dropdown-item btn-action-rename" data-form-id="${form.id}" role="menuitem">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
                <span>Rename Workspace</span>
              </button>
              <button type="button" class="dropdown-item btn-action-duplicate" data-form-id="${form.id}" role="menuitem">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>Duplicate Schema</span>
              </button>
              <div class="dropdown-divider"></div>
              <button type="button" class="dropdown-item text-danger btn-action-delete" data-form-id="${form.id}" role="menuitem">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                <span>Delete Workspace</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  });
  html += '</div>';

  container.innerHTML = html;
}

/**
 * Reset all search and toolbar filter options.
 */
function resetAllFilters() {
  const searchInput = document.getElementById('forms-search-input');
  const sortSelect = document.getElementById('forms-sort-select');
  const filterSelect = document.getElementById('forms-filter-select');

  if (searchInput) searchInput.value = '';
  if (sortSelect) sortSelect.value = 'updated_desc';
  if (filterSelect) filterSelect.value = 'all';

  currentFilters = {
    query: '',
    sort: 'updated_desc',
    filter: 'all'
  };

  refreshFormsList();
}

/* ==========================================================================
   DROPDOWN MENU MANAGEMENT
   ========================================================================== */

function closeAllMenus() {
  const openMenus = document.querySelectorAll('.workspace-dropdown-menu.open');
  openMenus.forEach(menu => {
    menu.classList.remove('open');
    const toggleBtn = menu.closest('.workspace-menu-wrap')?.querySelector('.btn-workspace-menu');
    toggleBtn?.setAttribute('aria-expanded', 'false');
  });
}

function toggleMenu(menuWrap) {
  const menu = menuWrap.querySelector('.workspace-dropdown-menu');
  const toggleBtn = menuWrap.querySelector('.btn-workspace-menu');
  if (!menu) return;

  const isOpen = menu.classList.contains('open');
  closeAllMenus();

  if (!isOpen) {
    menu.classList.add('open');
    toggleBtn?.setAttribute('aria-expanded', 'true');
  }
}

/* ==========================================================================
   RENAME WORKSPACE MODAL WORKFLOW
   ========================================================================== */

function getRenameModalElements() {
  return {
    renameDialog: document.getElementById('rename-form-dialog'),
    renameFormEl: document.getElementById('rename-form-element'),
    nameInput: document.getElementById('rename-form-name'),
    nameError: document.getElementById('rename-form-name-error'),
    idInput: document.getElementById('rename-form-id'),
    btnCancel: document.getElementById('rename-form-btn-cancel'),
    btnClose: document.getElementById('rename-form-btn-close')
  };
}

export function openRenameDialog(formId) {
  const form = storage.getFormById(formId);
  if (!form) {
    showToast('Error', 'Workspace not found.', 'error');
    return;
  }

  const { renameDialog, nameInput, nameError, idInput } = getRenameModalElements();
  if (!renameDialog) return;

  if (idInput) idInput.value = form.id;
  if (nameInput) {
    nameInput.value = form.name;
    nameInput.classList.remove('input-error');
  }
  if (nameError) {
    nameError.style.display = 'none';
  }

  renameDialog.classList.add('open');
  renameDialog.setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    nameInput?.focus();
    nameInput?.select();
  }, 100);
}

export function closeRenameDialog() {
  const { renameDialog } = getRenameModalElements();
  if (!renameDialog) return;
  renameDialog.classList.remove('open');
  renameDialog.setAttribute('aria-hidden', 'true');
}

function handleRenameSubmit(e) {
  e.preventDefault();

  const { nameInput, nameError, idInput } = getRenameModalElements();
  const formId = idInput?.value;
  const rawName = nameInput?.value || '';
  const trimmedName = rawName.trim();

  if (!trimmedName) {
    if (nameInput) {
      nameInput.classList.add('input-error');
      nameInput.focus();
    }
    if (nameError) {
      nameError.style.display = 'flex';
      const textSpan = nameError.querySelector('.error-text');
      if (textSpan) textSpan.textContent = 'Workspace name is required.';
    }
    return;
  }

  const form = storage.getFormById(formId);
  if (!form) {
    showToast('Error', 'Workspace could not be found.', 'error');
    closeRenameDialog();
    return;
  }

  // Update name and timestamp; preserve ID, fields, and records
  form.name = trimmedName;
  form.updatedAt = new Date().toISOString();

  const saved = storage.saveForm(form);
  if (saved) {
    state.refreshData();
    closeRenameDialog();
    showToast('Workspace Renamed', `Renamed to "${form.name}".`, 'success');
    refreshFormsList();
  } else {
    showToast('Error', 'Failed to update workspace name in storage.', 'error');
  }
}

/* ==========================================================================
   DUPLICATE & DELETE WORKFLOWS
   ========================================================================== */

/**
 * Duplicate a workspace schema.
 * @param {string} formId
 */
export function duplicateWorkspace(formId) {
  const original = storage.getFormById(formId);
  if (!original) {
    showToast('Error', 'Workspace not found.', 'error');
    return;
  }

  const duplicated = duplicateSchema(original);
  if (!duplicated) {
    showToast('Error', 'Failed to duplicate workspace schema.', 'error');
    return;
  }

  const saved = storage.saveForm(duplicated);
  if (saved) {
    state.refreshData();
    showToast('Workspace Duplicated', `Created "${duplicated.name}".`, 'success');
    refreshFormsList();
  } else {
    showToast('Error', 'Failed to save duplicated workspace.', 'error');
  }
}

/**
 * Delete a workspace with mandatory confirmation.
 * @param {string} formId
 */
export async function deleteWorkspace(formId) {
  const form = storage.getFormById(formId);
  if (!form) {
    showToast('Error', 'Workspace not found.', 'error');
    return;
  }

  const recordsCount = storage.getRecords(formId).length;
  const recordsNote = recordsCount > 0
    ? ` This will permanently delete the form definition along with all ${recordsCount} associated response records.`
    : ' This will permanently delete the form definition.';

  const confirmed = await showConfirmDialog({
    title: `Delete "${form.name}"?`,
    message: `Are you sure you want to delete "${form.name}"?${recordsNote} This action cannot be undone.`,
    confirmText: 'Delete Form & Records',
    isDanger: true
  });

  if (confirmed) {
    const deleted = storage.deleteForm(form.id, true);
    if (deleted) {
      state.refreshData();
      showToast('Workspace Deleted', `"${form.name}" has been permanently removed.`, 'warning');
      refreshFormsList();
    } else {
      showToast('Error', 'Failed to delete workspace from storage.', 'error');
    }
  }
}

/* ==========================================================================
   INITIALIZATION & EVENT BINDINGS
   ========================================================================== */

export function initFormsList() {
  const searchInput = document.getElementById('forms-search-input');
  const sortSelect = document.getElementById('forms-sort-select');
  const filterSelect = document.getElementById('forms-filter-select');
  const resetBtn = document.getElementById('forms-reset-filters');

  // Toolbar search input with real-time feedback
  searchInput?.addEventListener('input', () => {
    refreshFormsList();
  });

  // Sorting & filtering selects
  sortSelect?.addEventListener('change', () => {
    refreshFormsList();
  });

  filterSelect?.addEventListener('change', () => {
    refreshFormsList();
  });

  resetBtn?.addEventListener('click', resetAllFilters);

  // Global click delegator for workspace card actions
  document.addEventListener('click', (e) => {
    // 1. Toggle More Options Menu
    const menuToggle = e.target.closest('.btn-workspace-menu');
    if (menuToggle) {
      e.preventDefault();
      e.stopPropagation();
      const wrap = menuToggle.closest('.workspace-menu-wrap');
      if (wrap) toggleMenu(wrap);
      return;
    }

    // Close menus if click is outside
    if (!e.target.closest('.workspace-menu-wrap')) {
      closeAllMenus();
    }

    // 2. Action: Fill Form
    const fillBtn = e.target.closest('.btn-action-fill');
    if (fillBtn) {
      e.preventDefault();
      const formId = fillBtn.dataset.formId;
      if (formId) {
        state.setState({ selectedFormId: formId }, 'SELECT_FORM');
        navigateTo(`fill?id=${formId}`);
      }
      return;
    }

    // 3. Action: Edit Structure (Form Builder)
    const editBtn = e.target.closest('.btn-action-edit');
    if (editBtn) {
      e.preventDefault();
      const formId = editBtn.dataset.formId;
      if (formId) {
        state.setState({ selectedFormId: formId }, 'SELECT_FORM');
        navigateTo(`builder?id=${formId}`);
      }
      return;
    }

    // 4. Action: View Responses
    const respBtn = e.target.closest('.btn-action-responses');
    if (respBtn) {
      e.preventDefault();
      const formId = respBtn.dataset.formId;
      if (formId) {
        state.setState({ selectedFormId: formId }, 'SELECT_FORM');
        navigateTo(`responses?id=${formId}`);
      }
      return;
    }

    // 5. Action: Rename Workspace
    const renameBtn = e.target.closest('.btn-action-rename');
    if (renameBtn) {
      e.preventDefault();
      closeAllMenus();
      const formId = renameBtn.dataset.formId;
      if (formId) openRenameDialog(formId);
      return;
    }

    // 6. Action: Duplicate Workspace
    const dupBtn = e.target.closest('.btn-action-duplicate');
    if (dupBtn) {
      e.preventDefault();
      closeAllMenus();
      const formId = dupBtn.dataset.formId;
      if (formId) duplicateWorkspace(formId);
      return;
    }

    // 7. Action: Delete Workspace
    const delBtn = e.target.closest('.btn-action-delete');
    if (delBtn) {
      e.preventDefault();
      closeAllMenus();
      const formId = delBtn.dataset.formId;
      if (formId) deleteWorkspace(formId);
      return;
    }
  });

  // Modal Escape handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const { renameDialog } = getRenameModalElements();
      if (renameDialog?.classList.contains('open')) {
        closeRenameDialog();
      }
      closeAllMenus();
    }
  });

  // Rename modal buttons and form submit
  const { renameDialog, renameFormEl, btnCancel, btnClose, nameInput, nameError } = getRenameModalElements();
  btnCancel?.addEventListener('click', closeRenameDialog);
  btnClose?.addEventListener('click', closeRenameDialog);

  renameDialog?.addEventListener('click', (e) => {
    if (e.target === renameDialog) {
      closeRenameDialog();
    }
  });

  nameInput?.addEventListener('input', () => {
    if (nameInput.classList.contains('input-error')) {
      nameInput.classList.remove('input-error');
      if (nameError) nameError.style.display = 'none';
    }
  });

  renameFormEl?.addEventListener('submit', handleRenameSubmit);

  // Initial render of forms list
  refreshFormsList();
}

