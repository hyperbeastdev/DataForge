import test from 'node:test';
import assert from 'node:assert/strict';
import * as storage from '../main/js/storage.js';
import { createDefaultSchema,createDefaultField,FIELD_TYPES } from '../main/js/schema.js';
import { loadFormIntoBuilder,addField,duplicateFieldAction,reorderField,moveFieldTo,deleteFieldAction,saveCurrentForm,hasUnsavedChanges } from '../main/js/builder.js';
function fixture(){
 const data=new Map();let blocked=false;
 globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>{if(blocked)throw Error('blocked');data.set(key,value);},removeItem:key=>data.delete(key)};
 const schema=createDefaultSchema('Builder contract','',Object.values(FIELD_TYPES).map(createDefaultField));
 storage.saveForm(schema);storage.addRecord(schema.id,{[schema.fields[0].id]:'Existing answer'});
 loadFormIntoBuilder(schema.id);return {schema,data,block:value=>{blocked=value;}};
}
test('actual builder commands preserve all eight field types, IDs, records and save/dirty contracts',async()=>{
 const {schema,data}=fixture();const records=data.get(storage.STORAGE_KEYS.RECORDS);
 addField('text');assert.equal(hasUnsavedChanges(),true);assert.equal(saveCurrentForm(),true);assert.equal(hasUnsavedChanges(),false);
 duplicateFieldAction(schema.fields[0].id);reorderField(schema.fields[1].id,'up');assert.equal(saveCurrentForm(),true);
 const stored=storage.getFormById(schema.id);assert.equal(stored.fields.length,10);assert.equal(new Set(stored.fields.map(f=>f.id)).size,10);
 for(const field of schema.fields)assert.ok(stored.fields.some(f=>f.id===field.id&&f.type===field.type));
 const added=stored.fields.find(f=>!schema.fields.some(original=>original.id===f.id));
 await deleteFieldAction(added.id);assert.equal(saveCurrentForm(),true);assert.equal(storage.getFormById(schema.id).fields.length,9);
 assert.equal(data.get(storage.STORAGE_KEYS.RECORDS),records);
});
test('failed actual builder save retains the dirty draft and prior storage for retry',t=>{
 t.mock.method(console,'error',()=>{});t.mock.method(console,'warn',()=>{});const {schema,data,block}=fixture();const previous=data.get(storage.STORAGE_KEYS.FORMS);
 addField('textarea');block(true);assert.equal(saveCurrentForm(),false);assert.equal(hasUnsavedChanges(),true);assert.equal(data.get(storage.STORAGE_KEYS.FORMS),previous);
 block(false);assert.equal(saveCurrentForm(),true);assert.equal(hasUnsavedChanges(),false);assert.equal(storage.getFormById(schema.id).fields.length,9);
});


test('moving across several positions preserves intervening order and existing response bytes', () => {
  const { schema, data } = fixture();
  const ids = schema.fields.map(field => field.id);
  const savedForms = data.get(storage.STORAGE_KEYS.FORMS);
  const savedRecords = data.get(storage.STORAGE_KEYS.RECORDS);
  assert.equal(moveFieldTo(ids[0], -1), false);
  assert.equal(moveFieldTo(ids[0], ids.length), false);
  assert.equal(moveFieldTo(ids[0], 0), false);
  assert.equal(moveFieldTo('missing', 0), false);
  assert.equal(hasUnsavedChanges(), false);
  assert.equal(moveFieldTo(ids[0], ids.length - 1), true);
  assert.equal(hasUnsavedChanges(), true);
  assert.equal(data.get(storage.STORAGE_KEYS.FORMS), savedForms);
  assert.equal(saveCurrentForm(), true);
  loadFormIntoBuilder(schema.id);
  assert.deepEqual(storage.getFormById(schema.id).fields.map(field => field.id), [...ids.slice(1), ids[0]]);
  assert.equal(moveFieldTo(ids[0], 0), true);
  assert.equal(saveCurrentForm(), true);
  assert.deepEqual(storage.getFormById(schema.id).fields.map(field => field.id), ids);
  assert.equal(data.get(storage.STORAGE_KEYS.RECORDS), savedRecords);
});
