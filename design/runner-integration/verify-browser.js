// Tool-assisted real local workflows. Execute against the repository-root static server on 8765.
async (page, workflowTheme = 'light') => {
  const context = await page.context().browser().newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const p = await context.newPage(); const checks=[],geometry=[],errors=[];
  const check=(name,value)=>{checks.push({name,passed:!!value});if(!value)throw Error(name);};
  p.on('pageerror',error=>errors.push(error.message));
  const base='http://127.0.0.1:8765/main/app.html';
  const evidence='/Users/hyperbeast/Public/Data Forge/design/runner-integration/evidence/';
  const capture=async name=>{await p.waitForFunction(()=>document.body.classList.contains('runner-active')&&document.getElementById('view-fill').classList.contains('active'));await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return p.screenshot({path:evidence+name+'.png',fullPage:true});};
  const raw=()=>p.evaluate(()=>({forms:localStorage.getItem('dataforge_forms'),records:localStorage.getItem('dataforge_records')}));
  const shell=()=>p.evaluate(()=>[document.body,document.querySelector('.app-header'),document.querySelector('.app-content')].map(e=>{const s=getComputedStyle(e);return [s.fontFamily,s.fontSize,s.color,s.backgroundColor,s.marginLeft,s.display];}));

  const setTheme = async (selector, theme) => {
    const control = p.locator(selector);
    if (await control.getAttribute('data-appearance') === theme) await control.locator('[data-theme-toggle]').click();
    await control.locator('[data-theme-toggle]').click();
  };
  try {
    await p.goto(base);await p.waitForFunction(()=>location.hash==='#dashboard');const legacyShell=await shell();
    await p.locator('#btn-create-form-welcome').click();await p.locator('#new-form-name').fill('Coastal fieldwork registration');
    await p.locator('#new-form-description').fill('Join the coastal fieldwork programme. Tell us how you would like to take part and what would help you attend.\n\nUse this local form to record participation details on this device. Include any access requirements in the final question. Review your answers before submitting.');
    await p.locator('#create-form-btn-submit').click();await p.locator('.btn-open-form').first().click();await p.locator('.btn-action-edit').first().click();await p.waitForSelector('#view-builder.active');await p.locator('.builder-add summary').click();
    const types=['text','number','email','date','select','radio','rating','textarea'];
    const labels=['Your name','Number of sessions','Email address','Preferred date','Participation format','Travel preference','How useful was the session?','Access requirements or anything else we should know'];
    for(const [i,type] of types.entries()){
      await p.locator(`[data-field-type="${type}"]`).click();await p.locator('#inspector-label').fill(labels[i]);await p.locator('#inspector-required').check();
      if(type==='number'){await p.locator('#inspector-min').fill('0');await p.locator('#inspector-max').fill('10');await p.locator('#inspector-step').fill('0.5');}
      if(type==='select'||type==='radio'){
        const options=type==='select'?['In person','Online','Written contribution']:['Public transport','Walking or cycling','Other'];
        for(const [n,value] of options.entries())await p.locator('.option-input').nth(n).fill(value);
      }
      if(type==='rating')await p.locator('#inspector-rating-max').selectOption('10');
    }
    await p.locator('#builder-btn-save').click();const initial=await raw();
    const form=await p.evaluate(async()=> (await import('./js/storage.js')).getForms()[0]);const id=form.id;
    // Builder preview is still a separate draft renderer and does not collect a record.
    await p.locator('#builder-btn-preview').click();await p.locator('#preview_field_'+form.fields[0].id).fill('Temporary preview only');await p.keyboard.press('Escape');
    check('builder preview remains detached',JSON.stringify(await raw())===JSON.stringify(initial));
    await p.locator('#builder-btn-back').click();await p.locator('.btn-action-fill').first().click();await p.waitForSelector('#runner-submission-form');check('route entry focuses form heading',await p.locator('#view-fill h1').evaluate(e=>e===document.activeElement));await setTheme('#runner-theme',workflowTheme);
    check('owner toasts do not obscure respondent',!await p.locator('#toast-container').isVisible());
    check('owner navigation and edit controls absent',!await p.locator('.app-header').isVisible()&&!await p.locator('#app-sidebar').isVisible()&&await p.locator('#view-fill a[href*="builder"]').count()===0);
    check('preview answers never enter runner',await p.locator('#field_'+form.fields[0].id).inputValue()==='');
    check('substantial context uses spacious composition',await p.locator('.respondent-layout').getAttribute('data-composition')==='spacious');
    await p.locator('#view-fill h1').focus();await p.keyboard.press('Tab');check('keyboard reaches first question with visible focus',await p.locator('#field_'+form.fields[0].id).evaluate(e=>e===document.activeElement&&getComputedStyle(e).outlineWidth==='3px'&&getComputedStyle(e).outlineStyle==='solid'));
    check('eight questions and native rating group',await p.locator('.respondent-question').count()===8&&await p.locator('#group_'+form.fields[6].id+' input[type=radio]').count()===10);
    check('all controls expose required and error associations',await p.locator('#runner-submission-form input,#runner-submission-form select,#runner-submission-form textarea').evaluateAll(es=>es.every(e=>e.required&&e.getAttribute('aria-describedby')?.includes('error_')&&e.getAttribute('aria-invalid')==='false')));
    const answerValues={text:'Mira Sen',number:'1.5',email:'mira@example.test',date:'2026-11-15',select:'In person',radio:'Public transport',rating:'4',textarea:'Please provide written route instructions and step-free access information.'};
    const fillAll=async()=>{for(const field of form.fields){if(['radio','rating'].includes(field.type))await p.locator(`input[name="${field.id}"][value="${answerValues[field.type]}"]`).check();else if(field.type==='select')await p.locator('#field_'+field.id).selectOption(answerValues.select);else await p.locator('#field_'+field.id).fill(answerValues[field.type]);}};
    const values=()=>p.locator('#runner-submission-form').evaluate(e=>Object.fromEntries(new FormData(e)));
    await p.locator('#field_'+form.fields[0].id).fill(answerValues.text);await p.locator('#runner-btn-submit').click();
    check('validation preserves first answer',await p.locator('#field_'+form.fields[0].id).inputValue()===answerValues.text);
    check('first invalid control focused',await p.locator('#field_'+form.fields[1].id).evaluate(e=>e===document.activeElement));
    check('error summary links and field errors visible',await p.locator('#runner-error-summary').isVisible()&&await p.locator('#runner-error-summary a').count()===7);
    await p.locator('#runner-error-summary a').last().click();check('summary link focuses question without changing route',await p.locator('#field_'+form.fields[7].id).evaluate(e=>e===document.activeElement)&&await p.evaluate(()=>location.hash.startsWith('#fill?id=')));
    await capture('validation-'+workflowTheme);
    await fillAll();await p.locator('#field_'+form.fields[1].id).fill('1.2');await p.locator('#runner-btn-submit').click();
    check('numeric step contract preserved',await p.locator('#field_'+form.fields[1].id).getAttribute('aria-invalid')==='true');
    await p.locator('#field_'+form.fields[1].id).fill('1.3');check('typing still-invalid value retains error',await p.locator('#field_'+form.fields[1].id).getAttribute('aria-invalid')==='true');
    await p.locator('#field_'+form.fields[1].id).fill('1.5');check('corrected answer clears only its error',await p.locator('#field_'+form.fields[1].id).getAttribute('aria-invalid')==='false');
    await p.locator(`input[name="${form.fields[6].id}"][value="4"]`).focus();await p.keyboard.press('ArrowRight');check('native rating keyboard chooses next number',await p.locator(`input[name="${form.fields[6].id}"][value="5"]`).isChecked());await p.keyboard.press('ArrowLeft');
    const entered=await values();
    await p.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='dataforge_records')throw Error('injected quota');return window.originalSet.call(this,key,value);};});
    await p.locator('#runner-btn-submit').click();check('failed submission has no success receipt',await p.locator('#runner-success-title').count()===0&&await p.locator('#runner-btn-submit').isEnabled());
    check('failure guidance visible and focused',(await p.locator('#runner-save-status').textContent()).includes('Your answers are still here')&&await p.locator('#runner-save-status').evaluate(e=>e===document.activeElement));
    check('all eight answers retained on write failure',JSON.stringify(await values())===JSON.stringify(entered));check('failure writes no record or definition',JSON.stringify(await raw())===JSON.stringify(initial));await capture('save-failure-'+workflowTheme);
    await p.evaluate(()=>{Storage.prototype.setItem=window.originalSet;window.previousSubmitForm=document.getElementById('runner-submission-form');});await p.locator('#runner-btn-submit').click();await p.evaluate(()=>window.previousSubmitForm.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    check('retry shows acknowledged local receipt',await p.locator('#runner-success-title').isVisible()&&await p.locator('#runner-success-title').evaluate(e=>e===document.activeElement));
    const stored=await p.evaluate(async id=>(await import('./js/storage.js')).getRecords(id),id);
    check('exactly one record persisted after retry and repeated submit event',stored.length===1);
    check('record format and numeric rating preserved',typeof stored[0].data[form.fields[6].id]==='number'&&stored[0].data[form.fields[6].id]===4&&Object.keys(stored[0].fieldMeta).length===8&&Object.keys(stored[0].data).length===8);
    check('saved forms remain byte-identical',(await raw()).forms===initial.forms);await capture('success-'+workflowTheme);
    const recordBytes=(await raw()).records;
    await p.locator('#btn-submit-another').click();check('submit another starts fresh without writing',Object.values(await values()).every(value=>value==='')&&(await raw()).records===recordBytes);
    await p.reload();await p.waitForSelector('#runner-submission-form');check('record persists on reload',(await raw()).records===recordBytes);
    await fillAll();await p.locator('#runner-btn-reset').click();check('clear answers resets native choices and fields',Object.values(await values()).every(value=>value==='')&&await p.locator('input[type=radio]:checked').count()===0);check('clear focuses first question',await p.locator('#field_'+form.fields[0].id).evaluate(e=>e===document.activeElement));check('clearing never deletes saved records',(await raw()).records===recordBytes);
    // Verify every viewport against the real runner. This does not claim physical-device coverage.
    for(const theme of ['light','dark'])for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1024,768],[1280,800],[1440,1000],[1920,1080]]){
      await p.setViewportSize({width,height});await setTheme('#runner-theme',theme);await p.evaluate(()=>scrollTo(0,0));
      const g=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,columns:getComputedStyle(document.querySelector('.respondent-layout')).gridTemplateColumns,fixedControls:[...document.querySelectorAll('#view-fill button,#view-fill input')].some(e=>getComputedStyle(e).position==='fixed')}));geometry.push({theme,width,height,...g});
      check(theme+' reflow '+width,!g.overflow&&!g.fixedControls);
      if(width===1440){
        const ratios=await p.evaluate(()=>{
          const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
          const lum=xs=>xs.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
          return [...document.querySelectorAll('#view-fill .respondent-title,#view-fill .respondent-description,#view-fill .respondent-meta,#view-fill .df-help,#view-fill .respondent-label,#view-fill .df-input,#view-fill .df-button')].filter(e=>e.getClientRects().length).map(e=>{let b=e;while(b&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)')b=b.parentElement;const a=lum(rgb(getComputedStyle(e).color)),c=lum(rgb(getComputedStyle(b).backgroundColor));return (Math.max(a,c)+.05)/(Math.min(a,c)+.05);});
        });check(theme+' rendered text contrast at least 4.5',ratios.length>10&&ratios.every(n=>n>=4.5));
      }
      if(width===390||width===1440)await capture('after-'+theme+'-'+width);
    }
    await p.setViewportSize({width:390,height:844});await setTheme('#runner-theme',workflowTheme);await p.evaluate(()=>document.documentElement.style.fontSize='200%');check('200 percent root text reflows',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await capture('long-text-'+workflowTheme);await p.evaluate(()=>document.documentElement.style.fontSize='');await p.waitForFunction(()=>getComputedStyle(document.querySelector('.app-header')).fontSize==='14px');
    await p.emulateMedia({forcedColors:'active'});check('forced colors emulation enabled',await p.evaluate(()=>matchMedia('(forced-colors:active)').matches));await p.emulateMedia({forcedColors:'none'});
    await p.setViewportSize({width:844,height:390});await p.locator('#field_'+form.fields[7].id).focus();check('short viewport last question can scroll into view',await p.locator('#field_'+form.fields[7].id).evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.top<innerHeight;}));
    await p.setViewportSize({width:1440,height:1000});await p.goto(base+'#forms');await p.waitForSelector('#view-forms.active');await p.waitForFunction(()=>!document.body.classList.contains('runner-active')&&getComputedStyle(document.querySelector('.app-content')).marginLeft==='240px');check('runner exit restores legacy shell',JSON.stringify(await shell())===JSON.stringify(legacyShell));
    // Empty saved forms expose no owner-editing controls or submission.
    const emptyId=await p.evaluate(async()=>{const s=await import('./js/schema.js'),store=await import('./js/storage.js');const f=s.createDefaultSchema('Empty local form','',[]);store.saveForm(f);return f.id;});await p.goto(base+'#fill?id='+emptyId);await p.waitForSelector('.respondent-unavailable');check('empty form fails closed with no editing control',await p.locator('#runner-btn-submit').count()===0&&await p.locator('#view-fill a[href*="builder"]').count()===0);
    // Compact case uses a saved schema; no response fixtures or fictional public functionality.
    const compact=await p.evaluate(async()=>{const s=await import('./js/schema.js');const store=await import('./js/storage.js');const f=s.createDefaultSchema('Quick attendance','Enter your name to record attendance on this device.',[s.createDefaultField('text')]);store.saveForm(f);return f.id;});
    await p.goto(base+'#fill?id='+compact);await p.waitForSelector('#runner-submission-form');check('short form stays compact',await p.locator('.respondent-layout').getAttribute('data-composition')==='compact');await capture('compact-'+workflowTheme);
    const settings=await context.newPage();
    await settings.goto(base+'#settings');
    await settings.locator('#settings-appearance').selectOption('system');
    await p.waitForFunction(()=>document.getElementById('runner-theme').dataset.preference==='system');
    await settings.close();await p.emulateMedia({colorScheme:'dark'});await p.waitForFunction(()=>document.getElementById('view-fill').dataset.theme==='dark');check('system theme follows dark preference',await p.locator('#view-fill').getAttribute('data-theme')==='dark');await setTheme('#runner-theme','light');await p.emulateMedia({colorScheme:'light'});await p.emulateMedia({colorScheme:'dark'});check('explicit theme wins over system',await p.locator('#view-fill').getAttribute('data-theme')==='light');await setTheme('#runner-theme',workflowTheme);
    await p.evaluate(()=>{const forms=JSON.parse(localStorage.getItem('dataforge_forms'));forms.push({id:'bad_schema',name:'Invalid',fields:[{id:'unsafe"',label:'Bad',type:'text'}]});localStorage.setItem('dataforge_forms',JSON.stringify(forms));});const malformed=await raw();
    await p.goto(base+'#fill?id=bad_schema');await p.waitForSelector('.respondent-unavailable');check('invalid schema fails closed without overwrite',await p.locator('#runner-btn-submit').count()===0&&JSON.stringify(await raw())===JSON.stringify(malformed));
    await p.goto(base+'#fill?id=missing');await p.waitForSelector('.respondent-unavailable');check('missing form does not fall back or create data',await p.locator('#runner-btn-submit').count()===0&&JSON.stringify(await raw())===JSON.stringify(malformed));
    await p.goto(base+'#fill');await p.waitForSelector('.respondent-unavailable');check('no-ID route offers no submission',await p.locator('#runner-btn-submit').count()===0);
    check('no unexpected page errors',errors.length===0);
    const blocked=await page.context().browser().newContext();try{await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked');}}));const b=await blocked.newPage();b.on('pageerror',error=>errors.push(error.message));await b.goto(base+'#fill?id=unreadable');await b.waitForSelector('.respondent-unavailable');check('blocked storage fails closed',await b.locator('#runner-btn-submit').count()===0);}finally{await blocked.close();}
    check('blocked storage has no uncaught errors',errors.length===0);
    return {date:'2026-11-06',workflowTheme,engine:'Chromium',checks,geometry,errors,scope:'Real local UI workflows in isolated contexts; no owner data, pre-seeded responses, backend or physical-device certification. Root-text sizing is not native browser zoom.'};
  } finally {await context.close();}
}
