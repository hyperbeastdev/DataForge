import test from 'node:test';
import assert from 'node:assert/strict';
import * as storage from '../main/js/storage.js';
import { EXAMPLE_FORMS, EXAMPLE_RECORDS } from '../main/js/example-data.js';
import { TEMPLATE_CATALOG } from '../main/js/template-catalog.js';
import { prepareWorkshopDemo } from '../main/js/workshop-demo.js';
import { readWorkspace } from '../main/js/workspace-data.js';
import { assessWorkspaceRecovery } from '../main/js/workspace-recovery.js';

import { createFromTemplate, copyWorkspace, renameWorkspace, removeWorkspace } from '../main/js/forms-workspace-data.js';
import { validateSchema } from '../main/js/schema.js';
import { validateFormData } from '../main/js/validation.js';
import { submitLocalResponse } from '../main/js/runner-submission.js';
import { readWorkspaceResponses, removeResponse, responseResults } from '../main/js/response-data.js';
import { selectInsightEntries, summarizeQuestions, responseActivity } from '../main/js/insights-data.js';
import { responseCsv, csvCell } from '../main/js/csv-export.js';

function browser(t) {
  const bytes = new Map();
  const api = {
    getItem: key => bytes.get(key) ?? null,
    setItem: (key, value) => bytes.set(key, value),
    removeItem: key => bytes.delete(key)
  };
  globalThis.localStorage = api;
  t.after(() => delete globalThis.localStorage);
  return { bytes, api };
}

const all = collection => responseResults(collection, { formId: null, query: '', sort: 'newest', page: 1, pageSize: 10 });
const example = EXAMPLE_FORMS[0];

test('eight schemas and all 320 deterministic fictional responses satisfy real validation', () => {
  assert.equal(TEMPLATE_CATALOG.length, 8);
  assert.equal(EXAMPLE_FORMS.length, 8);
  assert.deepEqual([...new Set(EXAMPLE_FORMS.flatMap(form => form.fields.map(field => field.type)))].sort(),
    ['date', 'email', 'number', 'radio', 'rating', 'select', 'text', 'textarea']);
  const ids = new Set();
  for (const form of EXAMPLE_FORMS) {
    assert.equal(validateSchema(form).valid, true);
    assert.equal(EXAMPLE_RECORDS[form.id].length, 40);
    assert.ok(Object.isFrozen(form.fields));
    for (const record of EXAMPLE_RECORDS[form.id]) {
      assert.equal(validateFormData(form, record.data).isValid, true, record.id);
      assert.ok(!ids.has(record.id));
      ids.add(record.id);
    }
  }
  assert.equal(ids.size, 320);
});

test('fresh browsers share examples and reads never seed or change local storage', t => {
  const { bytes } = browser(t);
  const before = JSON.stringify(readWorkspace());
  for (let i = 0; i < 3; i++) assert.equal(JSON.stringify(readWorkspace()), before);
  assert.equal(bytes.size, 0);
  assert.equal(all(readWorkspaceResponses()).count, 320);
  bytes.set(storage.STORAGE_KEYS.FORMS, JSON.stringify([{id:'existing',name:'Keep me',fields:[]}]));
  const snapshot = [...bytes];
  assert.equal(readWorkspace().forms.length, 9);
  assert.deepEqual([...bytes], snapshot);
});

test('new responses to an example are local, retain snapshot rules and can be deleted independently', t => {
  const { bytes } = browser(t);
  const answers = structuredClone(EXAMPLE_RECORDS[example.id][0].data);
  const result = submitLocalResponse(example, answers);
  assert.equal(result.status, 'saved');
  assert.equal(all(readWorkspaceResponses()).count, 321);
  const raw = JSON.parse(bytes.get(storage.STORAGE_KEYS.RECORDS));
  assert.equal(raw[example.id].length, 1);
  assert.equal(bytes.has(storage.STORAGE_KEYS.FORMS), false);
  assert.deepEqual(result.record.fieldMeta.session.options, ['Morning','Afternoon','Evening']);
  const local = readWorkspaceResponses().groups.get(example.id).entries.find(entry => entry.source === 'local');
  assert.equal(removeResponse(local), 'saved');
  assert.equal(all(readWorkspaceResponses()).count, 320);
});

test('all write boundaries reject protected forms and sample records', t => {
  const { bytes } = browser(t);
  const record = EXAMPLE_RECORDS[example.id][0];
  assert.equal(storage.saveForm(structuredClone(example)), false);
  assert.equal(storage.saveForms([structuredClone(example)]), false);
  assert.equal(storage.deleteForm(example.id), false);
  assert.equal(renameWorkspace(example.id, 'Changed').status, 'protected');
  assert.equal(removeWorkspace(example.id).status, 'protected');
  assert.equal(removeResponse({formId:example.id,record}), 'protected');
  assert.equal(storage.updateRecord(example.id,record.id,{}), null);
  assert.equal(storage.deleteRecord(example.id,record.id), false);
  assert.equal(storage.saveRecords(example.id,[record]), false);
  assert.equal(storage.saveAllRecordsMap(EXAMPLE_RECORDS), false);
  assert.equal(bytes.size, 0);
});

test('template creation and editable example copies have fresh IDs and no inherited responses', t => {
  const { bytes } = browser(t);
  const first = createFromTemplate(TEMPLATE_CATALOG[0].id);
  const second = createFromTemplate(TEMPLATE_CATALOG[0].id);
  const copy = copyWorkspace(example.id);
  for (const result of [first, second, copy]) {
    assert.equal(result.status, 'saved');
    assert.ok(!result.form.id.startsWith('df_example_'));
    assert.equal(validateSchema(result.form).valid, true);
    assert.equal(storage.getRecords(result.form.id).length, 0);
  }
  assert.equal(new Set([first.form.id,second.form.id,copy.form.id]).size, 3);
  assert.equal(JSON.parse(bytes.get(storage.STORAGE_KEYS.FORMS)).length, 3);
  assert.equal(bytes.has(storage.STORAGE_KEYS.RECORDS), false);
});

test('corrupt or blocked storage preserves examples without reporting local success', t => {
  const { bytes, api } = browser(t);
  bytes.set(storage.STORAGE_KEYS.RECORDS, '{broken');
  assert.equal(all(readWorkspaceResponses()).count, 320);
  assert.ok(readWorkspace().issues.length);
  assert.equal(createFromTemplate(TEMPLATE_CATALOG[0].id).status, 'unavailable');
  const answers = EXAMPLE_RECORDS[example.id][0].data;
  assert.equal(submitLocalResponse(example, answers).status, 'failed');
  assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS), '{broken');
  api.getItem = () => {throw Error('blocked');};
  assert.equal(readWorkspace().forms.length, 8);
  assert.equal(all(readWorkspaceResponses()).count, 320);
});

test('write failure retains records and a retry adds exactly one response', t => {
  const { api, bytes } = browser(t);
  const original = api.setItem;
  api.setItem = () => {throw Error('quota');};
  const answers = structuredClone(EXAMPLE_RECORDS[example.id][0].data);
  assert.equal(submitLocalResponse(example, answers).status, 'failed');
  assert.equal(bytes.size, 0);
  api.setItem = original;
  assert.equal(submitLocalResponse(example, answers).status, 'saved');
  assert.equal(all(readWorkspaceResponses()).count, 321);
});

test('reserved ID conflicts are reported and original local bytes remain intact', t => {
  const { bytes } = browser(t);
  bytes.set(storage.STORAGE_KEYS.FORMS, JSON.stringify([{...example,name:'Conflict'}]));
  bytes.set(storage.STORAGE_KEYS.RECORDS, JSON.stringify({[example.id]:[EXAMPLE_RECORDS[example.id][0]]}));
  const before = [...bytes];
  const workspace = readWorkspace();
  assert.ok(workspace.issues.length >= 2);
  assert.equal(workspace.forms.find(form=>form.id===example.id).name, example.name);
  assert.equal(all(readWorkspaceResponses()).count, 320);
  assert.deepEqual([...bytes], before);
});

test('reset and JSON backup apply to local additions, examples remain available', t => {
  browser(t);
  createFromTemplate(TEMPLATE_CATALOG[0].id);
  submitLocalResponse(example, EXAMPLE_RECORDS[example.id][0].data);
  const backup = storage.exportAllData();
  assert.equal(backup.forms.length, 1);
  assert.equal(Object.values(backup.records).flat().length, 1);
  assert.equal(storage.clearAllData(), true);
  assert.equal(readWorkspace().forms.length, 8);
  assert.equal(all(readWorkspaceResponses()).count, 320);
});

test('insight aggregates match the fixed expense fixture and source filters', t => {
  browser(t);
  const collection = readWorkspaceResponses();
  const selection = selectInsightEntries(collection,{formId:'df_example_v1_expense_tracker'});
  const amount = summarizeQuestions(selection.entries).find(field => field.id === 'amount');
  assert.equal(amount.count, 40);
  assert.equal(amount.sum, 8920);
  assert.equal(amount.average, 223);
  assert.equal(selectInsightEntries(collection,{source:'local'}).entries.length, 0);
  assert.equal(selectInsightEntries(collection,{source:'example'}).entries.length, 320);
  assert.equal(selectInsightEntries(collection,{from:'2026-11-14'}).entries.length, 0);
  assert.equal(selectInsightEntries(collection,{from:'2026-11-13',to:'2026-10-01'}).status, 'invalid-range');
  const activity = responseActivity(selectInsightEntries(collection).entries);
  assert.equal(activity.values.reduce((sum, row)=>sum+row.count,0),320);
  assert.ok(activity.values.length <= 14);
});

test('insights keep zero, empty, invalid and historical definitions distinct', () => {
  const entries = [
    {record:{data:{x:0},fieldMeta:{x:{label:'Amount',type:'number'}}}},
    {record:{data:{x:'2'},fieldMeta:{x:{label:'Amount',type:'number'}}}},
    {record:{data:{x:''},fieldMeta:{x:{label:'Amount',type:'number'}}}},
    {record:{data:{x:'Infinity'},fieldMeta:{x:{label:'Amount',type:'number'}}}},
    {record:{data:{x:'yes'},fieldMeta:{x:{label:'Changed',type:'text'}}}},
    {record:{data:{x:7}}},
    {record:{data:{r:9},fieldMeta:{r:{label:'Old rating',type:'rating'}}}}
  ];
  const fields = summarizeQuestions(entries);
  const amount = fields.find(field=>field.label==='Amount');
  assert.equal(amount.sum, 2);
  assert.equal(amount.average, 1);
  assert.equal(amount.min, 0);
  assert.equal(amount.missing, 1);
  assert.equal(amount.invalid, 1);
  assert.equal(amount.absent, 3);
  assert.equal(fields.find(field=>field.label==='Old rating').average, 9);
  assert.equal(fields.find(field=>field.label==='Field x').invalid, 1);
  assert.equal(fields.length, 4);
});

test('CSV exports every filtered page, answers and origins with safe escaping', t => {
  browser(t);
  const collection = readWorkspaceResponses();
  const result = all(collection);
  const csv = responseCsv(collection,result.matches);
  assert.equal(result.rows.length,10);
  assert.equal(csv.split('\r\n').length,322);
  assert.ok(csv.includes('"Fictional example"'));
  assert.ok(csv.includes('"participant1@example.com"'));
  assert.ok(csv.includes(EXAMPLE_RECORDS[EXAMPLE_FORMS[7].id][39].id));
  assert.equal(csvCell('a,"b"\nc'), '"a,""b""\nc"');
  assert.equal(csvCell('  =HYPERLINK("x")'), '"\'  =HYPERLINK(""x"")"');
  assert.equal(csvCell('@SUM(1)'), '"\'@SUM(1)"');
  assert.equal(csvCell('हेलो'), '"हेलो"');
});

test('CSV distinguishes identical field IDs in different forms and changed required metadata', () => {
  const entries = [
    {formId:'a',source:'local',record:{id:'one',data:{x:'Alpha'},fieldMeta:{x:{label:'Name',type:'text',required:true}}}},
    {formId:'b',source:'local',record:{id:'two',data:{x:'Beta'},fieldMeta:{x:{label:'Name',type:'text',required:true}}}},
    {formId:'a',source:'local',record:{id:'three',data:{x:'Gamma'},fieldMeta:{x:{label:'Name',type:'text',required:false}}}}
  ];
  const collection = {forms:new Map([['a','A'],['b','B']]),formsStatus:'ready'};
  const csv=responseCsv(collection,entries);
  assert.match(csv,/"Added on this device","Alpha","",""/);
  assert.match(csv,/"Added on this device","","Beta",""/);
  assert.match(csv,/"Added on this device","","","Gamma"/);
  assert.match(csv,/required=false/);
});

test('legacy mutation helpers and backup never treat malformed storage as empty success', t => {
  const { bytes } = browser(t);
  for (const raw of ['{broken', JSON.stringify({ local: null }), JSON.stringify({ local: [null] })]) {
    bytes.set(storage.STORAGE_KEYS.RECORDS, raw);
    assert.equal(storage.deleteRecord('local', 'missing'), false);
    assert.equal(storage.updateRecord('local', 'missing', { value: 1 }), null);
    assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS), raw);
  }
  bytes.set(storage.STORAGE_KEYS.RECORDS, '{broken');
  assert.equal(storage.deleteRecordsForForm('local'), false);
  assert.equal(storage.exportAllData(), null);
  assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS), '{broken');
});

test('prototype-like legacy group names remain readable without inherited example lookups', t => {
  const { bytes } = browser(t);
  const record = { id: 'legacy', data: { answer: 'kept' } };
  const raw = JSON.stringify({ ['__proto__']: [record], constructor: [record] });
  bytes.set(storage.STORAGE_KEYS.RECORDS, raw);
  const collection = readWorkspaceResponses();
  assert.equal(all(collection).count, 322);
  assert.equal(collection.groups.get('__proto__').entries[0].source, 'local');
  assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS), raw);
});

test('workspace recovery preserves exact originals and preserves valid local data beside examples', t => {
  const { bytes } = browser(t);
  const saved = createFromTemplate(TEMPLATE_CATALOG[0].id);
  assert.equal(saved.status, 'saved');
  const formsKey = storage.STORAGE_KEYS.FORMS;
  const recordsKey = storage.STORAGE_KEYS.RECORDS;
  const localRecord = { id: 'rec_local', formId: saved.form.id, data: { name: 'Kept' } };
  const formsRaw = JSON.stringify([saved.form, { ...example }, null], null, 2);
  const recordsRaw = JSON.stringify({ [saved.form.id]: [localRecord, null], [example.id]: [EXAMPLE_RECORDS[example.id][0]], broken: false });
  bytes.set(formsKey, formsRaw);
  bytes.set(recordsKey, recordsRaw);
  assert.equal(createFromTemplate(TEMPLATE_CATALOG[1].id).status, 'unavailable');

  const assessment = assessWorkspaceRecovery();
  assert.equal(assessment.status, 'ready');
  assert.equal(bytes.get(formsKey), formsRaw);
  assert.equal(bytes.get(recordsKey), recordsRaw);
  assert.equal(storage.archiveAndRepairLocalData(assessment.repairs), 'saved');
  const [archive] = JSON.parse(bytes.get(storage.STORAGE_KEYS.RECOVERY));
  assert.deepEqual(archive.originals, { [formsKey]: formsRaw, [recordsKey]: recordsRaw });
  assert.deepEqual(JSON.parse(bytes.get(formsKey)), [saved.form]);
  assert.deepEqual(JSON.parse(bytes.get(recordsKey))[saved.form.id], [localRecord]);
  assert.equal(readWorkspace().issues.length, 0);
  assert.equal(all(readWorkspaceResponses()).count, 321);
  assert.equal(assessWorkspaceRecovery().status, 'healthy');
  assert.equal(createFromTemplate(TEMPLATE_CATALOG[1].id).status, 'saved');
});

test('malformed records can be archived without rewriting healthy keys or wiping unbacked data', t => {
  const { api, bytes } = browser(t);
  assert.equal(createFromTemplate(TEMPLATE_CATALOG[0].id).status, 'saved');
  const formsKey = storage.STORAGE_KEYS.FORMS;
  const recordsKey = storage.STORAGE_KEYS.RECORDS;
  const archiveKey = storage.STORAGE_KEYS.RECOVERY;
  const goodForms = bytes.get(formsKey);
  bytes.set(recordsKey, '{"truncated":');
  const { repairs } = assessWorkspaceRecovery();
  const setItem = api.setItem;
  api.setItem = (key, value) => {
    if (key === archiveKey) throw Error('quota');
    setItem(key, value);
  };
  assert.equal(storage.archiveAndRepairLocalData(repairs), 'failed');
  assert.equal(bytes.get(formsKey), goodForms);
  assert.equal(bytes.get(recordsKey), '{"truncated":');
  api.setItem = setItem;

  bytes.set(recordsKey, '{"newer":');
  assert.equal(storage.archiveAndRepairLocalData(repairs), 'conflict');
  assert.equal(bytes.has(archiveKey), false);
  assert.equal(storage.archiveAndRepairLocalData(assessWorkspaceRecovery().repairs), 'saved');
  assert.equal(bytes.get(formsKey), goodForms);
  assert.equal(bytes.get(recordsKey), '{}');
  assert.equal(JSON.parse(bytes.get(archiveKey))[0].originals[recordsKey], '{"newer":');
  assert.equal(storage.clearAllData(), true);
  assert.equal(bytes.has(archiveKey), false);
  assert.equal(all(readWorkspaceResponses()).count, 320);
});

test('repair retry keeps the original archive after a partial write', t => {
  const { api, bytes } = browser(t);
  const { FORMS, RECORDS, RECOVERY } = storage.STORAGE_KEYS;
  bytes.set(FORMS, '[null]');
  bytes.set(RECORDS, '{broken');
  const setItem = api.setItem;
  api.setItem = (key, value) => {
    if (key === RECORDS) throw Error('write failed');
    setItem(key, value);
  };
  assert.equal(storage.archiveAndRepairLocalData(assessWorkspaceRecovery().repairs), 'failed');
  const archive = bytes.get(RECOVERY);
  assert.deepEqual(JSON.parse(archive)[0].originals, { [FORMS]: '[null]', [RECORDS]: '{broken' });
  assert.equal(bytes.get(FORMS), '[]');
  assert.equal(bytes.get(RECORDS), '{broken');
  api.setItem = setItem;
  assert.equal(storage.archiveAndRepairLocalData(assessWorkspaceRecovery().repairs), 'saved');
  assert.equal(bytes.get(RECOVERY), archive);
  assert.equal(assessWorkspaceRecovery().status, 'healthy');
});

test('the workshop demo creates an editable form and six valid sample responses once', t => {
  const { bytes } = browser(t);
  const existing = { id: 'existing', name: 'Keep me', fields: [] };
  assert.equal(storage.saveForm(existing), true);
  const otherRecords = [{ id: 'existing_record', formId: existing.id, data: {} }];
  assert.equal(storage.saveRecords(existing.id, otherRecords), true);

  assert.equal(prepareWorkshopDemo(), 'ready');
  const form = storage.getForms().find(item => item.id !== existing.id);
  assert.equal(form.name, 'Workshop Feedback');
  assert.equal(validateSchema(form).valid, true);
  const records = storage.getRecords(form.id);
  assert.equal(records.length, 6);
  assert.ok(records.every(record => validateFormData(form, record.data).isValid));
  assert.ok(records.every(record => !record.data.suggestion.includes('hands-on')));

  const response = { session: 'Prototyping', usefulness: 4, suggestion: 'More time for the hands-on demo.' };
  assert.equal(submitLocalResponse(form, response).status, 'saved');
  const current = [...bytes];
  assert.equal(prepareWorkshopDemo(), 'ready');
  assert.deepEqual([...bytes], current);
  assert.deepEqual(storage.getRecords(existing.id), otherRecords);
  assert.equal(storage.getRecords(form.id).length, 7);

  const copy = copyWorkspace(form.id);
  assert.equal(copy.status, 'saved');
  assert.equal(storage.getRecords(copy.form.id).length, 0);
});

test('a workshop demo setup with a blocked form write can be retried without duplicating responses', t => {
  const { bytes, api } = browser(t);
  const originalWrite = api.setItem;
  api.setItem = (key, value) => {
    if (key === storage.STORAGE_KEYS.FORMS) throw new Error('blocked test write');
    originalWrite(key, value);
  };
  assert.equal(prepareWorkshopDemo(), 'failed');
  assert.equal(bytes.has(storage.STORAGE_KEYS.FORMS), false);
  assert.deepEqual(storage.getAllRecordsMap(), {});
  api.setItem = originalWrite;
  assert.equal(prepareWorkshopDemo(), 'ready');
  assert.equal(storage.getRecords(storage.getForms()[0].id).length, 6);
});
