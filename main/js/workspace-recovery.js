import { reservedExampleId } from './example-data.js';
import { readLocalJson, readRecordSnapshot, canReserializeStoredNumbers, STORAGE_KEYS } from './storage.js';
import { readableLocalForms, isLocalRecordGroupId, isStoredRecordObject } from './workspace-data.js';

export function assessWorkspaceRecovery() {
  const definitions = readLocalJson(STORAGE_KEYS.FORMS, []);
  const responses = readRecordSnapshot();
  if (definitions.status === 'unavailable' || responses.status === 'unavailable') {
    return { status: 'unavailable' };
  }

  const repairs = [];
  const messages = [];
  const definitionsReadable = definitions.status === 'ready' && Array.isArray(definitions.value);
  const forms = definitionsReadable ? readableLocalForms(definitions.value) : [];
  if (!definitionsReadable || forms.length !== definitions.value.length) {
    repairs.push({ key: STORAGE_KEYS.FORMS, raw: definitions.raw, replacement: JSON.stringify(forms) });
    messages.push(definitionsReadable
      ? 'Keep ' + forms.length + ' readable local form definitions. Move invalid or conflicting definitions into the recovery backup.'
      : 'Move the unreadable local form collection into the recovery backup.');
  }

  const entries = responses.status === 'ready' ? Object.entries(responses.value) : [];
  const keptGroups = Object.fromEntries(entries
    .filter(([id, records]) => isLocalRecordGroupId(id) && Array.isArray(records))
    .map(([id, records]) => [id, records.filter(record => isStoredRecordObject(record) && !reservedExampleId(record.id))]));
  const changedGroups = entries.some(([id, records]) =>
    !Object.hasOwn(keptGroups, id) || keptGroups[id].length !== records.length);
  if (responses.status !== 'ready' || changedGroups) {
    repairs.push({ key: STORAGE_KEYS.RECORDS, raw: responses.raw, replacement: JSON.stringify(keptGroups) });
    messages.push(responses.status === 'ready'
      ? 'Keep readable local response groups and move unreadable or conflicting entries into the recovery backup.'
      : 'Move the unreadable local response collection into the recovery backup.');
  }

  if (!repairs.length) return { status: 'healthy' };
  // A valid JSON document that cannot be safely reserialized stays intact.
  const unsafe = repairs.some(({ key, raw }) => {
    const source = key === STORAGE_KEYS.FORMS ? definitions : responses;
    return source.status === 'ready' && !canReserializeStoredNumbers(raw);
  });
  return { status: unsafe ? 'unsafe' : 'ready', repairs, messages };
}
