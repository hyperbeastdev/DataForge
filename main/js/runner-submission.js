// Submission boundary: shared validation and the existing acknowledged local write.
// It does not clear answers, render success, or change record/storage formats.
import { validateFormData } from './validation.js';
import { addRecord } from './storage.js';

export function submitLocalResponse(form, answers) {
  const validation = validateFormData(form, answers);
  if (!validation.isValid) return { status: 'invalid', validation };
  const fieldMeta = Object.fromEntries(form.fields.map(field => [field.id, {
    label: field.label, type: field.type, required: !!field.required
  }]));
  const record = addRecord(form.id, answers, fieldMeta);
  return record ? { status: 'saved', record } : { status: 'failed' };
}

export function runnerComposition(form) {
  const description = form.description?.trim() || '';
  return description.length > 240 || description.split('\n').length >= 4 ? 'spacious' : 'compact';
}
