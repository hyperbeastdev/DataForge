import test from 'node:test';
import assert from 'node:assert/strict';
import * as storage from '../main/js/storage.js';
import { createDefaultSchema,createDefaultField } from '../main/js/schema.js';
import { readFormsWorkspace,createWorkspace,renameWorkspace,copyWorkspace,removeWorkspace } from '../main/js/forms-workspace-data.js';
import { filterAndSortForms, getFormReadiness, formDateLabel } from '../main/js/forms-list.js';
function fixture(t) {
  t.mock.method(console,'warn',()=>{});t.mock.method(console,'error',()=>{});
  const bytes=new Map();let reject=()=>false;
  globalThis.localStorage={getItem:key=>bytes.get(key)??null,setItem:(key,value)=>{if(reject(key))throw Error('injected write');bytes.set(key,value);},removeItem:key=>bytes.delete(key)};
  const form=createDefaultSchema('Fieldwork','Access details',[createDefaultField('text')]);storage.saveForm(form);storage.addRecord(form.id,{[form.fields[0].id]:'Preserved answer'});
  return {form,bytes,reject:fn=>{reject=fn;}};
}
test('Forms lifecycle preserves original IDs, fields and records across rename and schema-only duplication',t=>{
 const {form,bytes}=fixture(t);const records=bytes.get(storage.STORAGE_KEYS.RECORDS);
 const renamed=renameWorkspace(form.id,'Renamed fieldwork');assert.equal(renamed.status,'saved');assert.equal(renamed.form.id,form.id);assert.deepEqual(renamed.form.fields,form.fields);
 const copy=copyWorkspace(form.id);assert.equal(copy.status,'saved');assert.notEqual(copy.form.id,form.id);assert.notEqual(copy.form.fields[0].id,form.fields[0].id);assert.deepEqual(storage.getRecords(copy.form.id),[]);assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS),records);
 assert.equal(removeWorkspace(copy.form.id).status,'saved');assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS),records);
 const created=createWorkspace('  New local form  ','Description');assert.equal(created.status,'saved');assert.equal(created.form.name,'New local form');
});
test('Forms mutations fail honestly on blocked writes without altering definitions or records, and retry succeeds',t=>{
 const {form,bytes,reject}=fixture(t);const before=[...bytes];reject(()=>true);
 for(const result of [renameWorkspace(form.id,'Retry name'),copyWorkspace(form.id),createWorkspace('New'),removeWorkspace(form.id)])assert.equal(result.status,'failed');
 assert.deepEqual([...bytes],before);reject(()=>false);assert.equal(renameWorkspace(form.id,'Retry name').status,'saved');
});
test('Forms checked reads distinguish empty from blocked, corrupt and malformed records; mutations fail closed',t=>{
 const {form,bytes}=fixture(t);for(const raw of ['{broken','[]','{"anything":{}}','{"anything":[null]}']){
 bytes.set(storage.STORAGE_KEYS.RECORDS,raw);assert.notEqual(readFormsWorkspace().status,'ready');const before=[...bytes];
 for(const result of [createWorkspace('New'),renameWorkspace(form.id,'Changed'),copyWorkspace(form.id),removeWorkspace(form.id)])assert.equal(result.status,'unavailable');assert.deepEqual([...bytes],before);
 }
 bytes.clear();assert.equal(readFormsWorkspace().status,'ready');assert.deepEqual(readFormsWorkspace().forms,[]);
 globalThis.localStorage={getItem:()=>{throw Error('blocked');}};assert.equal(readFormsWorkspace().status,'unavailable');
});
test('record cleanup failure rolls back definition; failed rollback explicitly requires recovery',t=>{
 const {form,bytes,reject}=fixture(t);const before=[...bytes];reject(key=>key===storage.STORAGE_KEYS.RECORDS);
 assert.deepEqual(removeWorkspace(form.id),{status:'failed',recoveryRequired:false});assert.deepEqual([...bytes],before);
 let formWrites=0;reject(key=>key===storage.STORAGE_KEYS.RECORDS || key===storage.STORAGE_KEYS.FORMS&&++formWrites>1);
 assert.deepEqual(removeWorkspace(form.id),{status:'failed',recoveryRequired:true});assert.equal(bytes.get(storage.STORAGE_KEYS.RECORDS),before.find(([key])=>key===storage.STORAGE_KEYS.RECORDS)[1]);
});
test('confirmed deletion removes only target and its records; invalid names/missing targets never create a substitute',t=>{
 const {form,bytes}=fixture(t);const other=createWorkspace('Other').form;storage.addRecord(other.id,{note:'Other record'});const retained=JSON.stringify(storage.getRecords(other.id));
 assert.equal(removeWorkspace(form.id).status,'saved');assert.equal(storage.getFormById(form.id),null);assert.equal(JSON.stringify(storage.getRecords(other.id)),retained);
 const before=[...bytes];for(const name of ['', ' ', 'x'.repeat(101)])assert.equal(renameWorkspace(other.id,name).status,'invalid-name');
 assert.equal(copyWorkspace('missing').status,'missing');assert.equal(removeWorkspace('missing').status,'missing');assert.deepEqual([...bytes],before);
});
test('Forms search/filter and every existing sort retain pure, predictable behavior',()=>{
 const forms=[{id:'a',name:'Zulu',description:'Coast',createdAt:'2026-01-01',updatedAt:'2026-01-03'},{id:'b',name:'Alpha',description:'Lab',createdAt:'2026-01-02',updatedAt:'2026-01-02'}];const copy=JSON.stringify(forms);const records={a:[{}],b:[]};
 const ids=options=>filterAndSortForms(forms,records,options).map(form=>form.id);
 assert.deepEqual(ids({query:'COAST'}),['a']);assert.deepEqual(ids({filter:'has_responses'}),['a']);assert.deepEqual(ids({filter:'empty'}),['b']);
 for(const sort of ['created_desc','name_asc'])assert.deepEqual(ids({sort}),['b','a']);
 for(const sort of ['updated_desc','created_asc','responses_desc'])assert.deepEqual(ids({sort}),['a','b']);assert.equal(JSON.stringify(forms),copy);
});
test('a transient storage probe failure cannot turn a checked collection into a lossy fallback write',t=>{
 const {form,bytes,reject}=fixture(t);createWorkspace('Keep this other form');const before=[...bytes];
 for(const mutate of [()=>renameWorkspace(form.id,'Changed'),()=>copyWorkspace(form.id),()=>createWorkspace('New'),()=>removeWorkspace(form.id)]) {
  let probes=0;reject(key=>key==='__dataforge_test__'&&++probes===1);
  assert.equal(mutate().status,'failed');assert.deepEqual([...bytes],before);
 }
});
test('Forms readiness keeps zero-question definitions editable while preventing the empty fill dead end',()=>{
 const empty=createDefaultSchema('New local form','',[]);const before=JSON.stringify(empty);
 assert.deepEqual(getFormReadiness(empty),{valid:true,empty:true,canFill:false});
 assert.deepEqual(getFormReadiness({...empty,fields:[createDefaultField('text')]}),{valid:true,empty:false,canFill:true});
 assert.deepEqual(getFormReadiness({...empty,fields:[{id:'bad"',type:'text',label:'Unsafe'}]}),{valid:false,empty:false,canFill:false});
 assert.equal(JSON.stringify(empty),before);
});
test('Forms date labels give a readable creation date and never invent a date from missing metadata',()=>{
 for(const value of [undefined,null,'','not-a-date'])assert.equal(formDateLabel(value),'Date unavailable');
 assert.match(formDateLabel('2026-11-06T12:00:00Z'),/2026/);
});
