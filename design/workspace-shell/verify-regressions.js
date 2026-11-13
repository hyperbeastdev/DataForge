// Historical workflow logic retained; adapt only centralized selector/shell expectations.
async page=>{
 const read=async path=>(await page.request.get('http://127.0.0.1:8765/'+path)).text();const reports={};
 for(const [name,path] of [['builder','design/builder-integration/verify-browser.js'],['runner','design/runner-integration/verify-browser.js'],['forms','design/forms-workspace/verify-browser.js']]){
  let src=await read(path);src=src.replaceAll('#builder-theme','#workspace-theme').replaceAll('#forms-theme','#workspace-theme');
  src=src.replace(/await p\.locator\('(#[^']*-theme)'\)\.selectOption\(([^)]+)\)/g,"await setTheme('$1',$2)");
  if(!src.includes('const setTheme ='))src=src.replace('try {', `const setTheme = async (selector, theme) => {const control=p.locator(selector);if(theme==='system'){if(await control.getAttribute('data-preference')!=='system')await control.locator('[data-theme-system]').click();}else{if(await control.getAttribute('data-appearance')===theme)await control.locator('[data-theme-toggle]').click();await control.locator('[data-theme-toggle]').click();}};try {`);
  src=src.replace(/await p\.screenshot\(\{path:[^\n]+?fullPage:true\}\);/g,'void 0;');
  src=src.replace(/const capture=async name=>\{[^\n]+\};/, 'const capture=async()=>{};');
  src=src.replace(/await p\.waitForFunction\(\(\)=>getComputedStyle\(document\.querySelector\('\.app-content'\)\)\.marginLeft==='240px'[^;]+;/g,"await p.waitForFunction(()=>document.body.classList.contains('workspace-active'));");
  src=src.replace(/await p\.waitForFunction\(\(\)=>!document\.body\.classList\.contains\('runner-active'\)[^;]+;/g,"await p.waitForFunction(()=>document.body.classList.contains('workspace-active'));");
  src=src.replace(/await p\.waitForFunction\(\(\)=>getComputedStyle\(document\.querySelector\('\.app-header'\)\)\.fontSize==='14px'\);/g,'');
  src=src.replace("check('legacy shell computed styles unchanged',JSON.stringify(await shellSignature())===JSON.stringify(originalShell))","check('shared shell on return',await p.locator('#workspace-shell').isVisible())");
  src=src.replace("check('runner exit restores legacy shell',JSON.stringify(await shell())===JSON.stringify(legacyShell))","check('shared shell on runner return',await p.locator('#workspace-shell').isVisible())");
  src=src.replace("check('dashboard shell styles unchanged after Forms exit',JSON.stringify(await signature())===JSON.stringify(dashboardStyle))","check('shared shell on Dashboard return',await p.locator('#workspace-shell').isVisible())");
  reports[name]=await new Function('return ('+src+')')()(page);
 }
 return {reports,adaptation:'Only removed page theme-selector IDs and obsolete legacy-shell style expectations adapt to the authorized shared shell. Historical files/captures remain unchanged; all data/validation/guard workflow assertions retained.'};
}
