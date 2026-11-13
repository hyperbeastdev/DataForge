// Run via the existing Playwright tool against main/ on port 8770.
async page => {
 const browser=page.context().browser(),c=await browser.newContext({viewport:{width:1440,height:1000},colorScheme:'light',reducedMotion:'no-preference'}),p=await c.newPage();
 const checks=[],errors=[];const base='http://127.0.0.1:8770/';
 const check=(name,value)=>{checks.push({name,passed:!!value});if(!value)throw Error(name);};
 const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const toggle=()=>p.locator('.theme-control:visible [data-theme-toggle]').click();
 p.on('pageerror',e=>errors.push(e.message));
 try {
  await p.goto(base);check('System default without initial storage write',await p.locator('#landing-theme').getAttribute('data-preference')==='system'&&await p.evaluate(()=>localStorage.length===0));
  await p.evaluate(()=>localStorage.setItem('dataforge_settings',JSON.stringify({theme:'system',recordsPerPage:73,custom:{keep:true}})));
  await toggle();check('landing dark theme explicitly selected',await p.locator('html').getAttribute('data-theme')==='dark');
  check('theme switch animates SVG rotation',await p.locator('#landing-theme .theme-icon').evaluateAll(icons=>icons.some(icon=>icon.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.transform?.includes('rotate'))))));
  check('theme writes retain unrelated settings',await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dataforge_settings'));return s.theme==='dark'&&s.recordsPerPage===73&&s.custom.keep;}));
  await p.reload();check('landing reload keeps explicit choice',await p.locator('html').getAttribute('data-theme')==='dark');
  await p.emulateMedia({colorScheme:'light'});check('explicit choice overrides OS',await p.locator('html').getAttribute('data-theme')==='dark');
  const iconOnly=()=>p.locator('.theme-control:visible').evaluate(e=>e.querySelectorAll('button').length===1&&!e.textContent.trim());
  check('manual landing theme keeps one icon only',await iconOnly());
  await p.goto(base+'app.html#settings');
  const appearance=p.getByLabel('Appearance',{exact:true});
  check('Settings reflects saved override',await appearance.inputValue()==='dark'&&await iconOnly());
  await appearance.selectOption('system');
  await p.goto(base);
  check('Settings restores automatic appearance on landing',await p.locator('#landing-theme').getAttribute('data-preference')==='system'&&await p.locator('html').getAttribute('data-theme')==='light'&&await iconOnly());
  await p.emulateMedia({colorScheme:'dark'});await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');check('System responds to OS changes',true);
  for(const theme of ['light','dark']) {
   await p.emulateMedia({colorScheme:theme});
   for(const [width,height] of [[320,932],[390,932],[1440,1000]]) {
    await p.setViewportSize({width,height});await p.goto(base);await settle();
    for(const progress of [.48,.51,.56,.59,.599,.60,.61,.59,.56]) {
     await p.evaluate(progress=>{const t=document.querySelector('.film-track'),s=document.querySelector('.film-sticky');scrollTo(0,t.getBoundingClientRect().top+scrollY+progress*(t.offsetHeight-s.offsetHeight));},progress);await settle();
     const state=await p.evaluate(()=>{const menu=document.querySelector('.demo-options'),r=menu.getBoundingClientRect();const visible=getComputedStyle(menu).visibility==='visible';return {visible,front:!visible||[.2,.5,.8].every(y=>menu.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*y))),opaque:getComputedStyle(menu).backgroundColor,notes:document.querySelector('[data-value="notes"]').textContent};});
     check(theme+' '+width+' intermediate '+progress,state.front&&(!state.visible||state.notes===''));
    }
    if(width===390||width===1440)await p.screenshot({path:'/tmp/dataforge-launch/design/flagship-launch/evidence/menu-'+theme+'-'+width+'.png'});
   }
  }
  await p.setViewportSize({width:1440,height:1000});await p.goto(base);await toggle();
  await p.emulateMedia({reducedMotion:'reduce'});await settle();
  check('enabling reduced motion cancels icon animation',await p.locator('.theme-icon').evaluateAll(es=>es.every(e=>e.getAnimations().every(a=>a.playState!=='running'))));
  await toggle();check('reduced motion toggle stays static',await p.locator('.theme-icon').evaluateAll(es=>es.every(e=>e.getAnimations().length===0)));
  await p.locator('.mast .button').click();await p.locator('#view-dashboard.active').waitFor();await p.locator('#workspace-theme [data-theme-toggle]').waitFor();
  check('workspace has icon control and no theme select',await p.locator('#workspace-theme [data-theme-toggle]').isVisible()&&await p.locator('#workspace-theme select').count()===0);
  const current=await p.locator('#workspace-theme').getAttribute('data-appearance');await toggle();check('workspace toggle applies shared theme',await p.locator('#workspace-shell').getAttribute('data-theme')!==current);
  await p.screenshot({path:'/tmp/dataforge-launch/design/flagship-launch/evidence/workspace-theme.png'});
  const id=await p.evaluate(async()=>{const s=await import('/js/schema.js'),store=await import('/js/storage.js');const f=s.createDefaultSchema('Theme regression','Synthetic test',[{...s.createDefaultField('text'),label:'Name',required:true}]);if(!store.saveForm(f))throw Error('save failed');return f.id;});
  const before=await p.evaluate(()=>({forms:localStorage.getItem('dataforge_forms'),records:localStorage.getItem('dataforge_records')}));
  await p.goto(base+'app.html#fill?id='+id);await p.locator('#view-fill input').fill('Retained answer');await toggle();
  check('runner header keeps one icon only',await iconOnly());
  check('runner answers survive theme change',await p.locator('#view-fill input').inputValue()==='Retained answer');
  check('runner retains respondent-only shell',!await p.locator('#workspace-shell').isVisible()&&await p.locator('#runner-theme [data-theme-toggle]').isVisible());
  check('theme changes preserve form and response bytes',await p.evaluate(before=>localStorage.getItem('dataforge_forms')===before.forms&&localStorage.getItem('dataforge_records')===before.records,before));
  await p.screenshot({path:'/tmp/dataforge-launch/design/flagship-launch/evidence/runner-theme.png'});
  await p.goto(base);const saved=await p.evaluate(()=>localStorage.getItem('dataforge_settings'));
  await p.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='dataforge_settings')throw Error('blocked');return window.originalSet.call(this,k,v);};});
  await toggle();check('failed preference save remains truthful',await p.locator('[data-theme-status]').innerText().then(t=>t.includes('session only'))&&await p.evaluate(saved=>localStorage.getItem('dataforge_settings')===saved,saved));
  await p.evaluate(()=>Storage.prototype.setItem=window.originalSet);await p.locator('[data-theme-retry]').click();
  check('retry persists selected theme and restores toggle focus',await p.locator('[data-theme-toggle]').evaluate(e=>e===document.activeElement)&&await p.evaluate(()=>JSON.parse(localStorage.getItem('dataforge_settings')).theme===document.querySelector('.theme-control').dataset.preference));
  await p.evaluate(()=>localStorage.setItem('dataforge_settings','{broken'));await p.reload();await toggle();
  check('malformed settings are never overwritten',await p.evaluate(()=>localStorage.getItem('dataforge_settings')==='{broken')&&(await p.locator('[data-theme-status]').innerText()).includes('session only'));
  await p.evaluate(()=>localStorage.removeItem('dataforge_settings'));await p.reload();
  for(const theme of ['light','dark']) {
   await p.emulateMedia({colorScheme:theme});
   for(const [width,height] of [[320,740],[390,844],[844,390],[1440,1000]]) {
    await p.setViewportSize({width,height});await p.goto(base);await toggle();
    check(theme+' header '+width+' fits with icon alone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
  }
  await p.setViewportSize({width:390,height:844});await p.goto(base);await p.evaluate(()=>document.documentElement.style.fontSize='200%');await toggle();
  check('theme header reflows at 200% text',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(base);await p.locator('[data-theme-toggle]').focus();await p.keyboard.press('Enter');check('keyboard toggle retains focus and accessible action',await p.locator('[data-theme-toggle]').evaluate(e=>e===document.activeElement&&e.getAttribute('aria-label').includes('Switch to')));
  await p.emulateMedia({reducedMotion:'no-preference'});await toggle();await toggle();await toggle();await p.evaluate(async()=>{await Promise.all([...document.querySelectorAll('.theme-icon')].flatMap(e=>e.getAnimations().map(a=>a.finished.catch(()=>{}))));});
  check('rapid theme toggles finish with one visible icon',await p.locator('.theme-icon').evaluateAll(es=>es.filter(e=>getComputedStyle(e).opacity==='1').length===1));
  check('no browser errors',errors.length===0);
 } finally {await c.close();}
 return {checks,errors};
};
