import test from 'node:test';
import assert from 'node:assert/strict';
import * as storage from '../main/js/storage.js';
import { validateSchema, createDefaultSchema, createDefaultField, BUILTIN_TEMPLATES } from '../main/js/schema.js';
import { validateFieldValue, validateFormData } from '../main/js/validation.js';
import { createNavigation } from '../main/js/navigation.js';

function memory() {
  const data = new Map();
  const failures = new Set();
  globalThis.localStorage = { getItem: key => { if (failures.has('read')) throw Error('read'); return data.get(key) ?? null; },
    setItem: (key, value) => { if (failures.has(key)) throw Error('quota'); data.set(key, value); },
    removeItem: key => { if (failures.has('remove')) throw Error('blocked'); data.delete(key); } };
  return { data, failures };
}
test('record/create/update failures return null and retain prior persisted data', t => {
  t.mock.method(console, 'error', () => {});
  const { data, failures } = memory();
  const form = createDefaultSchema('Existing');
  assert.equal(storage.saveForm(form), true);
  const record = storage.addRecord(form.id, { a: 'old' });
  assert.ok(record);
  const before = data.get(storage.STORAGE_KEYS.RECORDS);
  failures.add(storage.STORAGE_KEYS.RECORDS);
  assert.equal(storage.addRecord(form.id, { a: 'lost' }), null);
  assert.equal(storage.updateRecord(form.id, record.id, { a: 'lost' }), null);
  assert.equal(storage.deleteRecord(form.id, record.id), false);
  assert.equal(data.get(storage.STORAGE_KEYS.RECORDS), before);
  assert.equal(storage.deleteForm(form.id), false);
  assert.ok(storage.getFormById(form.id));
  failures.clear();
  assert.equal(storage.updateRecord(form.id, record.id, { a: 'new' }).data.a, 'new');
  assert.equal(storage.deleteForm(form.id), true);
  assert.equal(storage.getRecords(form.id).length, 0);
});
test('blocked reads, malformed JSON and settings/reset failures are honest and non-destructive', t => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(console, 'warn', () => {});
  const { data, failures } = memory();
  data.set(storage.STORAGE_KEYS.FORMS, '{broken');
  assert.equal(storage.saveForm(createDefaultSchema('New')), false);
  assert.equal(data.get(storage.STORAGE_KEYS.FORMS), '{broken');
  failures.add('read');
  assert.deepEqual(storage.getForms(), []);
  assert.equal(storage.saveForm(createDefaultSchema('New')), false);
  failures.clear(); failures.add(storage.STORAGE_KEYS.SETTINGS);
  assert.equal(storage.saveSettings({ theme: 'dark' }), null);
  failures.add('remove');
  assert.equal(storage.clearAllData(), false);
});
const field = (type, extra = {}) => ({ id: 'f_test', label: 'Test', type, ...extra });
test('all eight field types and existing template schemas remain supported', () => {
  for (const template of BUILTIN_TEMPLATES) assert.equal(validateSchema({ name: template.name, fields: template.fields }).valid, true);
  for (const [type, value] of [['text', 'hello'], ['textarea', 'hello'], ['email', 'a@example.com'],
    ['number', '1.5'], ['date', '2024-02-29'], ['select', 'A'], ['radio', 'A'], ['rating', 5]]) {
    assert.equal(validateFieldValue(field(type, { options: ['A'] }), value).valid, true, type);
  }
});
test('invalid numbers, steps, dates, options and answer types are rejected', () => {
  for (const value of ['Infinity', 'NaN', '0x10', {}, [], true]) assert.equal(validateFieldValue(field('number'), value).valid, false);
  assert.equal(validateFieldValue(field('number', { min: 0.1, step: 0.2 }), '0.3').valid, true);
  assert.equal(validateFieldValue(field('number', { step: 1 }), '1.5').valid, false);
  for (const value of ['2026-02-31', '2025-02-29', '03/01/2026']) assert.equal(validateFieldValue(field('date'), value).valid, false);
  assert.equal(validateFieldValue(field('date', { min: '2026-01-01' }), '2025-01-01').valid, false);
  assert.equal(validateFieldValue(field('text', { required: true }), '   ').valid, false);
  assert.equal(validateFieldValue(field('text', { maxLength: 3 }), '  ab').valid, false);
  assert.equal(validateFieldValue(field('select', { options: ['A'] }), 'B').valid, false);
});
test('schema validation rejects malformed/duplicate IDs, options and constraints without throwing', () => {
  for (const fields of [[null], [field('unknown')], [field('text'), field('text')],
    [field('text', { id: '__proto__' })], [field('text', { id: 'a" onclick="' })],
    [field('number', { min: 10, max: 2 })], [field('number', { step: 0 })],
    [field('select', { options: ['A', 'A'] })]]) assert.equal(validateSchema({ name: 'Test', fields }).valid, false);
  const schema = createDefaultSchema('Form', '', [createDefaultField('text')]);
  assert.equal(validateFormData(schema, { unknown: 'answer' }).isValid, false);
  assert.equal(validateFormData(schema, null).isValid, false);
});
test('navigation cancel preserves identity/draft; same destination never reloads; accepted form switches commit once', async () => {
  let allow = false, commits = 0, restored;
  const navigate = createNavigation({ parse: key => ({ key, route: key.startsWith('builder') ? 'builder' : key }),
    dirty: () => true, confirm: async () => allow,
    commit: () => commits++, restore: x => { restored = x.key; } });
  await navigate('builder/A');
  assert.equal(await navigate('builder/B'), false);
  assert.equal(restored, 'builder/A'); assert.equal(commits, 1);
  await navigate('builder/A'); assert.equal(commits, 1);
  allow = true; await navigate('builder/B'); assert.equal(commits, 2);
  await navigate('forms'); assert.equal(commits, 3);
});
test('rapid navigation during confirmation cannot commit a later destination', async () => {
  let answer, current;
  const navigate = createNavigation({ parse: key => ({ key, route: 'builder' }), dirty: () => true,
    confirm: () => new Promise(resolve => { answer = resolve; }), commit: x => { current = x.key; }, restore: () => {} });
  await navigate('A'); const pending = navigate('B');
  assert.equal(await navigate('C'), false);
  assert.equal(current, 'A'); answer(false); await pending; assert.equal(current, 'A');
});

test('missing builder ID does not select another form or create data', async () => {
  const { data } = memory();
  storage.saveForm(createDefaultSchema('Existing'));
  const before = data.get(storage.STORAGE_KEYS.FORMS);
  const { loadFormIntoBuilder, saveCurrentForm } = await import('../main/js/builder.js');
  loadFormIntoBuilder('missing');
  assert.equal(saveCurrentForm(), false);
  loadFormIntoBuilder(null);
  assert.equal(saveCurrentForm(), false);
  assert.equal(data.get(storage.STORAGE_KEYS.FORMS), before);
});
