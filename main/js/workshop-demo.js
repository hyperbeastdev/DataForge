import { snapshotField } from './field-rules.js';
import { canReserializeStoredNumbers, readLocalJson, readRecordSnapshot, saveForm, STORAGE_KEYS, writeRecordSnapshot } from './storage.js';
import { initTheme } from './theme.js';
import { readWorkspace } from './workspace-data.js';

const formId = 'df_demo_workshop_feedback_v1';
const templateId = 'workshop_recording_demo_v1';
const fields = [
  { id: 'session', type: 'select', label: 'Which session did you attend?', options: ['Design', 'Prototyping'], required: true },
  { id: 'usefulness', type: 'rating', label: 'How useful was the session?', min: 1, max: 5, required: true },
  { id: 'suggestion', type: 'textarea', label: 'What would you change next time?', rows: 3, maxLength: 500, required: false }
];

const samples = [
  ['Design', 5, 'The side-by-side examples made the critique easy to follow.'],
  ['Prototyping', 4, 'Start the practice exercise a little earlier.'],
  ['Design', 4, 'Share the design checklist before the session.'],
  ['Prototyping', 5, 'The step-by-step walkthrough helped me test my first prototype.'],
  ['Design', 3, 'Build in a few more minutes for practice.'],
  ['Prototyping', 4, '']
];

function seedRecords(now) {
  const fieldMeta = Object.fromEntries(fields.map(field => [field.id, snapshotField(field)]));
  return samples.map(([session, usefulness, suggestion], index) => {
    const date = new Date(now - (samples.length - index) * 180_000).toISOString();
    return {
      id: formId + '_response_' + (index + 1),
      formId, createdAt: date, updatedAt: date, fieldMeta,
      data: { session, usefulness, suggestion }
    };
  });
}

function isDemoSeed(records) {
  return Array.isArray(records) && records.length === samples.length
    && records.every((record, index) => {
      const [session, usefulness, suggestion] = samples[index];
      return record?.id === formId + '_response_' + (index + 1) && record.formId === formId
        && record.data?.session === session && record.data.usefulness === usefulness && record.data.suggestion === suggestion;
    });
}

export function prepareWorkshopDemo() {
  const workspace = readWorkspace();
  if (!workspace.localWritable) return 'unavailable';
  const existing = workspace.forms.find(form => form.id === formId);
  if (existing) return existing.templateId === templateId ? 'ready' : 'conflict';

  const definitions = readLocalJson(STORAGE_KEYS.FORMS, []);
  if (definitions.status !== 'ready' || !canReserializeStoredNumbers(definitions.raw)) return 'unavailable';

  const records = readRecordSnapshot();
  if (records.status !== 'ready') return 'unavailable';
  const previousSeed = Object.hasOwn(records.value, formId);
  if (previousSeed && !isDemoSeed(records.value[formId])) return 'conflict';

  const now = Date.now();
  const seeded = previousSeed ? records.value[formId] : seedRecords(now);
  if (!previousSeed && writeRecordSnapshot(records, { ...records.value, [formId]: seeded }) !== 'saved') return 'failed';
  const timestamp = new Date(now).toISOString();
  if (saveForm({
    id: formId, templateId, name: 'Workshop Feedback',
    description: 'Tell us how useful your session was and what would make the next workshop better. This takes about 30 seconds.',
    fields: structuredClone(fields), createdAt: timestamp, updatedAt: timestamp
  })) return 'ready';

  // Revert only our sample group if the form could not be saved and the group is unchanged.
  // If the revert is blocked, the same verified samples can be reused on a retry.
  const current = readRecordSnapshot();
  if (current.status === 'ready' && JSON.stringify(current.value[formId]) === JSON.stringify(seeded)) {
    delete current.value[formId];
    writeRecordSnapshot(current, current.value);
  }
  return 'failed';
}

if (typeof document !== 'undefined') {
  initTheme();
  const button = document.getElementById('prepare-workshop-demo');
  const status = document.getElementById('workshop-demo-status');
  const links = document.getElementById('workshop-demo-links');

  button.addEventListener('click', async () => {
    button.disabled = true;
    let result;
    try {
      result = navigator.locks
        ? await navigator.locks.request(formId, prepareWorkshopDemo)
        : prepareWorkshopDemo();
    } catch {
      result = 'failed';
    }
    if (result === 'ready') {
      links.hidden = false;
      for (const link of links.querySelectorAll('[data-demo-route]')) {
        link.href = 'app.html#' + link.dataset.demoRoute + '?id=' + formId;
      }
      status.textContent = 'Workshop Feedback is ready.';
      links.querySelector('a').focus();
      button.hidden = true;
    } else {
      status.textContent = result === 'unavailable'
        ? 'The demo needs readable browser storage. Review local data in Settings or open the demo in a fresh browser profile.'
        : 'The demo could not be prepared. Try again or open it in a fresh browser profile.';
      button.disabled = false;
    }
  });
}
