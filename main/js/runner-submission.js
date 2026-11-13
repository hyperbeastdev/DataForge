import { snapshotField } from './field-rules.js';
// Submission boundary: shared validation and the existing acknowledged local write.
// It does not clear answers, render success, or change record/storage formats.
import { validateFormData } from './validation.js';
import { addRecord } from './storage.js';

export function submitLocalResponse(form, answers) {
  const validation = validateFormData(form, answers);
  if (!validation.isValid) return { status: 'invalid', validation };
  const fieldMeta = Object.fromEntries(form.fields.map(field => [field.id, snapshotField(field)]));
  const record = addRecord(form.id, answers, fieldMeta);
  return record ? { status: 'saved', record } : { status: 'failed' };
}

export function runnerComposition(form) {
  return form.description?.trim() ? 'spacious' : 'compact';
}
