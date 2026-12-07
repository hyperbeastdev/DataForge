import { initDescriptionFields } from './description-size.js';
import { initWorkspaceRecovery, renderWorkspaceRecovery } from './workspace-recovery-view.js';
import { initTemplates, renderTemplates } from './templates-view.js';
import { initInsights, renderInsights } from './insights-view.js';
import { reloadThemePreference } from './theme.js';
import { initWorkspaceShell,updateWorkspaceShell } from './workspace-shell.js';
import { createNavigation } from './navigation.js';
/**
 * DataForge Application Entry & Router
 * 
 * Initializes the application shell:
 * - Hash-based client-side router with browser back/forward support
 * - Mobile navigation drawer and accessibility keyboard traps
 * - Centralized storage & state synchronization
 * - UI notifications (toasts) and confirmation dialogs
 * - Workspace data backup and reset actions
 */

import { setBuilderRouteActive } from './builder-view.js';
import * as storage from './storage.js';
import * as state from './state.js';
import { initDashboard, refreshDashboard, closeCreateFormDialog } from './dashboard.js';
import { initFormsList, refreshFormsList, setFormsRouteActive, focusFormsHeading } from './forms-list.js';
import { initBuilder, loadFormIntoBuilder, hasUnsavedChanges, discardUnsavedChanges } from './builder.js';
import { initResponses, setResponsesDestination, focusResponsesHeading } from './responses-view.js';
import { initFormRunner, loadFormRunner, setRunnerRouteActive, focusRunnerHeading } from './form-runner.js';

// Route metadata for titles
const ROUTE_TITLES = {
  dashboard: 'Dashboard Overview',
  forms: 'My Forms & Workspaces',
  templates: 'Form Templates',
  responses: 'Collected Responses',
  insights: 'Workspace Analytics',
  settings: 'Workspace Settings',
  builder: 'Form Builder',
  fill: 'Local Form'
};

const VALID_ROUTES = Object.keys(ROUTE_TITLES);

/* ==========================================================================
   ROUTER
   ========================================================================== */

/**
 * Get current route from window hash.
 * @returns {string}
 */
export function parseDestination(target) {
  const [part, query = ''] = (target || '').replace(/^#\/?/, '').split('?');
  const route = VALID_ROUTES.includes(part) ? part : 'dashboard';
  const params = new URLSearchParams(query);
  const id = params.get('id');
  const recordId = route === 'responses' && id ? params.get('record') : null;
  const key = `#${route}${id ? '?id=' + encodeURIComponent(id) : ''}${recordId ? '&record=' + encodeURIComponent(recordId) : ''}`;
  return { route, id, key, recordId };
}
const transition = createNavigation({
  parse: parseDestination,
  dirty: hasUnsavedChanges,
  confirm: () => showConfirmDialog({ title: 'Discard Unsaved Changes?',
    message: 'You have unsaved changes. Leave and discard them?', confirmText: 'Discard Changes', isDanger: true }),
  restore: destination => { if (destination) window.history.replaceState(null, '', destination.key); },
  commit: destination => {
    discardUnsavedChanges();
    if (window.location.hash !== destination.key) window.history.pushState(null, '', destination.key);
    state.setState({ selectedFormId: destination.id }, 'SELECT_DESTINATION');
    renderView(destination);
  }
});
export function navigateTo(target) { return transition(target); }

/**
 * Switch active DOM view section and update sidebar.
 * @param {{route:string,id:string|null,recordId:string|null}} destination
 */
function renderView(destination) {
  const { route } = destination;
  if(document.getElementById('create-form-dialog')?.open)closeCreateFormDialog();
  if(document.getElementById('confirm-dialog')?.open)closeConfirmDialog(false);
  if (route !== 'templates') document.getElementById('template-preview-dialog')?.close();
  setBuilderRouteActive(route === 'builder');
  setRunnerRouteActive(route === 'fill');
  setFormsRouteActive(route === 'forms');
  setResponsesDestination(route === 'responses' ? destination : null);
  updateWorkspaceShell(route,state.getState().selectedFormId);
  // Update state
  state.setRoute(route);

  // Update document title
  const pageTitle = ROUTE_TITLES[route] || 'Dashboard';
  document.title = `${pageTitle} — DataForge`;

  // Specific route logic
  if (route === 'builder') {
    const formId = state.getState().selectedFormId;
    loadFormIntoBuilder(formId);
  } else if (route === 'fill') {
    const formId = state.getState().selectedFormId;
    loadFormRunner(formId);
  }

  if (route === 'settings') renderWorkspaceRecovery();
  if (route === 'templates') renderTemplates();
  if (route === 'insights') renderInsights(destination.id);

  // Toggle active view container
  const viewSections = document.querySelectorAll('.view-section');
  viewSections.forEach(section => {
    if (section.dataset.route === route) {
      section.classList.add('active');
    } else {
      section.classList.remove('active');
    }
  });

  // Update active sidebar nav link
  const navLinks = document.querySelectorAll('.sidebar-link[data-route]');
  navLinks.forEach(link => {
    if (link.dataset.route === route) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });

  // Close mobile sidebar if open
  closeMobileSidebar();

  // Scroll to top of content
  window.scrollTo(0, 0);
  if (route === 'fill') focusRunnerHeading();
  if (route === 'forms') focusFormsHeading();
  if (route === 'responses') focusResponsesHeading();
  if(!['forms','fill','responses'].includes(route)){const heading=route==='builder'?document.getElementById('builder-form-title'):document.querySelector('.view-section.active h1');if(heading){if(route!=='builder')heading.tabIndex=-1;heading.focus({preventScroll:true});}}
}

/* ==========================================================================
   MOBILE SIDEBAR DRAWER
   ========================================================================== */

function getSidebarElements() {
  if (typeof document === 'undefined') return {};
  return {
    sidebar: document.getElementById('app-sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop')
  };
}

function openMobileSidebar() {
  const { sidebar, sidebarToggle, sidebarBackdrop } = getSidebarElements();
  sidebar?.classList.add('sidebar-open');
  sidebarBackdrop?.classList.add('active');
  sidebarToggle?.setAttribute('aria-expanded', 'true');
  state.setMobileSidebar(true);
}

function closeMobileSidebar() {
  const { sidebar, sidebarToggle, sidebarBackdrop } = getSidebarElements();
  sidebar?.classList.remove('sidebar-open');
  sidebarBackdrop?.classList.remove('active');
  sidebarToggle?.setAttribute('aria-expanded', 'false');
  state.setMobileSidebar(false);
}

function toggleMobileSidebar() {
  const { sidebar } = getSidebarElements();
  const isOpen = sidebar?.classList.contains('sidebar-open');
  if (isOpen) {
    closeMobileSidebar();
  } else {
    openMobileSidebar();
  }
}

/* ==========================================================================
   TOAST NOTIFICATION SYSTEM
   ========================================================================== */

/**
 * Display a non-blocking toast notification.
 * @param {string} title
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} [type='info']
 * @param {number} [duration=3500]
 */
export function showToast(title, message, type = 'info', duration = 3500) {
  if (typeof document === 'undefined') return;
  const toastContainer = document.getElementById('toast-container');
  if (!toastContainer) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');

  // SVG Icons matching tokens/components
  const icons = {
    success: '<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info: '<svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };

  const safeTitle = document.createTextNode(title);
  const safeMsg = document.createTextNode(message);

  toast.innerHTML = `
    ${icons[type] || icons.info}
    <div class="toast-content">
      <div class="toast-title"></div>
      <div class="toast-message"></div>
    </div>
    <button type="button" class="toast-dismiss" aria-label="Dismiss notification">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;

  toast.querySelector('.toast-title').appendChild(safeTitle);
  toast.querySelector('.toast-message').appendChild(safeMsg);

  // Dismiss button
  toast.querySelector('.toast-dismiss').addEventListener('click', () => {
    dismissToast(toast);
  });

  toastContainer.appendChild(toast);

  // Auto remove
  const timer = setTimeout(() => {
    dismissToast(toast);
  }, duration);

  function dismissToast(el) {
    clearTimeout(timer);
    el.classList.add('toast-exit');
    el.addEventListener('animationend', () => {
      el.remove();
    }, { once: true });
  }
}

/* ==========================================================================
   CONFIRMATION DIALOG HELPER
   ========================================================================== */

function getConfirmDialogElements() {
  if (typeof document === 'undefined') return {};
  return {
    confirmDialog: document.getElementById('confirm-dialog'),
    dialogTitle: document.getElementById('dialog-title'),
    dialogMessage: document.getElementById('dialog-message'),
    dialogBtnClose: document.getElementById('dialog-btn-close'),
    dialogBtnCancel: document.getElementById('dialog-btn-cancel'),
    dialogBtnConfirm: document.getElementById('dialog-btn-confirm')
  };
}

let currentDialogResolve = null;
let builderReturnFocus = null;

/**
 * Open confirmation modal.
 * @param {Object} options
 * @param {string} options.title
 * @param {string} options.message
 * @param {string} [options.confirmText='Confirm']
 * @param {boolean} [options.isDanger=false]
 * @returns {Promise<boolean>}
 */
export function showConfirmDialog({ title, message, confirmText = 'Confirm', isDanger = false }) {
  return new Promise(resolve => {
    const { confirmDialog, dialogTitle, dialogMessage, dialogBtnConfirm, dialogBtnCancel } = getConfirmDialogElements();
    if (!confirmDialog) {
      resolve(typeof window !== 'undefined' ? window.confirm(`${title}\n\n${message}`) : true);
      return;
    }

    // A native preview occupies the top layer; close it before the existing route guard asks for consent.
    const preview=document.getElementById('builder-preview-modal');
    builderReturnFocus=preview?.open?document.getElementById('builder-btn-preview'):document.activeElement;
    if(preview?.open)preview.close();
    currentDialogResolve = resolve;

    if (dialogTitle) dialogTitle.textContent = title;
    if (dialogMessage) dialogMessage.textContent = message;
    if (dialogBtnConfirm) dialogBtnConfirm.textContent = confirmText;

    if (dialogBtnConfirm) {
      if (isDanger) {
        dialogBtnConfirm.className = 'btn btn-danger';
      } else {
        dialogBtnConfirm.className = 'btn btn-primary';
      }
    }

    confirmDialog.showModal();
    confirmDialog.classList.add('open');
    confirmDialog.setAttribute('aria-hidden', 'false');
    dialogBtnCancel?.focus();
  });
}

function closeConfirmDialog(result = false) {
  const { confirmDialog } = getConfirmDialogElements();
  if (!confirmDialog) return;
  if(confirmDialog.open)confirmDialog.close();
  confirmDialog.classList.remove('open');
  confirmDialog.setAttribute('aria-hidden', 'true');
  if(!result&&builderReturnFocus?.isConnected&&builderReturnFocus.getClientRects().length)builderReturnFocus.focus({preventScroll:true});
  builderReturnFocus=null;
  if (typeof currentDialogResolve === 'function') {
    currentDialogResolve(result);
    currentDialogResolve = null;
  }
}

/* ==========================================================================
   INITIALIZATION & EVENT BINDINGS
   ========================================================================== */

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize State from Storage
    state.initState();

    // 2. Initialize Modules
    initWorkspaceShell();
    initDescriptionFields();
    initDashboard();
    initTemplates(navigateTo);
    initInsights(navigateTo);
    initFormsList();
    initBuilder();
    initFormRunner();
    initResponses(navigateTo);

    // 3. Subscribe to State changes to keep Dashboard, My Forms, and UI synchronized
    state.subscribe((currentState, prevState, action) => {
      refreshDashboard();
      refreshFormsList();
    });

    // 4. Setup Hash Router
    window.addEventListener('hashchange', () => navigateTo(window.location.hash));
    navigateTo(window.location.hash);
    // Intercept internal navigation before the browser changes the URL.
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateTo(link.getAttribute('href'));
    });

    // 5. Mobile Drawer Listeners
    const { sidebar, sidebarToggle, sidebarBackdrop } = getSidebarElements();
    sidebarToggle?.addEventListener('click', toggleMobileSidebar);
    sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

    // Close drawer with Escape key or dialog cancel
    const { confirmDialog, dialogBtnClose, dialogBtnCancel, dialogBtnConfirm } = getConfirmDialogElements();
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (confirmDialog?.classList.contains('open')) {
          closeConfirmDialog(false);
        } else if (sidebar?.classList.contains('sidebar-open')) {
          closeMobileSidebar();
          sidebarToggle?.focus();
        }
      }
    });

    // 6. Global Search Listener
    const searchInput = document.getElementById('global-search');
    searchInput?.addEventListener('input', (e) => {
      state.setSearchQuery(e.target.value);
    });

    // 7. Confirmation Dialog Event Bindings
    confirmDialog?.addEventListener('cancel',event=>{event.preventDefault();closeConfirmDialog(false);});
    dialogBtnClose?.addEventListener('click', () => closeConfirmDialog(false));
    dialogBtnCancel?.addEventListener('click', () => closeConfirmDialog(false));
    dialogBtnConfirm?.addEventListener('click', () => closeConfirmDialog(true));
    confirmDialog?.addEventListener('click', (e) => {
      if (e.target === confirmDialog) {
        closeConfirmDialog(false);
      }
    });

    initWorkspaceRecovery({ confirm: showConfirmDialog, onRepair: state.refreshData });

    // 8. Settings Actions: Export JSON Backup
    const btnExport = document.getElementById('btn-export-backup');
    btnExport?.addEventListener('click', () => {
      const backupData = storage.exportAllData();
      if (!backupData) {
        showToast('Backup unavailable', 'Some local data could not be read. Nothing was exported or changed. Preserve this browser and recover the original storage before retrying.', 'error');
        return;
      }
      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dataforge_backup_${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('Backup Created', 'Local forms, records and settings exported as JSON. Built-in examples are supplied with the app.', 'success');
    });

    // 9. Settings Actions: Reset Storage
    const btnReset = document.getElementById('btn-reset-storage');
    btnReset?.addEventListener('click', async () => {
      const confirmed = await showConfirmDialog({
        title: 'Clear local workspace data?',
        message: 'This permanently removes your local forms, responses, preferences and recovery backups. Built-in example forms and their fictional responses remain available. This action cannot be undone.',
        confirmText: 'Clear Everything',
        isDanger: true
      });

      if (confirmed) {
        const cleared = storage.clearAllData();
        state.initState();
        reloadThemePreference();
        renderWorkspaceRecovery();
        showToast(cleared ? 'Storage Cleared' : 'Reset Failed', cleared ? 'Local forms and responses have been deleted. Built-in examples remain available.' : 'Some data could not be removed.', cleared ? 'warning' : 'error');
      }
    });

    // 10. Storage Diagnostic Check
    const storagePill = document.getElementById('storage-status-pill');
    if (!storage.isStorageAvailable()) {
      if (storagePill) {
        storagePill.innerHTML = '<span class="status-dot warning"></span><span>Storage Blocked</span>';
        storagePill.title = 'localStorage is blocked or unavailable in private browsing mode.';
      }
      showToast('Storage Unavailable', 'Browser storage is blocked. Changes will not be saved.', 'warning', 6000);
    }
  });
}


