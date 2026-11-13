import { readWorkspace } from './workspace-data.js';
import { isExampleRecord } from './example-data.js';
import { STORAGE_KEYS, readLocalJson, readRecordSnapshot, writeRecordSnapshot } from './storage.js';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const responseId = value => typeof value === 'string' && value.trim() !== ''
  && new URLSearchParams({ id: value }).get('id') === value;
const dateValue = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) ? Date.parse(value) : NaN;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
const collation = new Intl.Collator(undefined, { numeric: true });

function recordIsReadable(record, formId) {
  return object(record) && responseId(record.id) && object(record.data)
    && (record.formId == null || record.formId === formId);
}

function inspectGroup(records, formId) {
  if (!Array.isArray(records)) return { status: 'malformed', entries: [], invalid: 0 };
  const counts = new Map();
  for (const record of records) {
    if (responseId(record?.id)) counts.set(record.id, (counts.get(record.id) ?? 0) + 1);
  }
  const entries = records.flatMap(record =>
    recordIsReadable(record, formId) && counts.get(record.id) === 1 ? [{ formId, record }] : []);
  return { status: 'ready', entries, invalid: records.length - entries.length };
}

export function readResponses() {
  const snapshot = readRecordSnapshot();
  const definitions = readLocalJson(STORAGE_KEYS.FORMS, []);
  return inspectResponses(snapshot, definitions);
}

function inspectResponses(snapshot, definitions) {
  const forms = new Map();
  const duplicates = new Set();
  let formsStatus = definitions.status;
  if (definitions.status === 'ready') {
    if (!Array.isArray(definitions.value)) {
      formsStatus = 'malformed';
    } else {
      for (const form of definitions.value) {
        if (!responseId(form?.id) || typeof form.name !== 'string') {
          formsStatus = 'partial';
        } else if (forms.has(form.id) || duplicates.has(form.id)) {
          formsStatus = 'partial';
          duplicates.add(form.id);
          forms.delete(form.id);
        } else {
          forms.set(form.id, form.name.trim() || 'Untitled form');
        }
      }
    }
  }
  const groups = new Map();
  if (snapshot.status === 'ready') {
    for (const [formId, records] of Object.entries(snapshot.value)) {
      const group = responseId(formId) ? inspectGroup(records, formId)
        : { status: 'malformed', entries: [], invalid: 0 };
      groups.set(formId, group);
    }
  }
  return { status: snapshot.status, formsStatus, forms, groups };
}

export function readWorkspaceResponses() {
  const workspace = readWorkspace();
  const collection = inspectResponses(
    { status: 'ready', value: workspace.recordsMap },
    { status: 'ready', value: workspace.forms }
  );
  for (const group of collection.groups.values()) {
    for (const entry of group.entries) entry.source = isExampleRecord(entry.formId, entry.record.id) ? 'example' : 'local';
  }
  return { ...collection, formsStatus: workspace.localFormsStatus, issues: workspace.issues, localRecordsStatus: workspace.localRecordsStatus };
}

export function removeResponse(entry) {
  if (isExampleRecord(entry.formId, entry.record.id)) return 'protected';
  const snapshot = readRecordSnapshot();
  if (snapshot.status !== 'ready') return snapshot.status;
  const { formId, record } = entry;
  const map = snapshot.value;
  if (!Object.hasOwn(map, formId)) return 'missing';
  const group = inspectGroup(map[formId], formId);
  if (group.status !== 'ready') return group.status;
  const current = group.entries.find(item => item.record.id === record.id)?.record;
  if (!current) return map[formId].some(item => item?.id === record.id) ? 'conflict' : 'missing';
  // A changed record must be reviewed again, even when its ID is unchanged.
  if (JSON.stringify(current) !== JSON.stringify(record)) return 'conflict';
  const next = { ...map, [formId]: map[formId].filter(item => item !== current) };
  return writeRecordSnapshot(snapshot, next);
}

export function formName(collection, formId) {
  return collection.forms.get(formId)
    ?? (collection.formsStatus === 'ready' ? 'Missing form' : 'Form name unavailable');
}

export function responseTime(value) {
  const time = dateValue(value);
  return Number.isFinite(time) ? dateFormat.format(time) : 'Timestamp unavailable';
}

export function answerText(value) {
  if (value === undefined) return 'No stored value';
  if (value === null) return 'Null';
  if (value === '') return 'Empty text';
  if (Array.isArray(value) && value.length === 0) return 'Empty list';
  if (typeof value === 'string') return value;
  return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
}

export function submittedFields(record) {
  const meta = object(record.fieldMeta) ? record.fieldMeta : {};
  return [...new Set([...Object.keys(meta), ...Object.keys(record.data)])].map(id => {
    const snapshot = Object.hasOwn(meta, id) && object(meta[id]) ? meta[id] : {};
    const label = typeof snapshot.label === 'string' && snapshot.label.trim() ? snapshot.label : '';
    const type = typeof snapshot.type === 'string' && snapshot.type.trim() ? snapshot.type : '';
    const required = typeof snapshot.required === 'boolean' ? snapshot.required : null;
    const extra = Object.entries(snapshot).filter(([name]) => !['label', 'type', 'required'].includes(name));
    return {
      id, label, type, required,
      key: JSON.stringify([id, label, type, required, extra]),
      value: Object.hasOwn(record.data, id) ? record.data[id] : undefined,
      extra
    };
  });
}

export function responseResults(collection, { formId, query, sort, page, pageSize, source = 'all' }) {
  const groups = formId === null ? [...collection.groups.values()] : [collection.groups.get(formId)];
  const entries = groups.flatMap(group => group?.entries ?? []).filter(entry => source === 'all' || entry.source === source);
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = entries.filter(({ formId: id, record }) => {
    if (!terms.length) return true;
    const search = [formName(collection, id), id, record.id, record.createdAt, responseTime(record.createdAt),
      ...submittedFields(record).flatMap(field => [field.id, field.label, field.value === undefined ? '' : answerText(field.value)])]
      .join(' ').toLocaleLowerCase();
    return terms.every(term => search.includes(term));
  });
  matches.sort((a, b) => {
    if (sort === 'form') {
      const byName = collation.compare(formName(collection, a.formId), formName(collection, b.formId));
      if (byName) return byName;
    }
    const first = dateValue(a.record.createdAt);
    const second = dateValue(b.record.createdAt);
    if (Number.isNaN(first) !== Number.isNaN(second)) return Number.isNaN(first) ? 1 : -1;
    return (sort === 'oldest' ? first - second : second - first)
      || collation.compare(a.formId, b.formId) || collation.compare(a.record.id, b.record.id);
  });
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.max(1, Math.min(page, pages));
  const start = (currentPage - 1) * pageSize;
  return {
    total: entries.length, count: matches.length, page: currentPage, pages,
    rows: matches.slice(start, start + pageSize), matches,
    columns: formId === null ? [] : questionColumns(entries),
    invalid: groups.reduce((sum, group) => sum + (group?.invalid ?? 0), 0),
    malformed: groups.filter(group => group?.status === 'malformed').length
  };
}

// Only the exact identity and submitted metadata can share a column.
export function questionColumns(rows) {
  const columns = new Map();
  for (const { record } of rows) {
    for (const field of submittedFields(record)) {
      if (!columns.has(field.key)) columns.set(field.key, field);
    }
  }
  return [...columns.values()];
}
