import { submittedFields } from './response-data.js';
import { calendarDate } from './field-rules.js';
import { validateFieldValue } from './validation.js';

const empty = value => value == null || (typeof value === 'string' && !value.trim());
const numerical = type => type === 'number' || type === 'rating';

export function selectInsightEntries(collection, { formId = null, source = 'all', from = '', to = '' } = {}) {
  if ((from && !calendarDate(from)) || (to && !calendarDate(to)) || (from && to && from > to)) {
    return { status: 'invalid-range', entries: [] };
  }
  const groups = formId ? [collection.groups.get(formId)] : [...collection.groups.values()];
  const readable = groups.flatMap(group => group?.entries ?? []);
  const entries = readable.filter(entry => {
    if (source !== 'all' && entry.source !== source) return false;
    if (!from && !to) return true;
    const time = Date.parse(entry.record.createdAt);
    if (!Number.isFinite(time)) return false;
    const day = new Date(time).toISOString().slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  });
  return {
    status: 'ready', entries,
    invalid: groups.reduce((sum, group) => sum + (group?.invalid ?? 0), 0),
    malformed: groups.filter(group => group?.status === 'malformed').length
  };
}

export function responseActivity(entries) {
  const times = entries.map(entry => Date.parse(entry.record.createdAt)).filter(Number.isFinite);
  if (!times.length) return { values: [], from: null, to: null, unavailable: entries.length };
  const day = 86400000;
  const first = Math.floor(Math.min(...times) / day);
  const last = Math.floor(Math.max(...times) / day);
  const bucketDays = Math.max(1, Math.ceil((last - first + 1) / 14));
  const buckets = Array.from({ length: Math.ceil((last - first + 1) / bucketDays) }, (_, index) => {
    const start = new Date((first + index * bucketDays) * day).toISOString().slice(0, 10);
    const end = new Date(Math.min(last, first + (index + 1) * bucketDays - 1) * day).toISOString().slice(0, 10);
    return { label: start === end ? start : start + ' – ' + end, from: start, to: end, count: 0 };
  });
  for (const time of times) buckets[Math.floor((Math.floor(time / day) - first) / bucketDays)].count++;
  return {
    values: buckets, from: new Date(first * day).toISOString().slice(0, 10),
    to: new Date(last * day).toISOString().slice(0, 10), unavailable: entries.length - times.length
  };
}

export function summarizeQuestions(entries) {
  const groups = new Map();
  for (const { record } of entries) {
    for (const field of submittedFields(record)) {
      if (!groups.has(field.key)) groups.set(field.key, { ...field, values: [] });
      groups.get(field.key).values.push(field.value);
    }
  }
  return [...groups.values()].map(field => {
    const rules = { ...Object.fromEntries(field.extra), id: field.id, label: field.label || field.id, type: field.type, required: false };
    let missing = 0;
    let invalid = 0;
    const valid = [];
    for (const value of field.values) {
      if (empty(value)) { missing++; continue; }
      // Legacy choice metadata may omit its original options. Preserve observed categories.
      const legacyChoice = ['select', 'radio'].includes(field.type) && !Array.isArray(rules.options);
      const validationRules = field.type === 'rating' && (rules.min == null || rules.max == null)
        ? { ...rules, type: 'number', step: 1 } : rules;
      if (!field.type || (legacyChoice ? typeof value !== 'string' : !validateFieldValue(validationRules, value).valid)) {
        invalid++; continue;
      }
      valid.push(numerical(field.type) ? Number(value) : value);
    }
    const distribution = new Map();
    if (['select', 'radio', 'rating'].includes(field.type)) {
      for (const value of valid) distribution.set(String(value), (distribution.get(String(value)) ?? 0) + 1);
    }
    const sum = numerical(field.type) && valid.length ? valid.reduce((total, number) => total + number, 0) : null;
    const finiteSum = sum !== null && Number.isFinite(sum) ? sum : null;
    return {
      id: field.id, key: field.key, label: field.label || 'Field ' + field.id, type: field.type,
      rules, count: valid.length, missing, invalid, absent: entries.length - field.values.length,
      sum: finiteSum, average: finiteSum === null ? null : finiteSum / valid.length,
      min: numerical(field.type) && valid.length ? Math.min(...valid) : null,
      max: numerical(field.type) && valid.length ? Math.max(...valid) : null,
      distribution: [...distribution].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, undefined, { numeric: true }))
    };
  });
}
