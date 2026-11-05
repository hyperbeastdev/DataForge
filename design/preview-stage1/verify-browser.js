// Existing browser-tool filename runner; no new browser dependency or application storage.
async (page) => {
  const context=await page.context().browser().newContext({reducedMotion:'reduce'});
  const p=await context.newPage();const errors=[],checks=[],geometry=[];
  p.on('pageerror',e=>errors.push(e.message));
  const check=(name,ok)=>{checks.push({name,passed:!!ok});if(!ok)throw Error(name);};
  const origin='http://127.0.0.1:8765';
  // Compare the legacy page with and without the new sheets in an isolated same-origin fixture.
  await p.goto(origin+'/main/_preview.html');
  const legacy=await p.evaluate(async()=>{
    const frame=document.createElement('iframe');document.body.append(frame);
    const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><link rel="stylesheet" href="/main/css/tokens.css"><link rel="stylesheet" href="/main/css/base.css"><link rel="stylesheet" href="/main/css/components.css"><button class="btn btn-primary">Legacy</button><input class="form-input" value="Legacy">');doc.close();
    await Promise.all([...doc.querySelectorAll('link')].map(l=>new Promise(resolve=>{if(l.sheet)resolve();else l.onload=resolve;})));
    const sample=()=>[...doc.querySelectorAll('button,input')].map(e=>{const s=frame.contentWindow.getComputedStyle(e);return [s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.fontWeight,s.borderColor,s.minHeight];});
    const before=sample();
    for(const href of ['/main/css/tidal/tokens.css','/main/css/tidal/components.css','/main/css/tidal/preview.css']){const link=doc.createElement('link');link.rel='stylesheet';link.href=href;doc.head.append(link);await new Promise(resolve=>link.onload=resolve);}
    const after=sample();frame.remove();return {before,after};
  });
  check('legacy styles outside opt-in boundary unchanged',JSON.stringify(legacy.before)===JSON.stringify(legacy.after));
  await p.emulateMedia({colorScheme:'dark'});await p.waitForFunction(()=>document.body.dataset.theme==='dark');check('system preference',await p.locator('body').getAttribute('data-theme')==='dark');
  for(const theme of ['light','dark']){
    for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1024,768],[1440,1000],[1920,1080]]){
      await p.setViewportSize({width,height});await p.goto(origin+'/main/_preview.html?theme='+theme);
      geometry.push({theme,width,height,...await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,tableScroll:document.querySelector('.df-table-region').scrollWidth>document.querySelector('.df-table-region').clientWidth}))});
      if(width===320||width===844){await p.locator('#preview-open-dialog').click();check(theme+' dialog fits '+width,await p.locator('#preview-dialog').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}));await p.keyboard.press('Escape');}
      if(width===390||width===1440)await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/preview-stage1/evidence/after-${theme}-${width}.png`,fullPage:true});
    }
    await p.setViewportSize({width:390,height:844});await p.goto(origin+'/main/_preview.html?theme='+theme);
    await p.keyboard.press('Tab');check(theme+' skip link',await p.locator('.preview-skip').evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Enter');check(theme+' skip target',await p.locator('#preview-main').evaluate(e=>e===document.activeElement));
    check(theme+' buttons weight 600',await p.locator('.btn-primary').first().evaluate(e=>getComputedStyle(e).fontWeight==='600'));
    check(theme+' controls have labels',await p.locator('input:not([type=radio]):not([type=checkbox]),select,textarea').evaluateAll(es=>es.every(e=>e.labels.length||e.getAttribute('aria-label'))));
    const contrastFailures=await p.evaluate(()=>{
      const values=s=>s.match(/[\d.]+/g).map(Number);
      const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
      return [...document.querySelectorAll('.preview-section-desc,.form-hint,.form-error,.btn-primary:not(:disabled),.sidebar-link,.badge')].filter(e=>e.getBoundingClientRect().height).flatMap(e=>{
        let background=e;while(background&&getComputedStyle(background).backgroundColor==='rgba(0, 0, 0, 0)')background=background.parentElement;
        const a=luminance(values(getComputedStyle(e).color)),b=luminance(values(getComputedStyle(background||document.body).backgroundColor));const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        return ratio>=4.5?[]:[{text:e.textContent.trim().slice(0,40),ratio}];
      });
    });
    check(theme+' rendered text contrast',contrastFailures.length===0);
    check(theme+' disabled controls',await p.locator('.df-input:disabled').first().isDisabled());
    await p.locator('#preview-field-2').fill('bad@');await p.locator('#preview-check-email').click();
    check(theme+' invalid retained and focused',await p.locator('#preview-field-2').evaluate(e=>e===document.activeElement&&e.value==='bad@'&&e.getAttribute('aria-invalid')==='true'));
    await p.locator('#preview-field-2').fill('a@example.test');await p.locator('#preview-check-email').click();
    check(theme+' recovery clears error',!await p.locator('#preview-field-2-error').isVisible()&&!await p.locator('#preview-field-2').evaluate(e=>e.classList.contains('input-error')));
    const stable=await p.locator('#preview-field-2').evaluate(e=>{const read=()=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [r.width,r.height,e.clientWidth,e.clientHeight,s.borderTopWidth,s.paddingLeft];};const before=read();e.setAttribute('aria-invalid','true');const after=read();e.setAttribute('aria-invalid','false');return JSON.stringify(before)===JSON.stringify(after);});
    check(theme+' stable error geometry',stable);
    await p.locator('input[name=payment]').first().focus();await p.keyboard.press('ArrowDown');check(theme+' native radio keyboard',await p.locator('input[name=payment]').nth(1).isChecked());
    await p.locator('#preview-open-dialog').click();check(theme+' safe dialog focus',await p.getByRole('button',{name:'Keep example'}).evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Shift+Tab');check(theme+' dialog wraps',await p.getByRole('button',{name:'Confirm example'}).evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Escape');check(theme+' dialog escape and return',!await p.locator('#preview-dialog').isVisible()&&await p.locator('#preview-open-dialog').evaluate(e=>e===document.activeElement));
    await p.locator('#preview-open-dialog').click();await p.getByRole('button',{name:'Confirm example'}).click();await p.waitForFunction(()=>document.getElementById('preview-status').textContent.includes('Nothing deleted'));check(theme+' confirm honest', (await p.locator('#preview-status').textContent()).includes('Nothing deleted'));
    await p.locator('#preview-open-dialog').click();await p.keyboard.press('Escape');await p.waitForFunction(()=>document.getElementById('preview-status').textContent.includes('cancelled'));check(theme+' escape after confirm cancels', (await p.locator('#preview-status').textContent()).includes('cancelled'));
    // Actual descendants of the retained table must keep the complete ring inside the scrollport.
    for(const index of [0,5]){if(index===0)await p.locator('.df-table-region').focus();else await p.locator('.table-actions button').nth(index-1).focus();await p.keyboard.press('Tab');check(theme+' table focus '+index,await p.locator('.table-actions button').nth(index).evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),region=e.closest('.df-table-region'),b=region.getBoundingClientRect();return s.outlineStyle==='solid'&&parseFloat(s.outlineOffset)<=-3&&r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom;}));}
    await p.locator('#preview-field-7').fill('Long access request: '+ 'Please confirm a step-free route and written instructions. '.repeat(12));
    await p.evaluate(()=>{document.querySelector('label[for="preview-field-7"]').textContent='Describe any access requirements, scheduling constraints, or additional information that would help the organiser prepare for your attendance';document.documentElement.style.fontSize='200%';});
    check(theme+' 200 percent text and long content reflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/preview-stage1/evidence/after-${theme}-text-200.png`,fullPage:true});
    await p.evaluate(()=>document.documentElement.style.fontSize='');
    await p.emulateMedia({forcedColors:'active'});check(theme+' forced colors',await p.evaluate(()=>matchMedia('(forced-colors:active)').matches));await p.emulateMedia({forcedColors:'none'});
    check(theme+' stored data untouched',await p.evaluate(()=>localStorage.length===0&&sessionStorage.length===0));
  }
  check('no page overflow',geometry.every(x=>!x.overflow));check('no script errors',errors.length===0);
  await context.close();return {geometry,checks,errors,legacy,date:'2026-11-06',scope:'Chromium viewport, keyboard and text-scaling verification; not native browser-menu zoom or assistive-technology certification'};
}
