import { isExampleForm, isExampleRecord, reservedExampleId } from './example-data.js';

/**
 * DataForge Storage Layer
 * 
 * Centralized, safe localStorage persistence.
 * Uses namespaced keys to prevent conflicts with other applications on the same origin.
 * Every operation safely serializes and parses JSON with robust error handling,
 * guaranteeing that missing, corrupt, or quota-exceeded storage never crashes the app.
 */

// Storage keys
export const STORAGE_KEYS = {
  FORMS: 'dataforge_forms',
  RECORDS: 'dataforge_records',
  SETTINGS: 'dataforge_settings',
  RECOVERY: 'dataforge_recovery'
};

// Default initial settings
export const DEFAULT_SETTINGS = {
  theme: 'system',
  recordsPerPage: 10,
  autoSaveDelayMs: 400,
  installedVersion: '1.0.0'
};

/**
 * Safe accessor for the browser's localStorage or test environment storage.
 * @returns {Storage|null}
 */
function getStorage() {
  try {
    if (typeof window !== 'undefined') return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { return null; }
  return null;
}

/**
 * Check if localStorage is supported and accessible in the current browser.
 * @returns {boolean}
 */
export function isStorageAvailable() {
  try {
    const s = getStorage();
    if (!s) return false;
    const testKey = '__dataforge_test__';
    s.setItem(testKey, 'ok');
    s.removeItem(testKey);
    return true;
  } catch (err) {
    console.warn('DataForge: localStorage is not available or access is restricted.', err);
    return false;
  }
}

function safeGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}

/**
 * Safely parse JSON with fallback.
 * @template T
 * @param {string|null} raw
 * @param {T} fallback
 * @returns {T}
 */
function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error('DataForge: JSON parsing error, returning fallback default.', err);
    return fallback;
  }
}

/**
 * Safely serialize and write to localStorage.
 * @param {string} key
 * @param {any} value
 * @returns {boolean} Success indicator
 */
function safeSet(key, value) {
  if (!isStorageAvailable()) return false;
  try {
    const s = getStorage();
    if (!s) return false;
    // Never overwrite unreadable/corrupt existing data with a fallback value.
    const existing = s.getItem(key);
    if (existing !== null) {
      const parsed = JSON.parse(existing);
      if (key === STORAGE_KEYS.FORMS ? (!Array.isArray(parsed) || parsed.some(f => !f || typeof f !== 'object' || typeof f.id !== 'string'))
        : !parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    }
    const serialized = JSON.stringify(value);
    s.setItem(key, serialized);
    return true;
  } catch (err) {
    console.error(`DataForge: Failed to write to localStorage for key "${key}".`, err);
    return false;
  }
}

/* ==========================================================================
   FORMS API
   ========================================================================== */

/**
 * Retrieve all saved forms.
 * @returns {Array<Object>} List of form schemas
 */
export function getForms() {
  if (!isStorageAvailable()) return [];
  const s = getStorage();
  if (!s) return [];
  const raw = safeGet(s, STORAGE_KEYS.FORMS);
  const parsed = safeParse(raw, []);
  return Array.isArray(parsed) ? parsed : [];
}

/**
 * Save the entire list of forms.
 * @param {Array<Object>} forms
 * @returns {boolean}
 */
export function saveForms(forms) {
  if (!Array.isArray(forms) || forms.some(form => reservedExampleId(form?.id))) {
    console.warn('DataForge: saveForms expects an array.');
    return false;
  }
  return safeSet(STORAGE_KEYS.FORMS, forms);
}

/**
 * Find a specific form by ID.
 * @param {string} formId
 * @returns {Object|null}
 */
export function getFormById(formId) {
  if (!formId) return null;
  const forms = getForms();
  return forms.find(f => f && f.id === formId) || null;
}

/**
 * Save or update a single form.
 * @param {Object} form
 * @returns {boolean}
 */
export function saveForm(form) {
  if (!form || !form.id || reservedExampleId(form.id)) {
    console.warn('DataForge: Cannot save a form without an id.');
    return false;
  }
  const snapshot = readLocalJson(STORAGE_KEYS.FORMS, []);
  if (snapshot.status !== 'ready' || !Array.isArray(snapshot.value)
    || snapshot.value.some(item => !item || typeof item.id !== 'string')) return false;
  const forms = snapshot.value;
  const existingIdx = forms.findIndex(f => f && f.id === form.id);
  const now = new Date().toISOString();
  
  const formToSave = {
    ...form,
    updatedAt: form.updatedAt || now,
    createdAt: (existingIdx >= 0 && forms[existingIdx].createdAt) || form.createdAt || now
  };

  if (existingIdx >= 0) {
    forms[existingIdx] = formToSave;
  } else {
    forms.push(formToSave);
  }

  return saveForms(forms);
}

/**
 * Delete a form and optionally its associated records.
 * @param {string} formId
 * @param {boolean} [deleteAssociatedRecords=true]
 * @returns {boolean}
 */
export function deleteForm(formId, deleteAssociatedRecords = true) {
  if (!formId || reservedExampleId(formId)) return false;
  const snapshot = readLocalJson(STORAGE_KEYS.FORMS, []);
  if (snapshot.status !== 'ready' || !Array.isArray(snapshot.value)) return false;
  const forms = snapshot.value;
  const updatedForms = forms.filter(f => f && f.id !== formId);
  const formDeleted = saveForms(updatedForms);

  if (!formDeleted) return false;
  if (deleteAssociatedRecords && !deleteRecordsForForm(formId)) {
    saveForms(forms); // Best-effort rollback; localStorage has no multi-key transaction.
    return false;
  }
  return true;
}

/* ==========================================================================
   RECORDS API
   Records are stored as a map: { [formId]: [record1, record2, ...] }
   ========================================================================== */

/**
 * Retrieve all records grouped by form ID.
 * @returns {Record<string, Array<Object>>}
 */
export function getAllRecordsMap() {
  if (!isStorageAvailable()) return {};
  const s = getStorage();
  if (!s) return {};
  const raw = safeGet(s, STORAGE_KEYS.RECORDS);
  const parsed = safeParse(raw, {});
  return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
}

// Management reads must distinguish a missing key from an unreadable one.
export function readLocalJson(key, emptyValue) {
  let raw;
  try {
    const storage = getStorage();
    if (!storage) return { status: 'unavailable' };
    raw = storage.getItem(key);
  } catch {
    return { status: 'unavailable' };
  }
  try {
    return { status: 'ready', raw, value: raw === null ? emptyValue : JSON.parse(raw) };
  } catch {
    return { status: 'malformed', raw };
  }
}

export function readRecordSnapshot() {
  const snapshot = readLocalJson(STORAGE_KEYS.RECORDS, {});
  if (snapshot.status !== 'ready') return snapshot;
  const { value } = snapshot;
  return value && typeof value === 'object' && !Array.isArray(value)
    ? snapshot : { status: 'malformed', raw: snapshot.raw };
}

export function canReserializeStoredNumbers(raw) {
  // DataForge emits JSON.stringify's numeric representation. Treat other number
  // spellings as read-only: reparsing externally written bytes can round them.
  const jsonTokens = /"(?:[^"\\]|\\.)*"|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/gs;
  for (const [, number] of (raw ?? '').matchAll(jsonTokens)) {
    if (number !== undefined && JSON.stringify(Number(number)) !== number) return false;
  }
  return true;
}

// Archive the exact bytes before replacing any active key. The archive is
// still available if only one of the two writes succeeds.
export function archiveAndRepairLocalData(repairs) {
  try {
    const storage = getStorage();
    if (!storage) return 'unavailable';
    if (repairs.some(({ key, raw }) => storage.getItem(key) !== raw)) return 'conflict';

    const archive = readLocalJson(STORAGE_KEYS.RECOVERY, []);
    if (archive.status !== 'ready' || !Array.isArray(archive.value)) return 'failed';
    const originals = Object.fromEntries(repairs.map(({ key, raw }) => [key, raw]));
    const latest = archive.value.at(-1)?.originals;
    if (repairs.some(({ key, raw }) => latest?.[key] !== raw)) {
      const backup = JSON.stringify([...archive.value, { archivedAt: new Date().toISOString(), originals }]);
      if (storage.getItem(STORAGE_KEYS.RECOVERY) !== archive.raw) return 'conflict';
      storage.setItem(STORAGE_KEYS.RECOVERY, backup);
      if (storage.getItem(STORAGE_KEYS.RECOVERY) !== backup) return 'failed';
    }
    for (const { key, raw, replacement } of repairs) {
      if (storage.getItem(key) !== raw) return 'conflict';
      storage.setItem(key, replacement);
    }
    return 'saved';
  } catch {
    return 'failed';
  }
}

export function writeRecordSnapshot(snapshot, recordsMap) {
  if (snapshot.status !== 'ready') return snapshot.status;
  if (!recordsMap || typeof recordsMap !== 'object' || Array.isArray(recordsMap)
    || Object.values(recordsMap).some(records => Array.isArray(records) && records.some(record => reservedExampleId(record?.id)))) return 'protected';
  try {
    if (!canReserializeStoredNumbers(snapshot.raw)) return 'unsafe-number';
    const serialized = JSON.stringify(recordsMap, (_, value) => {
      // A legacy JSON number outside the supported range must not become null.
      if (typeof value === 'number' && !Number.isFinite(value)) throw new RangeError('Unsupported stored number');
      return value;
    });
    const storage = getStorage();
    if (!storage) return 'unavailable';
    // This detects intervening changes before the write; localStorage has no compare-and-swap.
    if (storage.getItem(STORAGE_KEYS.RECORDS) !== snapshot.raw) return 'conflict';
    storage.setItem(STORAGE_KEYS.RECORDS, serialized);
    return 'saved';
  } catch {
    return 'failed';
  }
}

/**
 * Save records map.
 * @param {Record<string, Array<Object>>} recordsMap
 * @returns {boolean}
 */
export function saveAllRecordsMap(recordsMap) {
  const snapshot = readRecordSnapshot();
  return writeRecordSnapshot(snapshot, recordsMap) === 'saved';
}

/**
 * Retrieve all records for a specific form.
 * @param {string} formId
 * @returns {Array<Object>}
 */
export function getRecords(formId) {
  if (!formId) return [];
  const map = getAllRecordsMap();
  const records = map[formId];
  return Array.isArray(records) ? records : [];
}

/**
 * Save records for a specific form.
 * @param {string} formId
 * @param {Array<Object>} records
 * @returns {boolean}
 */
export function saveRecords(formId, records) {
  if (!formId || !Array.isArray(records)) return false;
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready' || (Object.hasOwn(snapshot.value, formId) && !Array.isArray(snapshot.value[formId]))) return false;
  return writeRecordSnapshot(snapshot, { ...snapshot.value, [formId]: records }) === 'saved';
}

/**
 * Add a new record to a form.
 * @param {string} formId
 * @param {Object} recordData - Values keyed by field ID
 * @param {Object} [fieldMeta=null] - Optional snapshot of field definitions at time of submission
 * @returns {Object|null} The created record
 */
export function addRecord(formId, recordData, fieldMeta = null) {
  if (!formId || !recordData || (reservedExampleId(formId) && !isExampleForm(formId))) return null;
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready') return null;
  const map = snapshot.value;
  const records = Object.hasOwn(map, formId) ? map[formId] : [];
  if (!Array.isArray(records)) return null;
  const now = new Date().toISOString();
  const newRecord = {
    id: 'rec_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5),
    formId,
    createdAt: now,
    updatedAt: now,
    data: { ...recordData }
  };
  if (fieldMeta && typeof fieldMeta === 'object') {
    newRecord.fieldMeta = { ...fieldMeta };
  }
  if (records.some(record => record?.id === newRecord.id)) return null;
  const next = { ...map, [formId]: [newRecord, ...records] };
  return writeRecordSnapshot(snapshot, next) === 'saved' ? newRecord : null;
}

/**
 * Update an existing record.
 * @param {string} formId
 * @param {string} recordId
 * @param {Object} updatedData
 * @returns {Object|null}
 */
export function updateRecord(formId, recordId, updatedData) {
  if (!formId || !recordId || !updatedData || isExampleRecord(formId, recordId)) return null;
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready' || !Object.hasOwn(snapshot.value, formId)) return null;
  const records = snapshot.value[formId];
  if (!Array.isArray(records) || records.some(record => !record || typeof record.id !== 'string')
    || records.filter(record => record.id === recordId).length !== 1) return null;
  const idx = records.findIndex(r => r.id === recordId);
  if (idx === -1) return null;

  const existing = records[idx];
  const updated = {
    ...existing,
    updatedAt: new Date().toISOString(),
    data: {
      ...existing.data,
      ...updatedData
    }
  };

  records[idx] = updated;
  return writeRecordSnapshot(snapshot, { ...snapshot.value, [formId]: records }) === 'saved' ? updated : null;
}

/**
 * Delete a single record.
 * @param {string} formId
 * @param {string} recordId
 * @returns {boolean}
 */
export function deleteRecord(formId, recordId) {
  if (!formId || !recordId || isExampleRecord(formId, recordId)) return false;
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready' || !Object.hasOwn(snapshot.value, formId)) return false;
  const records = snapshot.value[formId];
  if (!Array.isArray(records) || records.some(record => !record || typeof record.id !== 'string')
    || records.filter(record => record.id === recordId).length !== 1) return false;
  const updated = records.filter(r => r.id !== recordId);
  return writeRecordSnapshot(snapshot, { ...snapshot.value, [formId]: updated }) === 'saved';
}

/**
 * Delete all records for a specific form.
 * @param {string} formId
 * @returns {boolean}
 */
export function deleteRecordsForForm(formId) {
  if (!formId) return false;
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready') return false;
  const map = snapshot.value;
  if (Object.hasOwn(map, formId)) {
    if (!Array.isArray(map[formId])) return false;
    delete map[formId];
    return writeRecordSnapshot(snapshot, map) === 'saved';
  }
  return true;
}

/**
 * Get total response counts across all forms.
 * @returns {number}
 */
export function getTotalRecordCount() {
  const map = getAllRecordsMap();
  let count = 0;
  for (const formId in map) {
    if (Array.isArray(map[formId])) {
      count += map[formId].length;
    }
  }
  return count;
}

/* ==========================================================================
   SETTINGS API
   ========================================================================== */

/**
 * Get application settings.
 * @returns {Object}
 */
export function getSettings() {
  if (!isStorageAvailable()) return { ...DEFAULT_SETTINGS };
  const s = getStorage();
  if (!s) return { ...DEFAULT_SETTINGS };
  const raw = safeGet(s, STORAGE_KEYS.SETTINGS);
  const parsed = safeParse(raw, DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...parsed };
}

/**
 * Save updated settings.
 * @param {Object} partialSettings
 * @returns {Object} Updated settings
 */
export function saveSettings(partialSettings) {
  const current = getSettings();
  const updated = { ...current, ...partialSettings };
  return safeSet(STORAGE_KEYS.SETTINGS, updated) ? updated : null;
}

/* ==========================================================================
   DATA EXPORT & RESET HELPERS
   ========================================================================== */

/**
 * Create a full data backup snapshot.
 * @returns {Object}
 */
export function exportAllData() {
  const forms = readLocalJson(STORAGE_KEYS.FORMS, []);
  const records = readRecordSnapshot();
  const settings = readLocalJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  if (forms.status !== 'ready' || !Array.isArray(forms.value) || records.status !== 'ready'
    || settings.status !== 'ready' || !settings.value || typeof settings.value !== 'object' || Array.isArray(settings.value)) return null;
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    forms: forms.value,
    records: records.value,
    settings: settings.value
  };
}

/**
 * Clear all DataForge storage keys.
 * Does not touch other localStorage keys on the domain.
 */
export function clearAllData() {
  if (!isStorageAvailable()) return false;
  try {
    const s = getStorage();
    for (const key of Object.values(STORAGE_KEYS)) s.removeItem(key);
    return true;
  } catch { return false; }
}

