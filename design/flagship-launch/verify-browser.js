// Pass this function as `code` to the existing Playwright tool; no project dependency.
// Start main/ on 127.0.0.1:8770. Evidence path can be changed for another checkout.
async (page) => {
  const browser = page.context().browser();
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const p = await context.newPage();
  const checks = [], geometry = [], errors = [];
  const base = 'http://127.0.0.1:8770/';
  const output = '/tmp/dataforge-local-preview/design/flagship-launch/evidence/';
  const check = (name, passed) => { checks.push({ name, passed: Boolean(passed) }); if (!passed) throw Error(name); };
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  p.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  const decode = () => p.evaluate(async () => { for (const img of document.images) img.loading = 'eager'; await Promise.all([...document.images].map(img => img.decode())); });
  async function scrollTo(progress) {
    await p.evaluate(progress => {
      const track = document.querySelector('.film-track'), sticky = document.querySelector('.film-sticky');
      window.scrollTo(0, track.getBoundingClientRect().top + scrollY + progress * (track.offsetHeight - sticky.offsetHeight));
    }, progress);
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  try {
    for (const theme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: theme, reducedMotion: 'no-preference' });
      for (const [width, height] of [[320,740],[390,844],[430,932],[768,1024],[844,390],[1024,768],[1280,800],[1440,900],[1920,1080]]) {
        await p.setViewportSize({ width, height }); await p.goto(base); await decode();
        for (let scene = 0; scene < 6; scene++) {
          await p.locator('[data-scene="' + scene + '"]').click();
          const g = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth,
            pinned: document.querySelector('.film').classList.contains('is-pinned'),
            height: document.querySelector('.film-sticky').offsetHeight,
            active: document.querySelector('.scene-nav [aria-current]')?.dataset.scene }));
          geometry.push({ theme, width, height, scene, ...g });
          check(theme + ' ' + width + ' scene ' + scene, !g.overflow && g.active === String(scene) && (!g.pinned || g.height < height));
        }
        check(theme + ' ' + width + ' record answers have no input borders', await p.locator('.is-record .demo-input').evaluateAll(nodes => nodes.length === 3 && nodes.every(node => getComputedStyle(node).borderTopColor === 'rgba(0, 0, 0, 0)')));
        await p.locator('[data-scene="2"]').click();
        check(theme + ' ' + width + ' returning to Fill restores control borders', await p.locator('.demo-input').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).borderTopColor !== 'rgba(0, 0, 0, 0)')));
        await p.locator('[data-scene="5"]').click();
        check(theme + ' ' + width + ' completed record values', await p.locator('[data-value="notes"]').innerText() === 'Step-free route if available.');
        if (width === 390 || width === 1440) {
          await p.screenshot({ path: output + theme + '-' + width + '-record.png' });
          await p.locator('[data-scene="3"]').click();
          await p.screenshot({ path: output + theme + '-' + width + '.png' });
        }
      }
      // Short laptop viewports previously disabled playback even with motion enabled.
      for (const [width, height] of [[1366, 768], [1280, 720]]) {
        await p.setViewportSize({ width, height });
        await p.goto(base);
        await p.locator('.film.is-pinned').waitFor({ timeout: 3000 });
        await scrollTo(.39);
        check(theme + ' ' + width + '×' + height + ' scroll types the name',
          await p.locator('[data-value="name"]').textContent() === 'Sam ');
        check(theme + ' ' + width + '×' + height + ' scroll updates scene text',
          await p.locator('#scene-title').textContent() === 'Make room for an answer.');
        await scrollTo(1);
        check(theme + ' ' + width + '×' + height + ' scroll reaches the record',
          await p.locator('.demo-sheet.is-record').count() === 1);
      }
      await p.setViewportSize({ width: 1280, height: 580 });
      await p.goto(base);
      await p.locator('html[data-enhanced]').waitFor();
      check(theme + ' short viewport gives scene instructions',
        (await p.locator('#walkthrough-instructions').textContent()).startsWith('Choose a scene')
        && !await p.locator('.scroll-cue').isVisible());
      await p.locator('[data-scene="5"]').click();
      check(theme + ' short viewport shows complete record',
        await p.locator('[data-value="notes"]').textContent() === 'Step-free route if available.');
      await p.setViewportSize({ width: 1280, height: 800 }); await p.goto(base);
      await p.waitForFunction(() => document.querySelector('.film').classList.contains('is-pinned'));
      for (const [progress, text] of [[.39, 'Sam '],[.44,'Sam Lee'],[.1,''],[.44,'Sam Lee']]) {
        await scrollTo(progress);
        check(theme + ' scroll types and reverses ' + progress, await p.locator('[data-value="name"]').textContent() === text);
      }
      await scrollTo(.51); check(theme + ' scroll opens options', await p.locator('.demo-options').isVisible());
      await scrollTo(.57); check(theme + ' scroll selects session', await p.locator('[data-value="session"]').textContent() === 'Afternoon');
      await scrollTo(.81); check(theme + ' demonstration receipt', await p.locator('.demo-receipt').isVisible());
      await scrollTo(1); check(theme + ' scroll reaches record', await p.locator('.demo-sheet').evaluate(el => el.classList.contains('is-record')));
      check(theme + ' demo never writes storage', await p.evaluate(() => localStorage.length === 0 && sessionStorage.length === 0));
      await p.goto(base); await p.keyboard.press('Tab'); check(theme + ' skip focus', await p.locator('.skip').evaluate(el => el === document.activeElement));
      await p.keyboard.press('Enter'); check(theme + ' main focus', await p.locator('#main').evaluate(el => el === document.activeElement));
      await p.locator('[data-scene="1"]').focus(); await p.keyboard.press('Enter');
      check(theme + ' keyboard scene and focus retention', await p.locator('[data-scene="1"]').evaluate(el => el === document.activeElement && el.getAttribute('aria-current') === 'step'));
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.waitForFunction(() => !document.querySelector('.film').classList.contains('is-pinned'));
      await p.locator('[data-scene="3"]').click();
      check(theme + ' reduced motion complete value', await p.locator('[data-value="notes"]').textContent() === 'Step-free route if available.');
      check(theme + ' reduced motion static transforms', await p.locator('.demo-sheet').evaluate(el => getComputedStyle(el).transform === 'none'));
      await p.locator('[data-scene="5"]').click();
      check(theme + ' reduced motion record answers use static layout', await p.locator('.demo-input').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).transform === 'none')));
      check(theme + ' reduced motion no active animations', await p.evaluate(() => document.getAnimations().every(a => a.playState !== 'running')));
      await p.setViewportSize({ width: 390, height: 844 });
      await p.evaluate(() => document.documentElement.style.fontSize = '200%');
      for (let scene = 0; scene < 6; scene++) {
        await p.locator('[data-scene="' + scene + '"]').click();
        check(theme + ' enlarged text scene ' + scene, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && !document.querySelector('.film').classList.contains('is-pinned')));
      }
      await p.goto(base); await p.emulateMedia({ forcedColors: 'active' });
      await p.locator('[data-scene="4"]').focus();
      check(theme + ' forced colors focus', await p.locator('[data-scene="4"]').evaluate(el => getComputedStyle(el).outlineStyle === 'solid'));
      await p.emulateMedia({ forcedColors: 'none' });
    }
    await p.goto(base); await decode();
    for (const href of new Set(await p.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))))) {
      if (href.startsWith('#')) check('anchor ' + href, await p.locator(href).count() === 1);
      else check('local link ' + href, (await p.request.get(new URL(href, base).href)).ok());
    }
    await p.locator('.mast .button').click(); await p.locator('#view-dashboard.active').waitFor();
    check('CTA opens actual app', new URL(p.url()).pathname === '/app.html');
    check('no console or request errors', errors.length === 0);
  } finally { await context.close(); }
  for (const theme of ['light', 'dark']) {
    const c = await browser.newContext({ javaScriptEnabled: false, colorScheme: theme, viewport: { width: 390, height: 844 } });
    try {
      const n = await c.newPage(); await n.goto(base);
      check(theme + ' no-JS transcript visible', await n.locator('.film-transcript').evaluate(el => el.getBoundingClientRect().height > 100));
      check(theme + ' no-JS dead controls hidden', !await n.locator('.scene-nav').isVisible());
      check(theme + ' no-JS no overlap', await n.locator('.placeholder').first().evaluate(el => getComputedStyle(el).visibility === 'hidden'));
      check(theme + ' no-JS no overflow', await n.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await n.locator('.hero-actions .text-link').click(); check(theme + ' no-JS anchor', new URL(n.url()).hash === '#walkthrough');
    } finally { await c.close(); }
  }
  return { browser: browser.version(), checks, geometry, errors };
};
