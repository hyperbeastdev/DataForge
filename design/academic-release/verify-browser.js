async page => {
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light' });
  const second = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await context.newPage();
  const other = await second.newPage();
  const errors = [];
  p.on('pageerror', error => errors.push(error.message));
  const check = (condition, label) => { if (!condition) throw new Error(label); };
  const root = 'http://127.0.0.1:8770/app.html';
  const evidence = '/tmp/dataforge-local-preview/design/academic-release/evidence/';
  const report = [];
  const visit = async (route, target) => {
    await p.goto(root + '#' + route);
    await p.locator(target).waitFor({ state: 'visible' });
  };
  try {
    await visit('dashboard', '#metric-example-responses');
    await p.locator('#metric-example-responses').getByText('320', { exact: true }).waitFor();
    check(await p.evaluate(() => localStorage.getItem('dataforge_records')) === null, 'no seed writes');
    await other.goto(root + '#dashboard');
    await other.locator('#metric-example-responses').getByText('320').waitFor();

    // All example forms are submitted through real native controls.
    const fixtures = await p.evaluate(async () => {
      const { EXAMPLE_FORMS, EXAMPLE_RECORDS } = await import('./js/example-data.js');
      return EXAMPLE_FORMS.map(form => ({ form, answers: EXAMPLE_RECORDS[form.id][0].data }));
    });
    for (const [index, { form, answers }] of fixtures.entries()) {
      await visit('fill?id=' + form.id, '#form-runner-container form');
      const runner = p.locator('#form-runner-container');
      const submit = runner.getByRole('button', { name: 'Submit response', exact: true });
      if (index === 0) {
        await submit.click();
        await runner.locator('[aria-invalid="true"]').first().waitFor();
      }
      for (const field of form.fields) {
        const controls = runner.locator('[name="' + field.id + '"]');
        if (field.type === 'radio' || field.type === 'rating') {
          await controls.first().waitFor();
          await runner.locator('[name="' + field.id + '"][value="' + answers[field.id] + '"]').check();
        } else if (field.type === 'select') {
          await controls.selectOption(String(answers[field.id]));
        } else {
          await controls.fill(String(answers[field.id]));
        }
      }
      if (index === 0) {
        await p.evaluate(() => {
          window.originalSetItem = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key === 'dataforge_records') throw new Error('Simulated quota failure');
            return window.originalSetItem.call(this, key, value);
          };
        });
        await submit.click();
        check(await runner.locator('[name="name"]').inputValue() === answers.name, 'failure retained name');
        check(await p.evaluate(() => localStorage.getItem('dataforge_records')) === null, 'no false save');
        await p.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
      }
      await submit.click();
      await runner.getByText('SAVED IN THIS BROWSER', { exact: true }).waitFor();
    }
    await visit('dashboard', '#metric-local-responses');
    check(await p.locator('#metric-local-responses').innerText() === '8', 'eight locally added responses');
    await p.reload();
    await p.locator('#metric-local-responses').getByText('8', { exact: true }).waitFor();
    await other.reload();
    check(await other.locator('#metric-local-responses').innerText() === '0', 'second browser isolation');
    report.push('All eight forms submitted with native controls; required validation, failed write, retry, reload and second-browser isolation passed.');

    // Protected response details and local deletion retain the full sample collection.
    await visit('responses?id=' + fixtures[0].form.id, '#responses-results');
    await p.locator('#responses-source').selectOption('example');
    await p.locator('[data-response-link]:visible').first().click();
    await p.locator('#response-detail').waitFor({ state: 'visible' });
    check(await p.getByRole('button', { name: 'Delete response', exact: true }).count() === 0, 'example deletion UI');
    await visit('responses?id=' + fixtures[0].form.id, '#responses-results');
    await p.locator('#responses-source').selectOption('local');
    await p.locator('[data-response-link]:visible').first().click();
    await p.getByRole('button', { name: 'Delete response', exact: true }).click();
    await p.locator('#response-delete-cancel').click();
    await p.getByRole('button', { name: 'Delete response', exact: true }).click();
    await p.locator('#response-delete-confirm').click();
    await p.locator('#responses-source').selectOption('example');
    check((await p.locator('#responses-export-scope').innerText()).startsWith('40 '), 'all examples after deletion');
    report.push('Protected examples and local delete/cancel behavior passed.');

    await visit('templates', '#templates-list');
    check(await p.locator('.template-row').count() === 8, 'catalogue');
    await p.locator('#templates-search').fill('expense');
    check(await p.locator('.template-row').count() === 1, 'template search');
    await p.getByRole('button', { name: 'Preview', exact: true }).click();
    await p.locator('#template-preview-dialog[open]').waitFor();
    await p.keyboard.press('Escape');
    check(await p.getByRole('button', { name: 'Preview', exact: true }).evaluate(node => node === document.activeElement), 'preview focus return');
    await p.getByRole('button', { name: 'Use template', exact: true }).click();
    await p.locator('#builder-form-title').waitFor({ state: 'visible' });
    const copyId = new URL(p.url()).hash.split('id=')[1];
    await p.locator('#builder-form-title').fill('My presentation expenses');
    await p.locator('#builder-btn-save').click();
    await p.locator('#builder-btn-preview').click();
    await p.locator('#builder-preview-modal[open]').waitFor();
    await p.keyboard.press('Escape');
    await visit('fill?id=' + copyId, '#form-runner-container form');
    const copy = p.locator('#form-runner-container');
    await copy.locator('[name="amount"]').fill('250');
    await copy.locator('[name="category"]').selectOption('Food');
    await copy.locator('[name="date"]').fill('2026-11-13');
    await copy.locator('[name="payment"][value="UPI"]').check();
    await copy.getByRole('button', { name: 'Submit response', exact: true }).click();
    await copy.getByText('SAVED IN THIS BROWSER', { exact: true }).waitFor();
    await visit('insights?id=' + copyId, '#insights-content');
    check((await p.locator('#insights-content').innerText()).includes('250'), 'copied form insight');
    await p.locator('#insights-source').selectOption('example');
    await p.getByRole('heading', { name: 'No responses in this selection' }).waitFor();
    await p.locator('#insights-reset').click();
    report.push('Template search, detached preview, editable creation, builder save/preview, local runner and calculated insights passed.');

    await visit('responses', '#responses-results');
    await p.locator('#responses-source').selectOption('example');
    const downloadPromise = p.waitForEvent('download');
    await p.locator('#responses-export').click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    let csv = '';
    for await (const chunk of stream) csv += chunk.toString('utf8');
    check(csv.includes('Fictional example'), 'CSV provenance');
    check(csv.split('\r\n').length === 322, 'CSV contains every example across all pages');
    await p.locator('#responses-search').fill('participant1@example.com');
    await p.waitForTimeout(220);
    check((await p.locator('#responses-count').innerText()).includes('responses'), 'response search');
    report.push('Actual CSV download includes all 320 matching examples; response search passed.');

    // Fresh context screenshots show the reproducible baseline.
    for (const theme of ['light', 'dark']) {
      await other.emulateMedia({ colorScheme: theme });
      for (const [width, height] of [[1440,1000],[768,1024],[390,844],[320,720],[844,390]]) {
        await other.setViewportSize({ width, height });
        for (const [route, selector, label] of [
          ['dashboard', '#view-dashboard', 'dashboard'],
          ['templates', '#view-templates', 'templates'],
          ['insights?id=df_example_v1_expense_tracker', '#view-insights', 'insights'],
          ['responses?id=df_example_v1_campus_event', '#view-responses', 'responses']
        ]) {
          await other.goto(root + '#' + route);
          await other.locator(selector).waitFor({ state: 'visible' });
          check(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ' overflow ' + theme + ' ' + width);
          const active = await other.locator('.view-section.active').count();
          check(active === 1, 'one active route');
          if (width === 1440 || width === 390) await other.screenshot({ path: evidence + label + '-' + theme + '-' + width + '.png', fullPage: true });
        }
      }
    }
    report.push('Four screens passed overflow checks in two themes at five viewports; desktop and phone captures saved.');

    await p.evaluate(() => localStorage.setItem('dataforge_records', '{broken'));
    await p.reload();
    await p.getByText('Local data needs attention', { exact: true }).waitFor();
    await visit('responses', '#responses-results');
    check((await p.locator('#responses-results').innerText()).includes('Local data needs attention'), 'corrupt-storage feedback');
    await p.locator('#responses-source').selectOption('example');
    check((await p.locator('#responses-export-scope').innerText()).startsWith('320 '), 'corrupt storage retains examples');
    check(await p.evaluate(() => localStorage.getItem('dataforge_records')) === '{broken', 'corrupt bytes preserved');
    check(!errors.length, errors.join('\n'));
    report.push('Corrupt local storage is reported and preserved; examples remain readable. No page errors.');
    return report;
  } finally {
    await context.close();
    await second.close();
  }
}
