// Run through the existing Playwright browser tool. Start main/ on 127.0.0.1:8770.
// No installed project dependency. Uses isolated, disposable browser contexts.
async (page) => {
  const browser = page.context().browser();
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const p = await context.newPage();
  const checks = [], geometry = [], errors = [], failedRequests = [];
  const check = (name, passed) => { checks.push({ name, passed: Boolean(passed) }); if (!passed) throw Error(name); };
  p.on('pageerror', error => errors.push(error.message));
  p.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  p.on('response', response => { if (response.status() >= 400) failedRequests.push(response.url()); });
  const base = 'http://127.0.0.1:8770/';
  const decode = () => p.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager';
    await Promise.all([...document.images].map(img => img.decode()));
  });
  try {
    for (const theme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: theme });
      for (const [width, height] of [[320,740],[390,844],[430,932],[844,390],[768,1024],[1024,768],[1280,800],[1440,1000],[1920,1080]]) {
        await p.setViewportSize({ width, height }); await p.goto(base); await decode();
        const result = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth,
          images: [...document.images].every(img => img.complete && img.naturalWidth > 0),
          animations: document.getAnimations().filter(animation => animation.playState === 'running').length }));
        geometry.push({ theme, width, height, ...result });
        check(theme + ' ' + width + ' layout/images/reduced motion', !result.overflow && result.images && result.animations === 0);
        if (width === 390 || width === 1440) await p.screenshot({ path: '/tmp/dataforge-launch/design/flagship-launch/evidence/' + theme + '-' + width + '.png', fullPage: true });
      }
      await p.setViewportSize({ width: 390, height: 844 }); await p.goto(base);
      await p.keyboard.press('Tab'); check(theme + ' skip link receives keyboard focus', await p.locator('.skip').evaluate(el => el === document.activeElement));
      await p.keyboard.press('Enter'); check(theme + ' skip target receives focus', await p.locator('#main').evaluate(el => el === document.activeElement));
      for (const id of ['build', 'fill', 'review']) {
        await p.locator('.chapter-nav a[href="#' + id + '"]').click();
        await p.waitForFunction(id => document.querySelector('.chapter-nav [aria-current]')?.hash === '#' + id, id);
        check(theme + ' ' + id + ' anchor', new URL(p.url()).hash === '#' + id);
      }
      await p.goto(base); await p.evaluate(() => document.documentElement.style.fontSize = '200%'); await decode();
      check(theme + ' 200% text reflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.goto(base); await p.emulateMedia({ forcedColors: 'active' });
      await p.keyboard.press('Tab');
      check(theme + ' forced colors focus visible', await p.locator('.skip').evaluate(el => getComputedStyle(el).outlineStyle === 'solid'));
      await p.emulateMedia({ forcedColors: 'none' });
    }
    await p.goto(base); await decode();
    const links = await p.locator('a').evaluateAll(elements => elements.map(el => el.getAttribute('href')));
    for (const href of new Set(links)) {
      if (href.startsWith('#')) check('anchor exists: ' + href, await p.locator(href).count() === 1);
      else { const response = await p.request.get(new URL(href, base).href); check('local link resolves: ' + href, response.ok()); }
    }
    check('landing leaves storage untouched', await p.evaluate(() => localStorage.length === 0));
    await p.locator('.mast .button').click(); await p.locator('#view-dashboard.active').waitFor();
    check('CTA reaches actual dashboard', new URL(p.url()).pathname === '/app.html');
    check('no console/page errors', errors.length === 0); check('no failed resources', failedRequests.length === 0);
  } finally { await context.close(); }
  for (const theme of ['light', 'dark']) {
    const noJS = await browser.newContext({ javaScriptEnabled: false, colorScheme: theme, viewport: { width: 390, height: 844 } });
    try {
      const n = await noJS.newPage(); await n.goto(base);
      check(theme + ' no-JS content remains', await n.locator('[data-chapter]').count() === 3 && await n.locator('.hero h1').isVisible());
      await n.locator('.chapter-nav a[href="#review"]').click(); check(theme + ' no-JS native navigation', new URL(n.url()).hash === '#review');
      await n.locator('.closing .button').click(); check(theme + ' no-JS app link resolves', new URL(n.url()).pathname === '/app.html');
      // The application itself requires JavaScript; this assertion is only about the landing link.
    } finally { await noJS.close(); }
  }
  const motion = await browser.newContext({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } });
  try {
    const m = await motion.newPage(); await m.goto(base);
    check('opening has bounded typography motion', await m.evaluate(() => document.getAnimations().some(a => a.effect.getTiming().duration <= 500)));
    await m.locator('.chapter-nav a[href="#fill"]').click();
    check('active chapter feedback', await m.locator('#fill').isVisible());
    await m.emulateMedia({ reducedMotion: 'reduce' });
    check('motion stops when reduced preference changes', await m.evaluate(() => document.getAnimations().every(a => a.playState !== 'running')));
  } finally { await motion.close(); }
  return { checks, geometry, errors, failedRequests };
};
