// Run with the existing Playwright browser tool's filename option; no repository dependency.
async (page) => {
  const context = await page.context().browser().newContext({ reducedMotion:'reduce' });
  const p = await context.newPage();
  const errors=[];const requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  const geometry=[], checks=[];
  const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
  await p.goto('http://127.0.0.1:8765/design/system/');
  await p.emulateMedia({colorScheme:'dark'});await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');check('system follows dark',await p.locator('html').getAttribute('data-theme')==='dark');
  await p.locator('#theme').selectOption('light');await p.emulateMedia({colorScheme:'light'});await p.emulateMedia({colorScheme:'dark'});check('explicit theme wins',await p.locator('html').getAttribute('data-theme')==='light');
  for(const theme of ['light','dark']) {
    for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1024,768],[1280,800],[1440,1000],[1920,1080]]) {
      await p.setViewportSize({width,height});await p.goto(`http://127.0.0.1:8765/design/system/?theme=${theme}`);
      for(const columns of [3,8,20]) {
        await p.locator('#column-count').selectOption(String(columns));
        geometry.push({theme,width,height,columns,...await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,tableScroll:document.querySelector('.df-table-region').scrollWidth>document.querySelector('.df-table-region').clientWidth}))});
      }
      if(width===390||width===1440)await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/system/evidence/${theme}-${width}.png`,fullPage:true});
    }
    await p.setViewportSize({width:390,height:844});await p.goto(`http://127.0.0.1:8765/design/system/?theme=${theme}`);
    for(const correctionWidth of [390,1440]) {
    await p.setViewportSize({width:correctionWidth,height:844});
    // Typography, border geometry and scroll-edge focus are browser contracts, not CSS text matching.
    check(theme+' '+correctionWidth+' button label weight',await p.locator('#primary-demo').evaluate(e=>getComputedStyle(e).fontWeight===getComputedStyle(e).getPropertyValue('--df-weight-label').trim()));
    const geometryStable=await p.evaluate(()=>{
      return [...document.querySelectorAll('#email,#question-label,input[type=number],#theme')].every(input=>{
      const metrics=()=>{const r=input.getBoundingClientRect(),s=getComputedStyle(input);return [r.x,r.y,r.width,r.height,s.borderTopWidth,s.borderLeftWidth,s.paddingTop,s.paddingLeft,input.clientWidth,input.clientHeight];};
      const before=metrics(); input.setAttribute('aria-invalid','true'); const invalid=metrics();
      input.setAttribute('aria-invalid','false'); const restored=metrics();
      return JSON.stringify(before)===JSON.stringify(invalid)&&JSON.stringify(before)===JSON.stringify(restored);
      });
    });
    check(theme+' '+correctionWidth+' error border preserves input geometry',geometryStable);
    }
    await p.setViewportSize({width:390,height:844});
    await p.keyboard.press('Tab');check(theme+' skip link',await p.locator('.demo-skip').evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Enter');check(theme+' skip target',await p.locator('#content').evaluate(e=>e===document.activeElement));
    await p.locator('#email').fill('broken');await p.getByRole('button',{name:'Check email example'}).click();
    check(theme+' invalid email focus and association',await p.locator('#email').evaluate(e=>e===document.activeElement&&e.getAttribute('aria-invalid')==='true'&&e.getAttribute('aria-describedby').includes('email-error')));
    check(theme+' input retained',await p.locator('#email').inputValue()==='broken');
    await p.locator('#email').fill('a@example.test');await p.getByRole('button',{name:'Check email example'}).click();check(theme+' correction clears error',!await p.locator('#email-error').isVisible());
    await p.locator('input[name=session]').first().focus();await p.keyboard.press('ArrowDown');check(theme+' radio arrows',await p.locator('input[name=session]').nth(1).isChecked());
    await p.locator('[data-select="1"]').click();await p.locator('#question-label').fill('Long label with <script>literal text</script> and access requirements');
    check(theme+' safe synchronized text',(await p.locator('[data-select="1"]').textContent()).includes('<script>literal text</script>'));
    await p.locator('#mode').click();check(theme+' preview isolates editing',await p.locator('[data-select="1"]').isDisabled()&&await p.locator('#preview input').count()===1);
    await p.locator('#preview input').fill('Temporary answer');await p.locator('#mode').click();check(theme+' draft survives preview',(await p.locator('#question-label').inputValue()).includes('access requirements'));
    await p.locator('#question-label').fill('');await p.locator('[data-select="0"]').click();await p.locator('#mode').click();check(theme+' first invalid question restored',await p.locator('#question-label').inputValue()===''&&await p.locator('#question-error').isVisible());
    for(const state of ['empty','loading','error','denied','closed','invalid']) {await p.locator('#state').selectOption(state);check(theme+' state '+state,(await p.locator('#state-example').textContent()).trim().length>10);}
    await p.locator('#open-dialog').click();check(theme+' dialog safe initial focus',await p.getByRole('button',{name:'Keep editing'}).evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Shift+Tab');check(theme+' dialog focus contained',await p.locator('#dialog').evaluate(e=>e.contains(document.activeElement)));
    await p.keyboard.press('Escape');check(theme+' escape returns focus',await p.locator('#open-dialog').evaluate(e=>e===document.activeElement)&&!await p.locator('#dialog').isVisible());
    check(theme+' opaque focus token',await p.locator('#open-dialog').evaluate(e=>{e.focus();return getComputedStyle(e).outlineStyle==='solid'&&getComputedStyle(e).outlineWidth==='3px';}));
    await p.evaluate(()=>document.documentElement.style.fontSize='200%');
    check(theme+' 200 percent text reflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/system/evidence/${theme}-text-200.png`,fullPage:true});
    await p.evaluate(()=>document.documentElement.style.fontSize='');
    await p.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
    check(theme+' forced colors and reduced motion',await p.evaluate(()=>matchMedia('(forced-colors:active)').matches&&getComputedStyle(document.documentElement).getPropertyValue('--df-fast').trim()==='0ms'));
    await p.emulateMedia({forcedColors:'none'});
    await p.locator('#column-count').selectOption('20');
    await p.evaluate(()=>{
      const region=document.querySelector('.df-table-region');
      const fixture=document.createElement('div'); fixture.id='focus-edge-fixture';fixture.style.cssText='display:flex;justify-content:space-between;width:100%;min-width:1200px;';
      for(const side of ['start','end']){const button=document.createElement('button');button.type='button';button.className=side==='start'?'df-button df-button--primary':'df-button';button.id='focus-'+side;button.textContent='Edge '+side;fixture.append(button);}
      region.prepend(fixture);
    });
    await p.locator('.df-table-region').focus();
    for(const side of ['start','end']){
      await p.keyboard.press('Tab');
      check(theme+' '+side+' scroll-edge focus fully inside',await p.locator('#focus-'+side).evaluate(e=>{
        const r=e.getBoundingClientRect(),s=getComputedStyle(e),region=e.closest('.df-table-region'),v=region.getBoundingClientRect();
        const width=parseFloat(s.outlineWidth),offset=parseFloat(s.outlineOffset);
        const outside=width+offset;
        return (!e.classList.contains('df-button--primary')||s.outlineColor===s.color)&&e.matches(':focus-visible')&&s.outlineStyle==='solid'&&width>=3&&offset<=-width&&r.left-outside>=v.left+region.clientLeft-.5&&r.right+outside<=v.left+region.clientLeft+region.clientWidth+.5&&r.top-outside>=v.top+region.clientTop-.5&&r.bottom+outside<=v.top+region.clientTop+region.clientHeight+.5;
      }));
      await p.locator('#focus-'+side).screenshot({path:`/Users/hyperbeast/Public/Data Forge/design/system/evidence/${theme}-focus-${side}.png`});
    }
    await p.evaluate(()=>document.getElementById('focus-edge-fixture').remove());
    check(theme+' storage untouched',await p.evaluate(()=>localStorage.length===0&&sessionStorage.length===0));
  }
  check('no geometry overflow',geometry.every(x=>!x.overflow));check('no page errors',errors.length===0);check('no external requests',requests.every(u=>u.startsWith('http://127.0.0.1:8765/')));
  const result={date:'2026-11-06',engine:'Chromium',geometry,checks,errors,scope:'Isolated component reference; 200% root text scaling and 320px reflow, not native browser zoom or screen-reader certification'};
  await context.close();return result;
}
