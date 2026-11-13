import test from 'node:test';
import assert from 'node:assert/strict';
import { submitLocalResponse, runnerComposition } from '../main/js/runner-submission.js';
import { createDefaultSchema,createDefaultField,FIELD_TYPES } from '../main/js/schema.js';
import * as storage from '../main/js/storage.js';

function fixture() {
  const bytes = new Map(); let blocked = false;
  globalThis.localStorage = {
    getItem: key => bytes.get(key) ?? null,
    setItem: (key,value) => { if (blocked) throw Error('quota'); bytes.set(key,value); },
    removeItem: key => bytes.delete(key)
  };
  const fields = Object.values(FIELD_TYPES).map(type => ({...createDefaultField(type),required:true}));
  const form = createDefaultSchema('Local runner contract','',fields);
  storage.saveForm(form);
  const answers = Object.fromEntries(fields.map(field => [field.id,{
    text:'A participant',number:'2',email:'participant@example.test',date:'2026-11-15',
    select:field.options?.[0],radio:field.options?.[0],rating:4,textarea:'Written access instructions please.'
  }[field.type]]));
  return {form,answers,bytes,block: value => {blocked=value;}};
}

test('runner submission acknowledges a real write and preserves eight-type record and metadata formats',()=>{
  const {form,answers,bytes}=fixture(); const input=JSON.stringify({form,answers});
  const originalForms=bytes.get(storage.STORAGE_KEYS.FORMS);
  const result=submitLocalResponse(form,answers);
  assert.equal(result.status,'saved');
  const stored=storage.getRecords(form.id); assert.equal(stored.length,1);
  assert.deepEqual(stored[0],result.record); assert.deepEqual(result.record.data,answers);
  assert.deepEqual(Object.keys(result.record).sort(),['id','formId','createdAt','updatedAt','data','fieldMeta'].sort());
  for(const field of form.fields)assert.deepEqual({label:result.record.fieldMeta[field.id].label,type:result.record.fieldMeta[field.id].type,required:result.record.fieldMeta[field.id].required},{label:field.label,type:field.type,required:true});
  assert.equal(JSON.stringify({form,answers}),input); assert.equal(bytes.get(storage.STORAGE_KEYS.FORMS),originalForms);
});

test('runner rejects invalid answers, unknown fields and malformed schemas without writes or mutations',()=>{
  const {form,answers,bytes}=fixture();
  const prior=[...bytes];
  for(const candidate of [{...answers,[form.fields[0].id]:''},{...answers,unknown:'value'}]) {
    const before=JSON.stringify(candidate);assert.equal(submitLocalResponse(form,candidate).status,'invalid');assert.equal(JSON.stringify(candidate),before);
  }
  const invalid={...form,fields:[{...form.fields[0],id:'unsafe"'}]};
  assert.equal(submitLocalResponse(invalid,answers).status,'invalid');assert.deepEqual([...bytes],prior);
});

test('runner failed write retains answers and previous records; one retry adds one acknowledged record',t=>{
  t.mock.method(console,'error',()=>{});t.mock.method(console,'warn',()=>{});
  const {form,answers,bytes,block}=fixture();submitLocalResponse(form,answers);
  const previous=bytes.get(storage.STORAGE_KEYS.RECORDS);const input=JSON.stringify(answers);
  block(true);assert.equal(submitLocalResponse(form,answers).status,'failed');
  assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS),previous);assert.equal(JSON.stringify(answers),input);
  block(false);assert.equal(submitLocalResponse(form,answers).status,'saved');assert.equal(storage.getRecords(form.id).length,2);
});

test('runner refuses corrupt persisted records rather than replacing them',t=>{
  t.mock.method(console,'error',()=>{});t.mock.method(console,'warn',()=>{});
  const {form,answers,bytes}=fixture();bytes.set(storage.STORAGE_KEYS.RECORDS,'{broken');
  assert.equal(submitLocalResponse(form,answers).status,'failed');assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS),'{broken');
});

test('respondent composition uses available context and keeps blank descriptions compact',()=>{
  for(const description of ['Venue - Uni-Polis, LPU\nTime - 8:00 AM - 3:00 PM','A short invitation.','x'.repeat(240),'x'.repeat(241),'a\nb\nc\nd']){
    assert.equal(runnerComposition({description}),'spacious');
  }
  for(const form of [{},{description:''},{description:' \n '}])assert.equal(runnerComposition(form),'compact');
});
