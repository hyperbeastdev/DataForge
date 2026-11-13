async page => {
  const context = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 } });
  const p = await context.newPage();
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const root = 'http://127.0.0.1:8770/app.html';
  const report = [];
  let stage = 'initial';
  try {
    for (const theme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: theme });
      stage = theme + ' dashboard';
      await p.goto(root + '#dashboard');
      await p.locator('#metric-example-responses').getByText('320', { exact: true }).waitFor();
      await p.locator('[data-dashboard-source="local"]').click();
      check((await p.locator('#dashboard-activity').innerText()).includes('No responses added'), 'local empty state');
      await p.locator('[data-dashboard-source="example"]').click();
      const firstBar = p.locator('#dashboard-activity .release-bar-control').first();
      await firstBar.focus();
      await p.keyboard.press('ArrowRight');
      check(await p.locator('#dashboard-activity .release-bar-control').nth(1).evaluate(n => n === document.activeElement), 'arrow key roving focus');
      await p.keyboard.press('Enter');
      check(await p.locator('#dashboard-activity .release-bar-control').nth(1).getAttribute('aria-pressed') === 'true', 'keyboard chart selection');
      check((await p.locator('#dashboard-activity .release-chart-readout').innerText()).includes('2026-10-19'), 'exact bucket feedback');
      await p.screenshot({ path: '/tmp/dataforge-local-preview/design/academic-release/evidence/dashboard-interactive-' + theme + '.png', fullPage: true });

      await p.goto(root + '#insights');
      await p.locator('#insights-content .release-activity').waitFor();
      const chart = p.locator('#insights-content .release-activity');
      await chart.locator('.release-bar-control').first().click();
      await chart.getByRole('button', { name: 'Focus this date range' }).click();
      check(await p.locator('#insights-from').inputValue() === '2026-10-17', 'date drilldown start');
      check(await p.locator('#insights-to').inputValue() === '2026-10-18', 'date drilldown end');
      check((await p.locator('.release-total').innerText()) === '17 responses', 'date drilldown exact count');
      check(await p.locator('#insights-from').evaluate(n => n === document.activeElement), 'drilldown focus retained');
      await p.locator('#insights-reset').click();
      const byForm = p.locator('.release-chart').filter({ has: p.getByRole('heading', { name: 'Responses by form', exact: true }) });
      await byForm.getByRole('button', { name: /^Student Expense Tracker:/ }).click();
      await byForm.getByRole('button', { name: 'Explore this form' }).click();
      await p.getByRole('heading', { name: 'Amount (INR)', exact: true }).waitFor();
      check(await p.locator('#insights-form').inputValue() === 'df_example_v1_expense_tracker', 'form drilldown');
      await p.locator('#insights-from').fill('2027-01-01');
      await p.locator('#insights-to').fill('2026-01-01');
      await p.locator('#insights-to').blur();
      await p.getByText('Choose valid dates with the start on or before the end.', { exact: true }).waitFor();
      await p.locator('#insights-reset').click();
      // Reflow with text enlargement, then narrow CSS viewport (400%-equivalent at 1280).
      await p.evaluate(() => document.documentElement.style.fontSize = '200%');
      check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '200% text reflow ' + theme);
      await p.evaluate(() => document.documentElement.style.fontSize = '');
      await p.setViewportSize({ width: 320, height: 720 });
      check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320px reflow ' + theme);
      await p.locator('#insights-content .release-activity .release-bar-control').first().click();
      check((await p.locator('#insights-content .release-activity .release-chart-readout').innerText()).includes('responses'), 'phone tap values');
      await p.emulateMedia({ reducedMotion: 'reduce' });
      check(await p.locator('#insights-content .release-bar-track > span').first().evaluate(n => getComputedStyle(n).transitionProperty) === 'none', 'reduced motion');
      await p.setViewportSize({ width: 1440, height: 1000 });
      report.push(theme + ': dashboard source, keyboard chart navigation, tap selection, exact date/form drilldown, invalid dates, 200% text and 320px reflow passed.');
    }
    stage = 'template failure';
    await p.goto(root + '#templates');
    await p.locator('.template-row').first().waitFor();
    await p.evaluate(() => {
      window.restoreWrite = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { if (key === 'dataforge_forms') throw new Error('Test quota'); return window.restoreWrite.call(this, key, value); };
    });
    await p.getByRole('button', { name: 'Use template', exact: true }).first().click();
    check((await p.locator('#templates-feedback').innerText()).includes('Couldn’t create'), 'template failed write feedback');
    check(p.url().endsWith('#templates'), 'no premature navigation');
    await p.evaluate(() => { Storage.prototype.setItem = window.restoreWrite; });
    await p.getByRole('button', { name: 'Use template', exact: true }).first().click();
    await p.locator('#builder-form-title').waitFor({ state: 'visible' });
    stage = 'settings reset';
    await p.goto(root + '#settings');
    await p.locator('#btn-reset-storage').click();
    await p.locator('#dialog-btn-cancel').click();
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('dataforge_forms')).length) === 1, 'cancel reset preserves copy');
    await p.locator('#btn-reset-storage').click();
    await p.locator('#dialog-btn-confirm').click();
    await p.goto(root + '#dashboard');
    await p.locator('#metric-total-forms').getByText('8', { exact: true }).waitFor();
    check(await p.evaluate(() => localStorage.getItem('dataforge_forms')) === null, 'reset removed only local data');
    await p.locator('#metric-example-responses').getByText('320', { exact: true }).waitFor();
    report.push('Template failure/retry and settings reset/cancel passed; 320 examples survive reset.');
    stage = 'blocked storage';
    await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('Test storage blocked'); } }); });
    await p.reload();
    await p.locator('#metric-example-responses').getByText('320', { exact: true }).waitFor();
    check(await p.locator('#metric-local-responses').innerText() === 'Unavailable', 'blocked local count truthful');
    check((await p.locator('#dashboard-feedback').innerText()).includes('could not be read'), 'blocked storage warning');
    report.push('Blocked storage leaves examples available and local totals unavailable.');
    return report;
  } catch (error) { throw new Error(stage + ': ' + error.message); } finally { await context.close(); }
}
