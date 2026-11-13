import { submittedFields, formName, answerText } from './response-data.js';

export function csvCell(value) {
  let text = value == null ? '' : String(value);
  // Quoting alone does not stop spreadsheet formula evaluation.
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function responseCsv(collection, entries) {
  // Field IDs are scoped to a form. Include form identity in multi-form exports.
  const keys = [];
  const seen = new Set();
  for (const entry of entries) {
    for (const field of submittedFields(entry.record)) {
      const key = JSON.stringify([entry.formId, field.key]);
      if (!seen.has(key)) {
        seen.add(key);
        keys.push({ ...field, key, formId: entry.formId });
      }
    }
  }
  const header = ['Form', 'Form ID', 'Record ID', 'Submitted (ISO)', 'Source',
    ...keys.map(field => formName(collection, field.formId) + ' / ' + field.formId + ' / ' + (field.label || field.id) + ' [' + field.id + ', ' + (field.type || 'unknown') + ', required=' + field.required + '] ' + JSON.stringify(Object.fromEntries(field.extra)))];
  const rows = entries.map(entry => {
    const values = new Map(submittedFields(entry.record).map(field => [JSON.stringify([entry.formId, field.key]), field.value]));
    return [formName(collection, entry.formId), entry.formId, entry.record.id, entry.record.createdAt || '',
      entry.source === 'example' ? 'Fictional example' : 'Added on this device',
      ...keys.map(field => values.has(field.key) ? (values.get(field.key) === undefined ? '' : answerText(values.get(field.key))) : '')];
  });
  return '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
