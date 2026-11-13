// Real local application state, isolated browser contexts; no owner data or backend.
async (page, workflowTheme='light') => {
  const context=await page.context().browser().newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const p=await context.newPage();const checks=[],geometry=[],errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  const check=(name,value)=>{checks.push({name,passed:!!value});if(!value)throw Error(name);};
  const base='http://127.0.0.1:8765/main/app.html';
  const shellSignature=()=>p.evaluate(()=>[document.body,document.querySelector('.app-header'),document.querySelector('.app-content'),document.getElementById('toast-container')].map(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.marginLeft,s.display];}));
  await p.goto(base);await p.waitForFunction(()=>location.hash==='#dashboard');
  const originalShell=await shellSignature();
  await p.locator('#btn-create-form-welcome').click();
  await p.locator('#new-form-name').fill('Campus fieldwork registration');
  await p.locator('#new-form-description').fill('Tell us how you would like to take part. Required questions are marked.');
  await p.locator('#create-form-btn-submit').click();await p.locator('.btn-open-form').first().click();await p.locator('.btn-action-edit').first().click();await p.waitForSelector('#view-builder.active');await p.locator('#builder-theme').selectOption(workflowTheme);
  await p.locator('.builder-add summary').click();
  for(const type of ['text','number','email','date','select','radio','rating','textarea'])await p.locator(`[data-field-type="${type}"]`).click();
  check('eight types added through UI',await p.locator('#builder-outline button').count()===8);
  await p.locator('#builder-outline button').first().click();await p.locator('#inspector-placeholder').fill('Your preferred name');
  await p.locator('#builder-outline button').nth(4).click();await p.locator('.option-input').first().fill('Field visit & lab');await p.locator('#inspector-btn-add-option').click();await p.locator('.option-input').last().fill('Remote participation');check('option editing keeps typing focus',await p.locator('.option-input').last().evaluate(e=>e===document.activeElement));await p.locator('.btn-remove-option').last().click();
  await p.locator('#builder-outline button').nth(6).click();await p.locator('#inspector-rating-max').selectOption('10');
  await p.locator('#builder-outline button').nth(7).click();await p.locator('#inspector-textarea-rows').fill('4');
  await p.locator('#builder-btn-save').click();
  const form=await p.evaluate(async()=>{const store=await import('./js/storage.js');return store.getForms()[0];});
  check('type-specific configuration persists',form.fields[0].placeholder==='Your preferred name'&&form.fields[4].options[0]==='Field visit & lab'&&form.fields[4].options.length===3&&form.fields[6].max===10&&form.fields[7].rows===4);
  const ids=form.fields.map(f=>f.id);const id=form.id;
  const raw=()=>p.evaluate(()=>({forms:localStorage.getItem('dataforge_forms'),records:localStorage.getItem('dataforge_records')}));
  await p.locator('#builder-outline button').nth(2).click();
  check('outline selects same canvas and settings',await p.locator(`.canvas-field-card[data-field-id="${ids[2]}"]`).getAttribute('aria-current')==='true'&&await p.locator('#inspector-label').inputValue()==='Email Address');
  check('selection does not steal outline focus',await p.locator('#builder-outline button').nth(2).evaluate(e=>e===document.activeElement));
  await p.locator('.canvas-field-card.selected .btn-field-settings').click();
  await p.locator('#inspector-label').fill('Email for practical session information');
  await p.locator('#inspector-label').press('End');await p.keyboard.type(' and access updates');
  check('typing keeps focus and synchronizes label',await p.locator('#inspector-label').evaluate(e=>e===document.activeElement)&& (await p.locator('#builder-outline button').nth(2).textContent()).includes('access updates'));
  const beforeEnter=await p.evaluate(()=>location.hash);await p.locator('#inspector-label').press('Enter');check('inspector Enter does not submit or reload',await p.evaluate(hash=>location.hash===hash,beforeEnter)&&await p.locator('#inspector-label').inputValue().then(text=>text.includes('access updates')));
  await p.locator('#inspector-required').check();
  const label=await p.locator('#inspector-label').inputValue();
  await p.locator('#inspector-label').fill('');await p.locator('#builder-btn-save').click();
  check('invalid question blocks save and keeps draft',await p.locator('#builder-label-error').isVisible()&& (await raw()).forms===JSON.stringify([form]));
  await p.locator('#builder-btn-preview').click();check('invalid schema blocks preview',!await p.locator('#builder-preview-modal').isVisible());
  await p.locator('#inspector-label').fill(label);
  await p.locator('#builder-outline button').nth(1).click();await p.locator('#inspector-min').fill('0');await p.locator('#inspector-max').fill('10');await p.locator('#inspector-step').fill('0.5');
  const previous=await raw();
  await p.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='dataforge_forms')throw Error('injected quota');return window.originalSet.call(this,key,value);};});
  await p.locator('#builder-btn-save').click();
  await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/builder-integration/evidence/save-failure-${workflowTheme}.png`,fullPage:true});
  check('failed save retains old data and dirty draft',(await raw()).forms===previous.forms&&await p.locator('#builder-unsaved-badge').getAttribute('data-dirty')==='true'&&(await p.locator('#builder-feedback').textContent()).includes('Save failed'));
  await p.evaluate(()=>{Storage.prototype.setItem=window.originalSet;});await p.locator('#builder-btn-save').click();
  check('retry saves locally and clears dirty',await p.locator('#builder-unsaved-badge').getAttribute('data-dirty')==='false'&&(await p.locator('#builder-feedback').textContent()).includes('Saved in this browser'));
  const saved=await raw();
  await p.locator('#builder-form-desc').fill('Unsaved draft description remains separate from temporary preview answers.');
  await p.locator('#builder-btn-preview').click();check('preview opens detached draft',await p.locator('#builder-preview-modal').isVisible());
  await p.keyboard.press('Shift+Tab');check('preview focus wraps',await p.locator('#builder-preview-btn-dismiss').evaluate(e=>e===document.activeElement));
  await p.locator('#preview-test-form button[type=submit]').click();check('required answer error retains values',await p.locator('#builder-preview-result').textContent()==='Correct the highlighted answers. Your entries are retained.');
  await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/builder-integration/evidence/preview-error-${workflowTheme}.png`,fullPage:true});
  for(const field of form.fields){
    if(field.type==='radio'||field.type==='rating'){await p.locator(`#preview-test-form input[name="${field.id}"]`).first().check();}
    else if(field.type==='select'){await p.locator('#preview_field_'+field.id).selectOption(field.options[0]);}
    else await p.locator('#preview_field_'+field.id).fill({text:'Mira Sen',number:'1.5',email:'mira@example.test',date:'2026-11-14',textarea:'Please send written route instructions.'}[field.type]);
  }
  await p.locator('#preview_field_'+ids[1]).fill('1.2');await p.locator('#preview-test-form button[type=submit]').click();
  check('shared numeric step validation still applies',await p.locator('#preview_field_'+ids[1]).getAttribute('aria-invalid')==='true');
  await p.locator('#preview_field_'+ids[1]).fill('1.5');await p.locator('#preview-test-form button[type=submit]').click();
  check('all eight preview types validate',(await p.locator('#builder-preview-result').textContent()).startsWith('All answers are valid'));
  check('preview never writes forms or records',JSON.stringify(await raw())===JSON.stringify(saved));
  await p.keyboard.press('Escape');await p.waitForSelector('#builder-preview-modal',{state:'hidden'});
  check('preview close restores editing and unsaved draft',await p.locator('#builder-form-desc').inputValue()==='Unsaved draft description remains separate from temporary preview answers.'&&await p.locator('#builder-unsaved-badge').getAttribute('data-dirty')==='true');
  await p.locator('#builder-btn-preview').click();check('preview answers clear between sessions',await p.locator('#preview_field_'+ids[0]).inputValue()==='');await p.evaluate(()=>{location.hash='#forms';});await p.waitForSelector('#confirm-dialog.open');check('preview cannot obscure unsaved navigation guard',!await p.locator('#builder-preview-modal').isVisible());await p.locator('#dialog-btn-cancel').click();
  await p.locator('#builder-btn-back').click();await p.locator('#dialog-btn-cancel').click();check('cancelled route preserves draft',await p.locator('#view-builder').isVisible()&&await p.locator('#builder-form-desc').inputValue().then(x=>x.startsWith('Unsaved draft')));
  await p.evaluate(()=>{location.hash='#builder?id=not-another-form';});await p.locator('#dialog-btn-cancel').click();check('cancelled direct hash restores selected form',await p.evaluate(expected=>location.hash.includes(expected),id));
  await p.locator('#builder-btn-save').click();
  await p.evaluate(async formId=>{const storage=await import('./js/storage.js');const f=storage.getFormById(formId);storage.addRecord(formId,{[f.fields[0].id]:'Preserved existing answer'});},id);
  const existingRecords=(await raw()).records;
  await p.locator('#builder-outline button').first().click();await p.locator('.canvas-field-card.selected .btn-field-del').click();await p.locator('#dialog-btn-cancel').click();check('record-bearing question deletion can be cancelled',await p.locator('#builder-outline button').count()===8);
  await p.locator('#builder-outline button').first().click();await p.locator('.canvas-field-card.selected').focus();await p.keyboard.press('Alt+ArrowDown');check('keyboard reorder synchronizes selection',await p.locator('#builder-outline button').nth(1).getAttribute('data-field-id')===ids[0]);await p.keyboard.press('Alt+ArrowUp');
  await p.locator('.canvas-field-card.selected .btn-field-dup').click();
  check('duplicate synchronized',await p.locator('#builder-outline button').count()===9);
  await p.locator('.canvas-field-card.selected .btn-field-up').click();await p.locator('.canvas-field-card.selected .btn-field-del').click();
  check('reorder and delete preserve original fields',await p.locator('#builder-outline button').count()===8);check('existing records remain byte-identical',(await raw()).records===existingRecords);
  await p.locator('#builder-btn-save').click();await p.locator('#builder-btn-back').click();check('route restores legacy shell',!await p.locator('body').evaluate(e=>e.classList.contains('builder-active')));await p.waitForFunction(()=>getComputedStyle(document.querySelector('.app-content')).marginLeft==='240px'&&getComputedStyle(document.getElementById('toast-container')).fontSize==='14px');check('legacy shell computed styles unchanged',JSON.stringify(await shellSignature())===JSON.stringify(originalShell));
  await p.goto(base+'#builder?id='+id);check('saved form reopens all eight fields',await p.locator('#builder-outline button').count()===8);
  if(await p.locator('.builder-add').evaluate(e=>e.open))await p.locator('.builder-add summary').click();
  await p.locator('#builder-form-desc').fill('Tell us how you would like to take part. Required questions are marked.');await p.locator('#builder-btn-save').click();
  // Geometry and real after captures, not illustrative prototype screens.
  for(const theme of ['light','dark'])for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1024,768],[1280,800],[1440,1000],[1920,1080]]){
    await p.setViewportSize({width,height});await p.goto(base+'#builder?id='+id);await p.locator('#builder-theme').selectOption(theme);
    if(width<=1199)await p.locator('[data-tab=canvas].builder-tab-btn').click();
    geometry.push({theme,width,height,...await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,panels:[...document.querySelectorAll('#builder-layout>.builder-panel')].filter(e=>getComputedStyle(e).display!=='none').length}))});
    if(width===1440){
      const contrast=await p.evaluate(()=>{
        const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);const lum=xs=>xs.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
        return [...document.querySelectorAll('#view-builder .builder-feedback,#view-builder .outline-question,#view-builder .builder-panel-title,#view-builder .builder-panel-subtitle,#view-builder .badge,#view-builder .outline-question small')].filter(e=>e.getClientRects().length).every(e=>{let b=e;while(b&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)')b=b.parentElement;const a=lum(rgb(getComputedStyle(e).color)),c=lum(rgb(getComputedStyle(b).backgroundColor));return (Math.max(a,c)+.05)/(Math.min(a,c)+.05)>=4.5;});
      });check(theme+' rendered contrast',contrast);
    }
    if(width===390)check(theme+' question labels wrap without ellipsis',await p.locator('.canvas-field-label').first().evaluate(e=>getComputedStyle(e).whiteSpace==='normal'&&getComputedStyle(e).overflow==='visible'));
    if(width===390||width===1440)await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/builder-integration/evidence/after-${theme}-${width}.png`,fullPage:true});
    if(width<=1024){await p.locator('[data-tab=inspector].builder-tab-btn').click();check(theme+' settings panel '+width,await p.locator('#inspector-label').isVisible());await p.locator('[data-tab=library].builder-tab-btn').click();check(theme+' outline panel '+width,await p.locator('#builder-outline').isVisible());}
  }
  await p.setViewportSize({width:390,height:844});await p.goto(base+'#builder?id='+id);await p.locator('#builder-theme').selectOption(workflowTheme);
  await p.locator('[data-tab=inspector].builder-tab-btn').click();await p.locator('#inspector-label').fill('A long question label about attendance, access arrangements, and practical information for the session');
  await p.locator('[data-tab=canvas].builder-tab-btn').click();await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  check('200 percent text and long label reflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/builder-integration/evidence/long-text-${workflowTheme}.png`,fullPage:true});
  await p.evaluate(()=>document.documentElement.style.fontSize='');
  await p.locator('#builder-btn-save').click();
  await p.emulateMedia({forcedColors:'active'});check('forced colors supported',await p.evaluate(()=>matchMedia('(forced-colors:active)').matches));await p.emulateMedia({forcedColors:'none'});
  await p.evaluate(()=>{const forms=JSON.parse(localStorage.getItem('dataforge_forms'));forms.push({id:'invalid',name:'Malformed',fields:[{id:'unsafe"',type:'text',label:'Bad'}]});localStorage.setItem('dataforge_forms',JSON.stringify(forms));});
  const invalidBytes=await raw();await p.goto(base+'#builder?id=invalid');check('malformed form fails closed without overwrite',await p.locator('#builder-btn-save').isDisabled()&&JSON.stringify(await raw())===JSON.stringify(invalidBytes));
  await p.goto(base+'#builder?id=missing');check('missing form never creates or selects another',await p.locator('#builder-btn-preview').isDisabled()&&JSON.stringify(await raw())===JSON.stringify(invalidBytes));
  check('no geometry overflow',geometry.every(x=>!x.overflow));check('no unexpected page errors',errors.length===0);
  await context.close();
  const blocked=await page.context().browser().newContext();await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked');}}));const blockedPage=await blocked.newPage();blockedPage.on('pageerror',error=>errors.push(error.message));await blockedPage.goto(base+'#builder?id=unreadable');await blockedPage.waitForSelector('#view-builder.active');check('blocked storage route fails closed',await blockedPage.locator('#builder-btn-save').isDisabled());await blocked.close();check('blocked storage has no uncaught errors',errors.length===0);
  return {date:'2026-11-06',workflowTheme,engine:'Chromium',checks,geometry,errors,scope:'Actual isolated local application workflows; injected quota/blocked storage; no owner data or backend. Native browser-menu zoom and physical/screen-reader testing not certified.'};
}
