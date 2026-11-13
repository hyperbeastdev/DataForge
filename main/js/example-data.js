import { snapshotField } from './field-rules.js';
import { TEMPLATE_CATALOG } from './template-catalog.js';

export const EXAMPLE_VERSION = 1;
const createdAt = '2026-10-17T09:00:00.000Z';
const updatedAt = '2026-11-13T12:00:00.000Z';
const givenNames = ['Avery', 'Sam', 'Jordan', 'Morgan', 'Taylor', 'Casey', 'Riley', 'Alex'];
const familyNames = ['Lee', 'Patel', 'Chen', 'Singh', 'Shah'];
const comments = [
  'Clear information and a comfortable space.',
  'An earlier reminder would help with planning.',
  'The session was useful. More practical examples would be welcome.',
  'Step-free access would be helpful.',
  'Thank you for the clear instructions.',
  'A quieter space would improve the experience.',
  'The timing worked well for me.',
  ''
];
const deepFreeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

// A stable integer hash gives repeatable variation without using the visitor's clock or randomness.
function sampleUnit(key) {
  let hash = 2166136261;
  for (const letter of key) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function answer(field, index, templateIndex) {
  const unit = sampleUnit(templateIndex + ':' + field.id + ':' + index);
  const pick = Math.floor(unit * 10);
  if (field.id === 'name') return givenNames[index % 8] + ' ' + familyNames[Math.floor(index / 8)];
  if (field.type === 'email') return 'participant' + (index + 1) + '@example.com';
  if (field.id === 'registration') return 'DEMO-' + String(index + 1).padStart(3, '0');
  if (field.type === 'date') return '2026-' + (index % 28 < 15 ? '10-' + (17 + index % 28) : '11-' + String(index % 28 - 14).padStart(2, '0'));
  if (field.type === 'select' || field.type === 'radio') return field.options[Math.floor(Math.pow(unit, 1.4) * field.options.length)];
  if (field.type === 'rating') return [4, 5, 3, 4, 5, 4, 2, 5, 3, 1][pick];
  if (field.type === 'number') {
    if (field.id === 'amount') return [80, 150, 260, 45, 500, 120, 350, 65, 210, 95][pick];
    if (field.id === 'minutes') return [30, 60, 90, 120, 45, 75, 150, 180, 60, 90][pick];
    if (field.max === 12 && field.step === 0.5) return [1, 1.5, 2, 2.5, 3, 1, 0.5, 2, 4, 1.5][pick];
    return [2, 4, 6, 3, 8, 4, 2, 6, 5, 3][pick];
  }
  if (field.type === 'textarea') return comments[index % comments.length];
  if (field.id === 'topic') return ['Layout practice', 'Weekly revision', 'Worked examples', 'Practice exercises'][index % 4];
  return ['Lunch on campus', 'Bus journey', 'Course materials', 'Weekly supplies'][index % 4];
}

export const EXAMPLE_FORMS = deepFreeze(TEMPLATE_CATALOG.map(template => ({
  id: 'df_example_v1_' + template.id.slice('template_'.length),
  templateId: template.id,
  name: template.name,
  description: template.description,
  fields: structuredClone(template.fields),
  createdAt, updatedAt
})));

export const EXAMPLE_RECORDS = deepFreeze(Object.fromEntries(EXAMPLE_FORMS.map((form, templateIndex) => [
  form.id, Array.from({ length: 40 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 9, 17 + Math.floor(sampleUnit(templateIndex + ':submitted:' + index) * 28), 9 + index % 8, (index * 11) % 60)).toISOString();
    return {
      id: 'df_sample_v1_' + templateIndex + '_' + String(index + 1).padStart(2, '0'),
      formId: form.id, createdAt: date, updatedAt: date,
      data: Object.fromEntries(form.fields.map(field => [field.id, answer(field, index, templateIndex)])),
      fieldMeta: Object.fromEntries(form.fields.map(field => [field.id, snapshotField(field)]))
    };
  })
])));

export const isExampleForm = id => EXAMPLE_FORMS.some(form => form.id === id);
export const isExampleRecord = (formId, id) => Object.hasOwn(EXAMPLE_RECORDS, formId) && EXAMPLE_RECORDS[formId].some(record => record.id === id);
export const reservedExampleId = id => typeof id === 'string' && /^(df_example_|df_sample_)/.test(id);
