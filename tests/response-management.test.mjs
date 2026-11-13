import test from 'node:test';
import assert from 'node:assert/strict';
import { addRecord, STORAGE_KEYS } from '../main/js/storage.js';
import { parseDestination } from '../main/js/app.js';
import {
  readResponses, removeResponse, formName, submittedFields, answerText, responseTime, responseResults
} from '../main/js/response-data.js';

const { FORMS, RECORDS } = STORAGE_KEYS;
const record = (id, data = { x: 'Original' }, extra = {}) => ({
  id, formId: 'a', createdAt: '2026-11-13T10:00:00.000Z', data, ...extra
});
const options = { formId: null, query: '', sort: 'newest', page: 1, pageSize: 2 };

function setup(t, map = { a: [record('rec_a')] }, forms = [{ id: 'a', name: 'Current title' }]) {
  const bytes = new Map([[FORMS, JSON.stringify(forms)], [RECORDS, JSON.stringify(map)]]);
  const storage = {
    getItem: key => bytes.get(key) ?? null,
    setItem: (key, value) => bytes.set(key, value)
  };
  globalThis.localStorage = storage;
  t.after(() => delete globalThis.localStorage);
  return { bytes, storage };
}

test('response routes use the full encoded form and record identity', () => {
  assert.deepEqual(parseDestination('#responses?id=a%26b&record=r%2F1'), {
    route: 'responses', id: 'a&b', recordId: 'r/1', key: '#responses?id=a%26b&record=r%2F1'
  });
  assert.equal(parseDestination('#builder?id=a&record=r').key, '#builder?id=a');
  assert.equal(parseDestination('#responses?record=r').key, '#responses');
});

test('checked collection reads distinguish absent, malformed and unavailable storage without writes', t => {
  const { bytes, storage } = setup(t);
  bytes.delete(RECORDS);
  assert.equal(readResponses().status, 'ready');
  assert.equal(responseResults(readResponses(), options).total, 0);
  for (const raw of ['', '{bad', '[]', 'null', 'false']) {
    bytes.set(RECORDS, raw);
    assert.equal(readResponses().status, 'malformed');
    assert.equal(bytes.get(RECORDS), raw);
  }
  storage.getItem = () => { throw Error('blocked'); };
  assert.equal(readResponses().status, 'unavailable');
});

test('missing forms, unavailable names, malformed groups and ambiguous records stay distinguishable', t => {
  const { bytes } = setup(t, {
    a: [record('dup'), record('dup'), null, record('mismatch', {}, { formId: 'other' }), record('ok')],
    orphan: [record('old', { x: 1 }, { formId: undefined })],
    broken: { data: 'invalid group' },
    ['__proto__']: [record('own', {}, { formId: '__proto__' })]
  });
  const before = bytes.get(RECORDS);
  let collection = readResponses();
  assert.equal(formName(collection, 'orphan'), 'Missing form');
  assert.deepEqual(collection.groups.get('a').entries.map(x => x.record.id), ['ok']);
  assert.equal(collection.groups.get('a').invalid, 4);
  assert.equal(collection.groups.get('broken').status, 'malformed');
  assert.equal(collection.groups.get('__proto__').entries[0].record.id, 'own');
  bytes.set(FORMS, '[{"id":"a","name":"one"},{"id":"a","name":"two"}]');
  collection = readResponses();
  assert.equal(collection.formsStatus, 'partial');
  assert.equal(formName(collection, 'a'), 'Form name unavailable');
  bytes.set(FORMS, '{invalid');
  assert.equal(readResponses().formsStatus, 'malformed');
  assert.equal(readResponses().groups.get('a').entries.length, 1);
  assert.equal(bytes.get(RECORDS), before);
});

test('submitted fields distinguish changed labels, missing metadata and distinct empty values', t => {
  const older = record('old', { x: '', y: null, z: false, n: 0, empty: [], removed: ['a', 'b'] }, {
    fieldMeta: { x: { label: 'Original label', type: 'text', required: true, unit: 'cm' }, missing: { label: 'Missing value' } }
  });
  const newer = record('new', { x: 'new' }, { fieldMeta: { x: { label: 'Renamed label', type: 'text', required: true } } });
  const legacy = record('legacy', { x: 'legacy' }, { createdAt: 'not a timestamp' });
  const { bytes } = setup(t, { a: [older, newer, legacy] }, [{ id: 'a', name: 'Form', fields: [{ id: 'x', label: 'Current label' }] }]);
  const before = bytes.get(RECORDS);
  const fields = submittedFields(older);
  assert.deepEqual(fields.map(field => [field.id, answerText(field.value)]), [
    ['x', 'Empty text'], ['missing', 'No stored value'], ['y', 'Null'], ['z', 'false'], ['n', '0'],
    ['empty', 'Empty list'], ['removed', '[\n  "a",\n  "b"\n]']
  ]);
  assert.deepEqual(fields[0].extra, [['unit', 'cm']]);
  assert.equal(submittedFields(legacy)[0].label, '');
  assert.equal(responseTime(legacy.createdAt), 'Timestamp unavailable');
  const result = responseResults(readResponses(), { ...options, formId: 'a', page: 2 });
  assert.deepEqual(result.columns.filter(field => field.id === 'x').map(field => field.label),
    ['Original label', 'Renamed label', '']);
  assert.equal(bytes.get(RECORDS), before);
});

test('form scope, term search, sort and page clamping use readable records only', t => {
  setup(t, { a: [
    record('older', { x: 'Harbor North' }),
    record('newer', { x: 'Harbor South' }, { createdAt: '2026-11-14T10:00:00.000Z' }),
    record('unknown', {}, { createdAt: null })
  ], b: [record('other', { x: 'North' }, { formId: 'b' })] }, [{ id: 'a', name: 'Zoology' }, { id: 'b', name: 'Archive' }]);
  const collection = readResponses();
  const query = changes => responseResults(collection, { ...options, ...changes });
  assert.deepEqual(query({ query: 'north harbor' }).rows.map(x => x.record.id), ['older']);
  assert.equal(query({ query: 'zoology' }).count, 3);
  assert.equal(query({ formId: 'b', query: 'Harbor' }).count, 0);
  assert.equal(query({ sort: 'form' }).rows[0].record.id, 'other');
  assert.deepEqual(query({ formId: 'a', sort: 'oldest' }).rows.map(x => x.record.id), ['older', 'newer']);
  assert.deepEqual(query({ formId: 'a', page: 999 }).rows.map(x => x.record.id), ['unknown']);
  assert.equal(query({ formId: 'a', page: 999 }).page, 2);
});

test('deleting one confirmed record preserves other groups, corrupt rows and definitions', t => {
  const map = { a: [record('rec_a'), record('retained'), null], b: [record('rec_a', { x: 'other' }, { formId: 'b' })],
    malformed: { untouched: true } };
  const { bytes } = setup(t, map);
  const entry = readResponses().groups.get('a').entries[0];
  const formsBefore = bytes.get(FORMS);
  assert.equal(removeResponse(entry), 'saved');
  assert.deepEqual(JSON.parse(bytes.get(RECORDS)), { ...map, a: map.a.slice(1) });
  assert.equal(bytes.get(FORMS), formsBefore);
  assert.equal(removeResponse(entry), 'missing');
});

test('delete write failures retain bytes, and retry can remove only the intended record', t => {
  const { bytes, storage } = setup(t);
  const entry = readResponses().groups.get('a').entries[0];
  const before = bytes.get(RECORDS);
  const write = storage.setItem;
  storage.setItem = () => { throw Error('quota'); };
  assert.equal(removeResponse(entry), 'failed');
  assert.equal(bytes.get(RECORDS), before);
  storage.setItem = write;
  assert.equal(removeResponse(entry), 'saved');
});

test('legacy numeric spellings cannot be silently rounded or replaced during a write', t => {
  const { bytes } = setup(t);
  for (const number of ['1e400', '9007199254740993', '1.00000000000000001', '1e-400']) {
    const before = '{"a":[' + JSON.stringify(record('rec_a')) + '],"other":[{"data":{"number":' + number + '}}]}';
    bytes.set(RECORDS, before);
    const entry = readResponses().groups.get('a').entries[0];
    assert.equal(removeResponse(entry), 'unsafe-number');
    assert.equal(addRecord('a', { x: 'new' }), null);
    assert.equal(bytes.get(RECORDS), before);
  }
});

test('deletion refuses stale/duplicate targets and detects a storage change before committing', t => {
  const { bytes, storage } = setup(t);
  const entry = readResponses().groups.get('a').entries[0];
  const before = bytes.get(RECORDS);
  for (const map of [{ a: [record('rec_a', { x: 'Changed' })] }, { a: [record('rec_a'), record('rec_a')] }]) {
    bytes.set(RECORDS, JSON.stringify(map));
    assert.equal(removeResponse(entry), 'conflict');
    assert.equal(bytes.get(RECORDS), JSON.stringify(map));
  }
  bytes.set(RECORDS, before);
  const get = storage.getItem;
  let calls = 0;
  const concurrent = JSON.stringify({ a: [record('rec_a'), record('another')] });
  storage.getItem = key => {
    if (key === RECORDS && ++calls === 2) bytes.set(RECORDS, concurrent);
    return get(key);
  };
  assert.equal(removeResponse(entry), 'conflict');
  assert.equal(bytes.get(RECORDS), concurrent);
});

test('runner append never uses an empty fallback after a transient read error or invalid target group', t => {
  const { bytes, storage } = setup(t, { a: [record('rec_a')], b: { untouched: true } });
  const before = bytes.get(RECORDS);
  const get = storage.getItem;
  storage.getItem = key => { if (key === RECORDS) throw Error('one read denied'); return get(key); };
  assert.equal(addRecord('a', { x: 'retry' }), null);
  assert.equal(bytes.get(RECORDS), before);
  storage.getItem = get;
  assert.equal(addRecord('b', { x: 'retry' }), null);
  assert.equal(bytes.get(RECORDS), before);
  const saved = addRecord('a', { x: 'retry' }, { x: { label: 'Question', type: 'text', required: false } });
  assert.ok(saved);
  assert.deepEqual(JSON.parse(bytes.get(RECORDS)), { a: [saved, record('rec_a')], b: { untouched: true } });
});
