// Checked reads for management decisions. Existing storage APIs and formats stay intact.
import * as storage from './storage.js';
import { isExampleForm, reservedExampleId, EXAMPLE_FORMS } from './example-data.js';
import { safeId } from './field-rules.js';
import { createDefaultSchema, duplicateSchema, validateSchema, instantiateTemplate } from './schema.js';

export function readFormsWorkspace() {
  try {
    const source = typeof window === 'undefined' ? globalThis.localStorage : window.localStorage;
    if (!source) return { status:'unavailable' };
    const forms = JSON.parse(source.getItem(storage.STORAGE_KEYS.FORMS) ?? '[]');
    const recordsMap = JSON.parse(source.getItem(storage.STORAGE_KEYS.RECORDS) ?? '{}');
    if (!Array.isArray(forms) || forms.some(form => !form || !safeId(form.id) || reservedExampleId(form.id) || typeof form.name !== 'string'
      || (form.description != null && typeof form.description !== 'string'))
      || new Set(forms.map(form => form.id)).size !== forms.length
      || !recordsMap || typeof recordsMap !== 'object' || Array.isArray(recordsMap)
      || Object.values(recordsMap).some(records => !Array.isArray(records) || records.some(record => !record || typeof record !== 'object' || Array.isArray(record)))) {
      return { status:'invalid' };
    }
    return { status:'ready', forms, recordsMap };
  } catch { return { status:'unavailable' }; }
}

function target(id) {
  if (reservedExampleId(id)) return { status: 'protected' };
  const snapshot = readFormsWorkspace();
  if (snapshot.status !== 'ready') return { status:'unavailable' };
  const form = snapshot.forms.find(item => item.id === id);
  return form ? { status:'ready',snapshot,form } : { status:'missing' };
}

export function createWorkspace(name, description = '') {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) return { status:'invalid-name' };
  const snapshot = readFormsWorkspace();
  if (snapshot.status !== 'ready') return { status:'unavailable' };
  const form = createDefaultSchema(name.trim(),description.trim());
  if (snapshot.forms.some(item=>item.id===form.id) || Object.hasOwn(snapshot.recordsMap,form.id)) return { status:'failed' };
  return storage.saveForms([...snapshot.forms,form]) ? { status:'saved',form } : { status:'failed' };
}

export function renameWorkspace(id, name) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) return { status:'invalid-name' };
  const result = target(id);
  if (result.status !== 'ready') return result;
  const form = { ...result.form, name:name.trim(), updatedAt:new Date().toISOString() };
  return storage.saveForms(result.snapshot.forms.map(item=>item.id===id?form:item)) ? { status:'saved',form } : { status:'failed' };
}

export function copyWorkspace(id) {
  const snapshot = readFormsWorkspace();
  const result = isExampleForm(id)
    ? { status: snapshot.status, snapshot, form: EXAMPLE_FORMS.find(form => form.id === id) }
    : target(id);
  if (result.status !== 'ready') return result;
  if (!validateSchema(result.form).valid) return { status:'invalid-schema' };
  const form = duplicateSchema(result.form);
  // Never let an unexpected ID collision overwrite another definition or attach old records.
  if (!form || result.snapshot.forms.some(item => item.id === form.id) || Object.hasOwn(result.snapshot.recordsMap,form.id)) return { status:'failed' };
  return storage.saveForms([...result.snapshot.forms,form]) ? { status:'saved',form } : { status:'failed' };
}

export function removeWorkspace(id) {
  const before = target(id);
  if (before.status !== 'ready') return before;
  // Work only from checked snapshots; never re-read through an empty fallback during mutation.
  const remaining = before.snapshot.forms.filter(form=>form.id!==id);
  const records = { ...before.snapshot.recordsMap };
  const hadRecords = Object.hasOwn(records,id);
  delete records[id];
  const definitionSaved = storage.saveForms(remaining);
  const recordsSaved = definitionSaved && (!hadRecords || storage.saveAllRecordsMap(records));
  if (definitionSaved && !recordsSaved) storage.saveForms(before.snapshot.forms); // Best-effort rollback, as before.
  const after = readFormsWorkspace();
  if (recordsSaved && after.status === 'ready'
    && JSON.stringify(after.forms) === JSON.stringify(remaining)
    && JSON.stringify(after.recordsMap) === JSON.stringify(records)) return { status:'saved' };
  // Surface incomplete or unverifiable outcomes rather than promising a multi-key transaction.

  const recoveryRequired = after.status !== 'ready'
    || JSON.stringify(after.forms) !== JSON.stringify(before.snapshot.forms)
    || JSON.stringify(after.recordsMap) !== JSON.stringify(before.snapshot.recordsMap);
  return { status:'failed',recoveryRequired };
}

export function createFromTemplate(templateId) {
  const snapshot = readFormsWorkspace();
  if (snapshot.status !== 'ready') return { status: 'unavailable' };
  const form = instantiateTemplate(templateId);
  if (!form || !validateSchema(form).valid) return { status: 'invalid-schema' };
  if (snapshot.forms.some(item => item.id === form.id) || Object.hasOwn(snapshot.recordsMap, form.id)) return { status: 'failed' };
  return storage.saveForms([...snapshot.forms, form]) ? { status: 'saved', form } : { status: 'failed' };
}
