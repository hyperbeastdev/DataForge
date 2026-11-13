const types = ['text', 'textarea', 'number', 'email', 'date', 'select', 'radio', 'rating'];
export const safeId = value => typeof value === 'string' && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(value)
  && !['__proto__', 'constructor', 'prototype'].includes(value);
export const present = value => value !== undefined && value !== null && value !== '';
export function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function fieldErrors(field) {
  if (!field || typeof field !== 'object' || Array.isArray(field)) return ['Invalid field.'];
  const errors = [];
  if (!safeId(field.id)) errors.push('Invalid field identifier.');
  if (typeof field.label !== 'string' || !field.label.trim()) errors.push('Field label is required.');
  if (!types.includes(field.type)) errors.push('Unsupported field type.');
  if (present(field.required) && typeof field.required !== 'boolean') errors.push('Required must be boolean.');
  for (const key of ['min', 'max']) {
    if (!present(field[key])) continue;
    if (field.type === 'date' ? !calendarDate(field[key]) : !(['string', 'number'].includes(typeof field[key]) && Number.isFinite(Number(field[key])))) errors.push(`Invalid ${key}.`);
  }
  if (present(field.min) && present(field.max) && (field.type === 'date'
    ? field.min > field.max : Number(field.min) > Number(field.max))) errors.push('Minimum exceeds maximum.');
  if (present(field.step) && field.step !== 'any' && !(['string', 'number'].includes(typeof field.step) && Number.isFinite(Number(field.step)) && Number(field.step) > 0)) errors.push('Invalid step.');
  if (present(field.maxLength) && (!Number.isInteger(field.maxLength) || field.maxLength < 0)) errors.push('Invalid maximum length.');
  if (['select', 'radio'].includes(field.type) && (!Array.isArray(field.options) || !field.options.length
    || field.options.some(x => typeof x !== 'string' || !x.trim()) || new Set(field.options).size !== field.options.length)) errors.push('Options must be distinct non-empty strings.');
  if (present(field.rows) && (!Number.isInteger(field.rows) || field.rows < 1 || field.rows > 100)) errors.push('Invalid row count.');
  if (field.type === 'rating' && [field.min ?? 1, field.max ?? 5].some(x => !Number.isInteger(Number(x)) || Number(x) < 1 || Number(x) > 100)) errors.push('Invalid rating bounds.');
  return errors;
}

// Capture submitted rules so later edits cannot change the meaning of an answer.
export function snapshotField(field) {
  const snapshot = { label: field.label, type: field.type, required: !!field.required };
  for (const key of ['min', 'max', 'step', 'options', 'maxLength']) {
    if (field[key] !== undefined) snapshot[key] = structuredClone(field[key]);
  }
  return snapshot;
}
