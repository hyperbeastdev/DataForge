// Uses isolated fixture storage and the main/ preview on port 8770.
async page => {
 const c=await page.context().browser().newContext({viewport:{width:1440,height:900}});
 const p=await c.newPage(),checks=[],errors=[];
 const base='http://127.0.0.1:8770/';
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 p.on('pageerror',error=>errors.push(error.message));
 p.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
 const inspect=async(theme,label)=>{
  const state=await p.locator('.df-brand:visible').evaluateAll(async elements=>{
   const result=[];
   for(const element of elements){
    await Promise.all([...element.querySelectorAll('img')].map(image=>image.decode()));
    const images=[...element.querySelectorAll('img')];
    const visible=images.filter(image=>getComputedStyle(image).visibility==='visible');
    const r=element.getBoundingClientRect();
    result.push({named:element.getAttribute('aria-label')==='DataForge',count:visible.length,theme:visible[0]?.className,loaded:images.every(image=>image.naturalWidth>0),fits:r.left>=0&&r.right<=innerWidth});
   }
   return result;
  });
  check(label+' correct loaded logo and accessible name',state.length>0&&state.every(s=>s.named&&s.count===1&&s.theme==='df-brand-'+theme&&s.loaded&&s.fits));
  check(label+' page reflows',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 };
 try {
  await p.goto(base+'app.html#dashboard');
  const id=await p.evaluate(async()=>{
   const schema=await import('/js/schema.js'),storage=await import('/js/storage.js');
   const form=schema.createDefaultSchema('Brand verification','Synthetic browser fixture',[schema.createDefaultField('text')]);
   if(!storage.saveForm(form))throw Error('fixture save failed');return form.id;
  });
  const bytes=await p.evaluate(()=>[localStorage.getItem('dataforge_forms'),localStorage.getItem('dataforge_records')]);
  for(const theme of ['light','dark']){
   await p.emulateMedia({colorScheme:theme});
   for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1440,900],[1920,1080]]){
    await p.setViewportSize({width,height});
    for(const [route,url] of [['landing',base],['workspace',base+'app.html#dashboard'],['runner',base+'app.html#fill?id='+id]]){
     await p.goto(url);
     await inspect(theme,theme+' '+width+' '+route);
     if([390,1440].includes(width))await p.screenshot({path:'/tmp/dataforge-launch/design/brand-assets/evidence/'+route+'-'+theme+'-'+width+'.png'});
    }
   }
  }
  await p.goto(base+'app.html#dashboard');await p.setViewportSize({width:1440,height:900});
  await p.locator('#workspace-theme [data-theme-toggle]').click();
  await inspect('light','explicit Light overrides dark OS');
  await p.reload();await inspect('light','explicit choice retained on reload');
  if(await p.locator('#forms-nav-summary').isVisible())await p.locator('#forms-nav-summary').click();
  await p.locator('#workspace-shell [data-route="settings"]').click();
  await p.locator('#settings-appearance').selectOption('system');
  await inspect('dark','restore device appearance');
  await p.locator('.workspace-wordmark').focus();await p.keyboard.press('Enter');
  check('brand link returns to Dashboard by keyboard',await p.locator('#view-dashboard').isVisible());
  await p.goto(base+'app.html#builder?id='+id);await inspect('dark','builder shared branding');
  await p.goto(base+'app.html#responses');await inspect('dark','Responses shared branding');
  await p.goto(base+'_preview.html');await p.locator('#preview-theme').selectOption('light');await inspect('light','component preview own Light theme overrides ancestor');
  await p.locator('#preview-theme').selectOption('dark');await inspect('dark','component preview Dark variant');
  check('branding and navigation preserve form/record bytes',await p.evaluate(bytes=>localStorage.getItem('dataforge_forms')===bytes[0]&&localStorage.getItem('dataforge_records')===bytes[1],bytes));
  check('favicon and touch icon load',await p.evaluate(async()=>{const icons=['media/brand/favicon.svg','media/brand/apple-touch-icon.png'];return(await Promise.all(icons.map(url=>fetch(url).then(r=>r.ok)))).every(Boolean);}));
  for(const theme of ['light','dark']){
   const staticContext=await page.context().browser().newContext({javaScriptEnabled:false,colorScheme:theme});
   try{
    const staticPage=await staticContext.newPage();await staticPage.goto(base);
    check(theme+' logo works before JavaScript',await staticPage.locator('.mast .df-brand-'+theme).evaluate(e=>getComputedStyle(e).visibility==='visible'&&e.naturalWidth>0));
   }finally{await staticContext.close();}
  }
  check('no browser or asset errors',errors.length===0);
  return {checks,errors};
 }finally{await c.close();}
}
