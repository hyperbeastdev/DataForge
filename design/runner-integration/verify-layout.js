// Isolated browser fixture storage. Main/ preview must run on port 8770.
async page => {
 const c=await page.context().browser().newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const p=await c.newPage(),checks=[],errors=[];
 const base='http://127.0.0.1:8770/app.html';
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 p.on('pageerror',error=>errors.push(error.message));
 try {
  await p.goto(base+'#dashboard');
  const fixtures=await p.evaluate(async()=>{
   const schema=await import('/js/schema.js'),storage=await import('/js/storage.js');
   const descriptions={short:'Register your interest.',multiline:'Venue - Uni-Polis, LPU\nTime - 8:00 AM - 3:00 PM',long:'Tell us how you would like to take part. '.repeat(6),empty:''};
   const result={};
   for(const [kind,description] of Object.entries(descriptions)){
    const field={...schema.createDefaultField('text'),label:'Name',required:true};
    const email={...schema.createDefaultField('email'),label:'Email address'};
    const notes={...schema.createDefaultField('textarea'),label:'Access requirements'};
    const form=schema.createDefaultSchema('Inter-hostel competition',description,[field,email,notes]);
    if(!storage.saveForm(form))throw Error('fixture save failed');result[kind]=form;
   }
   return result;
  });
  const initial=await p.evaluate(()=>[localStorage.getItem('dataforge_forms'),localStorage.getItem('dataforge_records')]);
  for(const theme of ['light','dark']){
   await p.emulateMedia({colorScheme:theme});
   for(const [width,height] of [[320,740],[390,844],[768,1024],[844,390],[1024,768],[1100,800],[1440,1000],[1920,1080]]){
    await p.setViewportSize({width,height});
    for(const kind of ['short','multiline','long','empty']){
     await p.goto(base+'#fill?id='+fixtures[kind].id);
     const expectedSplit=width>=1100&&kind!=='empty';
     const geometry=await p.locator('.respondent-layout').evaluate(e=>{
      const a=e.querySelector('.respondent-context').getBoundingClientRect(),b=e.querySelector('.respondent-form').getBoundingClientRect();
      return {split:b.left>=a.right&&Math.abs(a.top-b.top)<2,stacked:b.top>=a.bottom-1,reflow:document.documentElement.scrollWidth<=innerWidth};
     });
     check(theme+' '+width+' '+kind+' layout',geometry.reflow&&(expectedSplit?geometry.split:geometry.stacked));
     if(kind==='multiline'&&[390,1440].includes(width)){
      await p.locator('.respondent-description').click();
      await p.screenshot({path:'/tmp/dataforge-local-preview/design/runner-integration/evidence/layout-'+theme+'-'+width+'.png'});
     }
    }
   }
  }
  check('layout rendering preserves form and response bytes',await p.evaluate(initial=>localStorage.getItem('dataforge_forms')===initial[0]&&localStorage.getItem('dataforge_records')===initial[1],initial));
  await p.goto(base+'#fill?id='+fixtures.multiline.id);await p.setViewportSize({width:1440,height:1000});
  const field='#field_'+fixtures.multiline.fields[0].id;
  await p.locator('#runner-btn-submit').click();
  check('validation moves focus to required answer',await p.locator(field).evaluate(e=>e===document.activeElement&&e.getAttribute('aria-invalid')==='true'));
  await p.locator(field).fill('Layout verification');
  await p.setViewportSize({width:390,height:844});await p.setViewportSize({width:1440,height:1000});
  check('responsive transitions retain entered answers',await p.locator(field).inputValue()==='Layout verification');
  await p.evaluate(()=>{window.layoutOriginalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='dataforge_records')throw Error('blocked test write');return window.layoutOriginalSet.call(this,key,value);};});
  await p.locator('#runner-btn-submit').click();
  check('failed write retains answer and shows error',await p.locator(field).inputValue()==='Layout verification'&&await p.locator('.respondent-save-status').getAttribute('data-kind')==='error'&&await p.locator('#runner-success-title').count()===0);
  await p.evaluate(()=>Storage.prototype.setItem=window.layoutOriginalSet);
  await p.locator('#runner-btn-submit').click();await p.locator('#runner-success-title').waitFor();
  check('retry persists one real response',await p.evaluate(async id=>(await import('/js/storage.js')).getRecords(id).length===1,fixtures.multiline.id));
  await p.goto(base+'#fill?id='+fixtures.multiline.id);await p.reload();await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  check('enlarged text remains stacked and reflows',await p.locator('.respondent-layout').evaluate(e=>document.documentElement.scrollWidth<=innerWidth&&getComputedStyle(e).display!=='grid'));
  check('no browser exceptions',errors.length===0);
  return {checks,errors};
 }finally{await c.close();}
}
