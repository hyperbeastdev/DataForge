import { readWorkspace } from './workspace-data.js';
/**
 * DataForge Application State
 * 
 * Centralized, observable in-memory state.
 * Implements a simple predictable state flow:
 * USER ACTION → HANDLER → STATE UPDATE → PERSISTENCE → UI UPDATE
 * 
 * Keeps working UI state (such as active route, active modal, search filter,
 * mobile drawer toggle) distinct from persistent storage.
 */

import * as storage from './storage.js';

// Initial default state
const initialState = {
  // Navigation & UI
  currentRoute: 'dashboard',
  isMobileSidebarOpen: false,
  searchQuery: '',
  
  // Working Data (synced from storage upon load or modification)
  forms: [],
  recordsCount: 0,
  selectedFormId: null,
  
  // Settings
  settings: storage.DEFAULT_SETTINGS,

  // Status
  storageAvailable: true
};

// Internal mutable state reference
let state = { ...initialState };

// Registered state listeners
const listeners = new Set();

/**
 * Returns a shallow copy of the current state.
 * @returns {typeof initialState}
 */
export function getState() {
  return { ...state };
}

/**
 * Update state and notify all registered listeners.
 * @param {Partial<typeof initialState>} partial
 * @param {string} [actionName='STATE_UPDATE'] - For debugging and audit
 */
export function setState(partial, actionName = 'STATE_UPDATE') {
  const prevState = { ...state };
  state = { ...state, ...partial };
  
  // Notify listeners
  for (const listener of listeners) {
    try {
      listener(state, prevState, actionName);
    } catch (err) {
      console.error('DataForge: Error in state subscriber listener', err);
    }
  }
}

/**
 * Subscribe to state changes.
 * @param {(state: typeof initialState, prevState: typeof initialState, action: string) => void} listener
 * @returns {() => void} Unsubscribe function
 */
export function subscribe(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Initialize application state by loading persistent forms and settings.
 */
export function initState() {
  const storageAvailable = storage.isStorageAvailable();
  const workspace = readWorkspace();
  const forms = workspace.forms;
  const recordsCount = Object.values(workspace.recordsMap).reduce((sum, records) => sum + (Array.isArray(records) ? records.length : 0), 0);
  const settings = storageAvailable ? storage.getSettings() : storage.DEFAULT_SETTINGS;

  setState({
    forms,
    recordsCount,
    settings,
    storageAvailable
  }, 'INIT_STATE');
}

/**
 * Refresh persistent data in memory (e.g. after form creation, record deletion).
 */
export function refreshData() {
  const workspace = readWorkspace();
  const forms = workspace.forms;
  const recordsCount = Object.values(workspace.recordsMap).reduce((sum, records) => sum + (Array.isArray(records) ? records.length : 0), 0);
  setState({
    forms,
    recordsCount
  }, 'REFRESH_DATA');
}

/**
 * Update the active navigation route.
 * @param {string} route
 */
export function setRoute(route) {
  const cleanRoute = (route || 'dashboard').replace(/^#/, '');
  if (state.currentRoute !== cleanRoute) {
    setState({ currentRoute: cleanRoute }, 'SET_ROUTE');
  }
}

/**
 * Toggle or set the mobile sidebar drawer.
 * @param {boolean} [isOpen]
 */
export function setMobileSidebar(isOpen) {
  const next = typeof isOpen === 'boolean' ? isOpen : !state.isMobileSidebarOpen;
  setState({ isMobileSidebarOpen: next }, 'SET_MOBILE_SIDEBAR');
}

/**
 * Update global search query.
 * @param {string} query
 */
export function setSearchQuery(query) {
  setState({ searchQuery: query.trim() }, 'SET_SEARCH_QUERY');
}

