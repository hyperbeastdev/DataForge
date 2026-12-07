import { readLocalJson, readRecordSnapshot, STORAGE_KEYS } from './storage.js';
import { EXAMPLE_FORMS, EXAMPLE_RECORDS, reservedExampleId } from './example-data.js';
import { safeId } from './field-rules.js';

export function readableLocalForms(definitions) {
  const counts = new Map();
  for (const form of definitions) if (form?.id) counts.set(form.id, (counts.get(form.id) ?? 0) + 1);
  return definitions.filter(form =>
    safeId(form?.id) && !reservedExampleId(form.id) && counts.get(form.id) === 1
    && typeof form.name === 'string' && (form.description == null || typeof form.description === 'string'));
}

export function isLocalRecordGroupId(id) {
  return !!id.trim() && (!reservedExampleId(id) || Object.hasOwn(EXAMPLE_RECORDS, id));
}

export function isStoredRecordObject(record) {
  return record !== null && typeof record === 'object' && !Array.isArray(record);
}

// Read-through composition. Bundled examples never enter a local write snapshot.
export function readWorkspace() {
  const definitions = readLocalJson(STORAGE_KEYS.FORMS, []);
  const submissions = readRecordSnapshot();
  const issues = [];
  const forms = [...EXAMPLE_FORMS];
  const recordsMap = Object.assign(Object.create(null), EXAMPLE_RECORDS);
  if (definitions.status === 'ready' && Array.isArray(definitions.value)) {
    const readable = readableLocalForms(definitions.value);
    if (readable.length !== definitions.value.length) {
      issues.push('Some local form definitions are invalid or have conflicting IDs.');
    }
    for (const form of readable) forms.push(form);
  } else issues.push('Local forms could not be read. Built-in examples are available.');
  const localFormsStatus = definitions.status !== 'ready' ? definitions.status
    : issues.length ? 'partial' : 'ready';
  const responseIssueStart = issues.length;
  if (submissions.status === 'ready') {
    for (const [id, records] of Object.entries(submissions.value)) {
      if (!isLocalRecordGroupId(id)) {
        issues.push('A local record group has a conflicting or invalid form ID.');
        continue;
      }
      if (!Array.isArray(records)) {
        issues.push('Some local response groups are unreadable.');
        if (!Object.hasOwn(EXAMPLE_RECORDS, id)) recordsMap[id] = records;
        continue;
      }
      if (records.some(record => !isStoredRecordObject(record))) issues.push('Some local responses are unreadable.');
      const local = records.filter(record => !reservedExampleId(record?.id));
      if (local.length !== records.length) issues.push('Local records with reserved example IDs were excluded.');
      recordsMap[id] = [...(Object.hasOwn(EXAMPLE_RECORDS, id) ? EXAMPLE_RECORDS[id] : []), ...local];
    }
  } else issues.push('Local responses could not be read. Built-in examples are available.');
  return {
    forms, recordsMap, issues: [...new Set(issues)],
    localFormsStatus,
    localRecordsStatus: submissions.status === 'ready' && issues.length > responseIssueStart ? 'partial' : submissions.status,
    localWritable: issues.length === 0
  };
}

export function getWorkspaceForm(id) {
  return readWorkspace().forms.find(form => form.id === id) ?? null;
}
