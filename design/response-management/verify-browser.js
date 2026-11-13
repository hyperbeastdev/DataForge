// Real application workflows with an isolated Chromium profile and synthetic inputs.
async page => {
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await context.newPage();
  const base = 'http://127.0.0.1:8765/main/app.html';
  const evidence = '/Users/hyperbeast/Public/Data Forge/design/response-management/evidence/';
  const checks = [], geometry = [], errors = [];
  const check = (name, passed) => {
    checks.push({ name, passed: Boolean(passed) });
    if (!passed) throw Error(name);
  };
  p.on('pageerror', error => errors.push(error.message));
  const text = (value, options = {}) => p.getByText(value, { exact: true, ...options });
  const el = selector => p.locator(selector);
  const visible = selector => el(selector).isVisible();
  const focus = selector => el(selector).evaluate(e => e === document.activeElement);
  const capture = name => p.screenshot({ path: evidence + name + '.png', fullPage: true, animations: 'disabled' });
  const saved = () => p.evaluate(() => ({
    records: localStorage.getItem('dataforge_records'),
    forms: localStorage.getItem('dataforge_forms')
  }));
  const goto = async hash => {
    await p.goto(base + hash);
    await el('#view-' + hash.split('?')[0].slice(1) + '.active').waitFor();
  };
  const respond = async (form, values) => {
    await goto('#fill?id=' + form.id);
    for (let i = 0; i < values.length; i++) await el('#field_' + form.fields[i].id).fill(values[i]);
    await el('#runner-btn-submit').click();
    await el('#runner-success-title').waitFor();
  };
  const createForm = async (name, fields) => {
    await goto('#forms');
    await el('#forms-btn-create').click();
    await el('#forms-editor-name').fill(name);
    await el('#forms-editor-submit').click();
    await el('.btn-action-edit:focus').click();
    await el('#view-builder.active').waitFor();
    for (const [type, label] of fields) {
      const fieldType = el('[data-field-type="' + type + '"]');
      if (!await fieldType.isVisible()) await el('.builder-add summary').click();
      await fieldType.click();
      await el('#inspector-label').fill(label);
    }
    await el('#builder-btn-save').click();
    return p.evaluate(name => JSON.parse(localStorage.getItem('dataforge_forms')).find(form => form.name === name), name);
  };
  const count = value => el('#responses-count').getByText(value, { exact: true }).waitFor();
  const rows = () => el('.df-table tbody tr');
  const recordRow = id => rows().filter({ hasText: id });
  const loadFixture = (form, other) => p.evaluate(({ form, other }) => {
    const map = JSON.parse(localStorage.getItem('dataforge_records'));
    const long = ('Recorded route notes with wrapping and line breaks.\n').repeat(12) + 'long-token-'.repeat(26);
    const legacy = { id: 'legacy/survey&01', data: {
      [form.fields[0].id]: 'Legacy answer', [form.fields[1].id]: '',
      number: 0, confirmed: false, nullable: null, emptyList: [], removed: long, markup: '<b>Stored as text</b>'
    }, fieldMeta: { missing: { label: 'Retired question', type: 'text', required: false, unit: 'minutes' } } };
    map[form.id].push(legacy, null, { id: 'duplicate', data: {} }, { id: 'duplicate', data: {} });
    for (let i = 1; i <= 18; i++) map[other.id].push({
      id: 'fixture_' + String(i).padStart(2, '0'), formId: other.id,
      createdAt: new Date(Date.UTC(2026, 9, i, 10)).toISOString(), data: { [other.fields[0].id]: 'Bay ' + i },
      fieldMeta: { [other.fields[0].id]: { label: 'Survey sector', type: 'text', required: false } }
    });
    map.missing_form = [{ id: 'orphan_1', data: { deleted_field: 'Preserved orphan answer' } }];
    map.damaged_group = { unreadable: true };
    localStorage.setItem('dataforge_records', JSON.stringify(map));
  }, { form, other });


  const setTheme = async (selector, theme) => {
    const control = p.locator(selector);
    if (theme === 'system') { if (await control.getAttribute('data-preference') !== 'system') await control.locator('[data-theme-system]').click(); }
    else { if (await control.getAttribute('data-appearance') === theme) await control.locator('[data-theme-toggle]').click(); await control.locator('[data-theme-toggle]').click(); }
  };
  try {
    await goto('#responses');
    check('initial successful read shows zero responses', await text('No responses yet').isVisible());
    const form = await createForm('Coastal field notes', [['text', 'Survey location'], ['textarea', 'Observations'], ['number', 'Count']]);
    await respond(form, ['South Head', 'Low wind and clear access.', '0']);
    check('real runner is free of administrator navigation', !await visible('#workspace-shell'));
    const original = JSON.parse((await saved()).records)[form.id][0];

    await goto('#builder?id=' + form.id);
    await el('#inspector-label').fill('Station name');
    await el('#builder-btn-save').click();
    const edited = JSON.parse((await saved()).forms).find(item => item.id === form.id);
    check('real builder rename retains field identity', edited.fields[0].id === form.fields[0].id && edited.fields[0].label === 'Station name');
    await respond(edited, ['North Pier', 'Dense fog after sunrise.', '4']);
    const other = await createForm('Estuary access survey', [['text', 'Survey sector']]);
    await respond(other, ['West Bank']);
    const beforeFixtures = await saved();
    check('three actual submissions persisted to the existing key', Object.values(JSON.parse(beforeFixtures.records)).flat().length === 3);

    await goto('#responses');
    await count('1–3 of 3 responses');
    check('unified shell marks Responses current', await el('#workspace-shell [data-route="responses"]').getAttribute('aria-current') === 'page');
    check('response list entry focus', await focus('#responses-heading'));
    await capture('workspace-light-1440');
    await goto('#forms');
    const formRow = el('.workspace-card').filter({ hasText: form.name });
    await formRow.locator('summary').click();
    await formRow.getByRole('button', { name: 'View responses' }).click();
    await count('1–2 of 2 responses');
    check('Forms action opens the matching response collection', p.url().endsWith('#responses?id=' + form.id));
    await goto('#responses');
    await el('#responses-form').selectOption(form.id);
    await count('1–2 of 2 responses');
    check('scope uses saved form ID', new URLSearchParams(new URL(p.url()).hash.split('?')[1]).get('id') === form.id);
    check('renamed question has two historically correct columns',
      await el('.df-table th').filter({ hasText: 'Survey location' }).count() === 1 &&
      await el('.df-table th').filter({ hasText: 'Station name' }).count() === 1);
    await capture('questions-light-1440');
    await el('#responses-search').fill('south head clear');
    await count('1 of 1 response · 2 in this view');
    check('answer search limits results to the matched record', (await rows().count()) === 1 && await recordRow(original.id).isVisible());
    await el('#responses-search').fill('nonexistent phrase');
    await text('No matching responses').waitFor();
    check('no search results distinguish real submissions from empty storage', !await text('No responses yet').isVisible());
    await p.getByRole('button', { name: 'Clear search' }).click();
    await count('1–2 of 2 responses');
    check('clear search restores focus', await focus('#responses-search'));
    await el('#responses-sort').selectOption('oldest');
    check('oldest sort changes record order', (await rows().first().textContent()).includes(original.id));
    await el('#responses-search').fill('south');
    await count('1 of 1 response · 2 in this view');
    await recordRow(original.id).locator('a').click();
    check('detail route retains form and record identity', p.url().includes('&record=' + original.id));
    check('detail entry focus', await focus('#response-detail-heading'));
    check('detail uses the submitted label and retains zero', (await el('.response-answers').textContent()).includes('Survey location')
      && !(await el('.response-answers').textContent()).includes('Station name') && await el('.response-answer dd').filter({ hasText: /^0$/ }).count() === 1);
    check('created timestamp rendered with its original machine value', await el('.response-detail-header time').first().getAttribute('datetime') === original.createdAt);
    await p.getByRole('button', { name: 'Delete response', exact: true }).click();
    check('light confirmation uses Tidal theme and safe focus', await el('#response-delete-dialog').getAttribute('data-theme') === 'light'
      && await focus('#response-delete-cancel'));
    await p.keyboard.press('Escape');
    await el('#response-delete-dialog').waitFor({ state: 'hidden' });
    await p.getByRole('link', { name: 'Back to responses' }).click();
    check('return restores prior search and opening row focus', await el('#responses-search').inputValue() === 'south' &&
      await recordRow(original.id).locator('a').evaluate(e => e === document.activeElement));
    await p.goBack();
    await el('#response-detail-heading').waitFor();
    check('browser Back reopens record', p.url().includes('&record=' + original.id));
    await p.reload();
    await el('#response-detail-heading').waitFor();
    check('record detail survives reload', await el('.response-answers').isVisible());
    check('browsing does not rewrite stored bytes', JSON.stringify(await saved()) === JSON.stringify(beforeFixtures));

    await loadFixture(form, other);
    const fixtureBytes = await saved();
    await goto('#responses');
    await p.reload();
    await el('#view-responses.active').waitFor();
    await count('1–10 of 23 responses');
    check('malformed records and groups are counted separately', (await el('#responses-results').textContent()).includes('3 records could not be displayed. 1 form group is unreadable.'));
    await el('#responses-next').click();
    await count('11–20 of 23 responses');
    await el('#responses-next').click();
    await count('21–23 of 23 responses');
    check('last page stops forward pagination and maintains focus', await el('#responses-next').isDisabled() && await focus('#responses-prev'));
    await el('#responses-sort').selectOption('form');
    await count('1–10 of 23 responses');
    check('form-name sort resets to first page', (await rows().first().textContent()).includes(form.name));

    await goto('#responses?id=missing_form');
    check('missing form preserves readable associated response', await text('Form not found').isVisible() && await recordRow('orphan_1').isVisible());
    await recordRow('orphan_1').locator('a').click();
    check('missing form detail shows preserved answer and source ID', (await el('#response-detail').textContent()).includes('Preserved orphan answer')
      && (await el('#response-detail').textContent()).includes('missing_form'));
    await goto('#responses?id=unknown_form');
    check('missing form with no records differs from valid empty scope', await text('Form not found').isVisible() && !await text('No responses yet').isVisible());
    await goto('#responses?id=' + form.id + '&record=duplicate');
    check('ambiguous direct detail has no destructive action', await text('Response unavailable').isVisible() &&
      await p.getByRole('button', { name: 'Delete response', exact: true }).filter({ visible: true }).count() === 0);
    await goto('#responses?id=' + form.id + '&record=' + encodeURIComponent('legacy/survey&01'));
    const detail = await el('#response-detail').textContent();
    check('legacy answers do not inherit current question labels', !detail.includes('Station name') && detail.includes('Submitted metadata unavailable'));
    check('detail differentiates blank, zero, false, null, empty list and unstored value',
      ['Empty text', '0', 'false', 'Null', 'Empty list', 'No stored value'].every(v => detail.includes(v)));
    check('removed and long answers, metadata and missing timestamps are visible', detail.includes('long-token-'.repeat(26))
      && detail.includes('unit: minutes') && detail.includes('Timestamp unavailable'));
    check('stored markup renders as text', detail.includes('<b>Stored as text</b>') && await el('.response-answers b').count() === 0);
    check('reading legacy and malformed data preserves original bytes', JSON.stringify(await saved()) === JSON.stringify(fixtureBytes));

    for (const theme of ['light', 'dark']) {
      await setTheme('#workspace-theme',theme);
      for (const [width, height] of [[320, 740], [390, 844], [768, 1024], [844, 390], [1024, 768], [1440, 900], [1920, 1080]]) {
        await p.setViewportSize({ width, height });
        for (const [view, hash] of [['list', '#responses?id=' + form.id], ['detail', '#responses?id=' + form.id + '&record=' + encodeURIComponent('legacy/survey&01')]]) {
          await goto(hash);
          const measured = await p.evaluate(() => {
            const shown = e => e.getClientRects().length > 0;
            const region = document.querySelector('.df-table-region');
            return {
              overflow: document.documentElement.scrollWidth > innerWidth,
              theme: document.querySelector('#view-responses').dataset.theme,
              mobileList: !!document.querySelector('.responses-mobile-list') && shown(document.querySelector('.responses-mobile-list')),
              scrollableTable: !!region && shown(region) && region.scrollWidth > region.clientWidth
            };
          });
          geometry.push({ theme, width, height, view, ...measured });
          check(theme + ' ' + view + ' reflow ' + width, !measured.overflow && measured.theme === theme
            && (view === 'detail' || measured.mobileList === (width < 768)));
          if (view === 'list' && width === 768) check(theme + ' wide columns scroll inside table', measured.scrollableTable);
          if ((width === 390 && view === 'list') || (width === 390 && theme === 'dark' && view === 'detail')) {
            await capture(view + '-' + theme + '-' + width);
          }
          if (width === 1440 && theme === 'dark' && view === 'detail') await capture('detail-dark-1440');
          if (width === 1440 && view === 'list') {
            const ratios = await p.evaluate(() => {
              const rgb = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
              const luminance = channels => channels.map(channel => channel / 255)
                .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
                .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
              return [...document.querySelectorAll('#responses-list h1,#responses-list h2,#responses-list p,#responses-list label,#responses-list input,#responses-list select,.df-table th,.df-table td,.df-table td span,.df-table a')]
                .filter(e => e.getClientRects().length).map(e => {
                  let surface = e;
                  while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
                  const a = luminance(rgb(getComputedStyle(e).color));
                  const b = luminance(rgb(getComputedStyle(surface).backgroundColor));
                  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
                });
            });
            check(theme + ' rendered list text contrast at least 4.5:1', ratios.length > 20 && ratios.every(value => value >= 4.5));
          }
        }
      }
    }
    await goto('#responses?id=' + form.id);
    await p.setViewportSize({ width: 768, height: 1024 });
    await el('.df-table-region').focus();
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(() => document.querySelector('.df-table-region').scrollLeft > 0);
    await p.keyboard.press('Tab');
    check('keyboard can scroll wide table and tab to a visible inset focus ring',
      await el('.response-open').first().evaluate(e => {
        const s = getComputedStyle(e), b = e.getBoundingClientRect(), r = e.closest('.df-table-region').getBoundingClientRect();
        return e === document.activeElement && s.outlineWidth === '3px' && s.outlineOffset === '-3px'
          && b.left >= r.left && b.right <= r.right;
      }));
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    check('200% root text scaling reflows the controls and mobile list', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await p.emulateMedia({ forcedColors: 'active' });
    await el('.responses-mobile-list a').first().focus();
    await p.keyboard.press('Tab');
    check('forced colors preserves a visible list focus outline', await el('.responses-mobile-list a:focus').evaluate(e =>
      matchMedia('(forced-colors: active)').matches && getComputedStyle(e).outlineStyle === 'solid'
      && getComputedStyle(e).outlineWidth === '3px'));
    await p.emulateMedia({ forcedColors: 'none' });
    await el('.responses-mobile-list a').first().focus();
    await p.keyboard.press('Enter');
    await el('#response-detail-heading').waitFor();
    check('mobile keyboard navigation opens full detail', await el('.response-answers').isVisible());
    await p.getByRole('link', { name: 'Back to responses' }).click();
    check('mobile detail return restores list-item focus', await el('.responses-mobile-list a:focus').count() === 1);

    await p.setViewportSize({ width: 1440, height: 900 });
    await goto('#responses?id=' + form.id + '&record=' + original.id);
    const deletion = p.getByRole('button', { name: 'Delete response', exact: true });
    await deletion.click();
    check('destructive dialog initially focuses Keep response', await focus('#response-delete-cancel'));
    await p.keyboard.press('Shift+Tab');
    check('dialog wraps reverse Tab to last control', await focus('#response-delete-confirm'));
    await p.keyboard.press('Tab');
    check('dialog wraps forward Tab to safe action', await focus('#response-delete-cancel'));
    await p.keyboard.press('Escape');
    await el('#response-delete-dialog').waitFor({ state: 'hidden' });
    check('Escape restores delete opener and preserves bytes', await deletion.evaluate(e => e === document.activeElement)
      && JSON.stringify(await saved()) === JSON.stringify(fixtureBytes));
    await deletion.click();
    await el('#response-delete-cancel').click();
    check('explicit cancel makes no write', JSON.stringify(await saved()) === JSON.stringify(fixtureBytes));

    await deletion.click();
    await p.evaluate(() => {
      window.originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === 'dataforge_records') throw new DOMException('Injected quota', 'QuotaExceededError');
        return window.originalSet.call(this, key, value);
      };
    });
    await el('#response-delete-confirm').click();
    check('failed delete leaves dialog open with retry and does not acknowledge success', await visible('#response-delete-error')
      && await el('#response-delete-confirm').isEnabled() && !(await el('#responses-feedback').textContent()).includes('deleted'));
    check('failed delete preserves all records byte for byte', JSON.stringify(await saved()) === JSON.stringify(fixtureBytes));
    await capture('delete-failure-dark-1440');
    await p.evaluate(() => { Storage.prototype.setItem = window.originalSet; });
    await el('#response-delete-confirm').click();
    await el('#responses-list').waitFor();
    check('retry reports acknowledged deletion and focuses list heading', await el('#responses-results .df-alert--success').isVisible()
      && await focus('#responses-heading'));
    const afterDelete = await saved();
    const expected = JSON.parse(fixtureBytes.records);
    expected[form.id] = expected[form.id].filter(r => r?.id !== original.id);
    check('only intended record removed; other values and form bytes retained', JSON.stringify(JSON.parse(afterDelete.records)) === JSON.stringify(expected)
      && afterDelete.forms === fixtureBytes.forms);
    await p.reload();
    await el('#responses-list').waitFor();
    check('deletion survives reload and count reflects retained readable records', !(await rows().allTextContents()).some(row => row.includes(original.id))
      && (await saved()).records === afterDelete.records);
    await goto('#dashboard');
    check('dashboard retains its existing total count across all stored groups',
      Number(await el('#metric-total-responses').textContent()) === Object.values(expected)
        .filter(Array.isArray).reduce((sum, records) => sum + records.length, 0));

    await goto('#responses?id=' + form.id + '&record=' + encodeURIComponent('legacy/survey&01'));
    await deletion.click();
    const peer = await context.newPage();
    await peer.goto(base + '#responses');
    await peer.evaluate(id => {
      const map = JSON.parse(localStorage.getItem('dataforge_records'));
      map[id].find(r => r?.id === 'legacy/survey&01').data.updated = 'Changed in another tab';
      localStorage.setItem('dataforge_records', JSON.stringify(map));
    }, form.id);
    const concurrent = await saved();
    await el('#response-delete-confirm').click();
    check('stale confirmation refuses changed data and requires review', await el('#response-delete-confirm').isDisabled()
      && (await el('#response-delete-error').textContent()).includes('changed') && JSON.stringify(await saved()) === JSON.stringify(concurrent));
    await el('#response-delete-cancel').click();
    await text('Changed in another tab').waitFor();
    await peer.close();

    await p.evaluate(() => localStorage.setItem('dataforge_records', '{malformed'));
    await goto('#responses');
    check('malformed root reports read failure instead of zero responses', await text('Response storage is malformed').isVisible()
      && !await text('No responses yet').isVisible() && (await saved()).records === '{malformed');
    await p.evaluate(records => localStorage.setItem('dataforge_records', records), concurrent.records);
    await p.getByRole('button', { name: 'Retry reading' }).click();
    check('retry recovers records without modifying saved bytes', await el('.df-table').isVisible() && (await saved()).records === concurrent.records);

    const blocked = await browser.newContext();
    try {
      await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error('Blocked storage'); } }));
      const b = await blocked.newPage();
      b.on('pageerror', error => errors.push(error.message));
      await b.goto(base + '#responses');
      await b.getByText('Response storage is unavailable', { exact: true }).waitFor();
      check('blocked storage is distinct from corruption and empty responses', await b.getByRole('button', { name: 'Retry reading' }).isVisible()
        && await b.getByText('No responses yet', { exact: true }).count() === 0);
    } finally { await blocked.close(); }
    check('no uncaught application errors', errors.length === 0);
    return { browser: browser.version(), checks, geometry };
  } finally { await context.close(); }
}
