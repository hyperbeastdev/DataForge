// Isolated browser storage. Run against the local main/ preview on port 8770.
async page => {
 const c=await page.context().browser().newContext({viewport:{width:1440,height:1000}});
 const p=await c.newPage(),checks=[],errors=[];
 const base='http://127.0.0.1:8770/';
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 p.on('pageerror',error=>errors.push(error.message));
 const focusField=async(selector,name)=>{
  const field=p.locator(selector).first();
  await field.focus();
  check(name,await field.evaluate(e=>{
   const s=getComputedStyle(e);
   return e===document.activeElement&&s.outlineColor==='rgba(0, 0, 0, 0)'&&s.boxShadow.includes('inset')&&s.boxShadow.includes('-2px');
  }));
 };
 try {
  for(const theme of ['light','dark']){
   await p.emulateMedia({colorScheme:theme});
   await p.goto(base+'app.html#dashboard');
   await p.locator('#btn-create-form-welcome').click();
   await focusField('#new-form-name',theme+' create dialog autofocus uses teal underline');
   await p.keyboard.press('Tab');
   check(theme+' keyboard moves to description with underline',await p.locator('#new-form-description').evaluate(e=>e===document.activeElement&&getComputedStyle(e).boxShadow.includes('-2px')));
   await p.locator('#new-form-name').focus();await p.keyboard.press('Shift+Tab');
   check(theme+' dialog close retains visible keyboard outline',await p.locator('#create-form-btn-close').evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineStyle!=='none'));
   await p.locator('#new-form-name').focus();
   for(const [width,height] of [[390,844],[1440,1000]]){
    await p.setViewportSize({width,height});
    check(theme+' '+width+' dialog reflows',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:'/tmp/dataforge-launch/design/flagship-launch/evidence/field-focus-'+theme+'-'+width+'.png'});
   }
   await p.keyboard.press('Escape');
   const form=await p.evaluate(async theme=>{
    const schema=await import('/js/schema.js'),storage=await import('/js/storage.js');
    const fields=['text','number','email','date','select','radio','rating','textarea'].map(type=>({...schema.createDefaultField(type),required:true}));
    const form=schema.createDefaultSchema('Focus regression '+theme,'Synthetic browser verification',fields);
    if(!storage.saveForm(form))throw Error('fixture save failed');
    return form;
   },theme);
   const before=await p.evaluate(()=>({forms:localStorage.getItem('dataforge_forms'),records:localStorage.getItem('dataforge_records')}));
   await p.goto(base+'app.html#builder?id='+form.id);
   await focusField('#builder-form-title',theme+' editable builder title');
   await focusField('#builder-form-desc',theme+' builder description');
   await p.locator('.outline-question').first().click();
   await focusField('#inspector-label',theme+' inspector label');
   await focusField('#inspector-placeholder',theme+' inspector placeholder');
   await p.locator('#builder-btn-preview').click();
   for(const selector of ['input[type="text"]','input[type="number"]','input[type="email"]','input[type="date"]','select','textarea']){
    await focusField('#builder-preview-modal '+selector,theme+' preview '+selector);
   }
   await p.keyboard.press('Escape');
   check(theme+' preview and focus do not write forms or records',await p.evaluate(before=>localStorage.getItem('dataforge_forms')===before.forms&&localStorage.getItem('dataforge_records')===before.records,before));
   await p.goto(base+'app.html#fill?id='+form.id);
   await p.locator('#runner-btn-submit').click();
   const first='#field_'+form.fields[0].id;
   await focusField(first,theme+' invalid submission retains underline and focus');
   check(theme+' error remains associated',await p.locator(first).getAttribute('aria-invalid')==='true'&&!!await p.locator(first).getAttribute('aria-describedby'));
   await p.locator(first).fill('Focus test');
   await p.locator('#field_'+form.fields[1].id).fill('2');
   await p.locator('#field_'+form.fields[2].id).fill('focus@example.com');
   await p.locator('#field_'+form.fields[3].id).fill('2026-11-13');
   await p.locator('#field_'+form.fields[4].id).selectOption({index:1});
   await p.locator('#runner-submission-form input[type="radio"]').first().check();
   await p.locator('.respondent-rating input').first().click();
   await p.locator('#field_'+form.fields[7].id).fill('A complete answer');
   for(const selector of ['input[type="text"]','input[type="number"]','input[type="email"]','input[type="date"]','select','textarea']){
    await focusField('#runner-submission-form '+selector,theme+' runner '+selector);
   }
   await p.locator('#runner-btn-submit').click();
   await p.locator('#runner-success-title').waitFor();
   check(theme+' all eight field types submit and persist',await p.evaluate(async id=>(await import('/js/storage.js')).getRecords(id).length===1,form.id));
   await p.goto(base+'app.html#forms');
   await focusField('#forms-search-input',theme+' Forms search');
   await p.goto(base+'app.html#responses');
   await focusField('#responses-search',theme+' Responses search');
   await p.goto(base+'_preview.html');
   for(const selector of ['#preview-field-1','#preview-field-2','#preview-field-3','#preview-field-4','#preview-field-7'])await focusField(selector,theme+' component '+selector);
   const sizes=await p.locator('#preview-field-2').evaluate(e=>{
    const r=e.getBoundingClientRect();e.removeAttribute('aria-invalid');e.classList.remove('input-error');const n=e.getBoundingClientRect();return [r.width,r.height,n.width,n.height];
   });
   check(theme+' error transition preserves field size',sizes[0]===sizes[2]&&sizes[1]===sizes[3]);
   await p.locator('#preview-field-2').focus();await p.emulateMedia({forcedColors:'active'});
   check(theme+' forced colors retains visible field outline',await p.locator('#preview-field-2').evaluate(e=>getComputedStyle(e).outlineColor!=='rgba(0, 0, 0, 0)'&&getComputedStyle(e).outlineStyle==='solid'));
   await p.emulateMedia({forcedColors:'none'});
  }
  check('no browser exceptions',errors.length===0);
  return {checks,errors};
 } finally {await c.close();}
}
