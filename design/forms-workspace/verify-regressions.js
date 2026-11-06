// Reuse approved browser workflows; only the destination shell expectation changes.
// Historical scripts and captures stay unchanged. Browser tool executes this function.
async page => {
 const root='http://127.0.0.1:8765/';
 const read=async path=>(await page.request.get(root+path)).text();
 let builder=await read('design/builder-integration/verify-browser.js');
 const oldBuilder="await p.waitForFunction(()=>getComputedStyle(document.querySelector('.app-content')).marginLeft==='240px'&&getComputedStyle(document.getElementById('toast-container')).fontSize==='14px');check('legacy shell computed styles unchanged',JSON.stringify(await shellSignature())===JSON.stringify(originalShell));";
 if(!builder.includes(oldBuilder))throw Error('Builder harness changed; review adaptation before running.');
 builder=builder.replace(oldBuilder,"await p.waitForFunction(()=>document.body.classList.contains('forms-active'));check('exit reaches approved Forms shell',await p.locator('#view-forms.df-system').isVisible()&&!await p.locator('.app-header').isVisible());");
 builder=builder.replace(/await p\.screenshot\(\{path:[^\n]+?fullPage:true\}\);/g,'void 0;');
 let runner=await read('design/runner-integration/verify-browser.js');
 const oldRunner="await p.waitForFunction(()=>!document.body.classList.contains('runner-active')&&getComputedStyle(document.querySelector('.app-content')).marginLeft==='240px');check('runner exit restores legacy shell',JSON.stringify(await shell())===JSON.stringify(legacyShell));";
 if(!runner.includes(oldRunner))throw Error('Runner harness changed; review adaptation before running.');
 runner=runner.replace(oldRunner,"await p.waitForFunction(()=>document.body.classList.contains('forms-active'));check('runner exit reaches approved Forms shell',await p.locator('#view-forms.df-system').isVisible()&&!await p.locator('body').evaluate(e=>e.classList.contains('runner-active')));");
 runner=runner.replace(/const capture=async name=>\{[^\n]+\};/,"const capture=async()=>{};");
 const run=source=>new Function('return ('+source+')')()(page);
 return {builder:await run(builder),runner:await run(runner),adaptation:'Only former legacy Forms shell assertions updated to the now-approved Tidal Forms opt-in. All behavioral/contrast/geometry checks retained. Historical screenshot writes suppressed.'};
}
