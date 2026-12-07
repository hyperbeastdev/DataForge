// Small DOM helpers shared by the catalogue, summaries and charts.
export function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function link(label, href, className = 'df-button') {
  const node = element('a', label, className);
  node.href = href;
  return node;
}

export function button(label, handler, className = 'df-button') {
  const node = element('button', label, className);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}

export function feedback(container, messages, { recovery = false } = {}) {
  container.replaceChildren();
  if (!messages.length) return;
  const box = element('p', messages.join(' '), 'release-warning');
  box.setAttribute('role', 'status');
  if (recovery) box.append(' ', link('Review local data in Settings', '#settings', 'dash-link'));
  container.append(box);
}

export function bars(title, values, { percent = false, total = 0, onSelect = null, actionLabel = 'Explore selection' } = {}) {
  const section = element('section', '', 'release-chart');
  section.append(element('h3', title));
  const list = element('ul', '', 'release-bars');
  list.style.setProperty('--chart-buckets', Math.max(1, values.length));
  const readout = element('div', '', 'release-chart-readout');
  const readoutText = element('p', 'Hover, focus or tap a bar to inspect. Use arrow keys to move between values.');
  readoutText.setAttribute('role', 'status');
  readout.append(readoutText);
  let inspected = null;
  const explore = onSelect ? button(actionLabel, () => onSelect(inspected), 'df-button df-button--quiet') : null;
  if (explore) { explore.hidden = true; readout.append(explore); }
  const controls = [];
  const maximum = Math.max(1, ...values.map(item => item.count));
  for (const entry of values) {
    const { label, count } = entry;
    const item = element('li');
    const control = element('button', '', 'release-bar-control');
    control.type = 'button';
    control.tabIndex = controls.length ? -1 : 0;
    control.setAttribute('aria-pressed', 'false');
    controls.push(control);
    const labelRow = element('div', '', 'release-bar-label');
    const value = count.toLocaleString() + (percent && total ? ' · ' + (count / total * 100).toFixed(1) + '%' : '');
    labelRow.append(element('span', label), element('span', value));
    const track = element('div', '', 'release-bar-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = element('span');
    fill.style.width = (count / maximum * 100) + '%';
    fill.style.setProperty('--bar-size', (count / maximum * 100) + '%');
    track.append(fill);
    control.setAttribute('aria-label', label + ': ' + value + ' responses. Select to inspect.');
    const inspect = () => {
      inspected = entry;
      readoutText.textContent = label + ' · ' + value + ' responses';
      if (explore) explore.hidden = false;
    };
    control.addEventListener('pointerenter', inspect);
    control.addEventListener('focus', () => {
      controls.forEach(other => { other.tabIndex = other === control ? 0 : -1; });
      inspect();
    });
    control.addEventListener('click', () => {
      controls.forEach(other => other.setAttribute('aria-pressed', String(other === control)));
      inspect();

    });
    control.addEventListener('keydown', event => {
      const index = controls.indexOf(control);
      const next = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: controls.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      controls[(next + controls.length) % controls.length].focus();
    });
    control.append(labelRow, track);
    item.append(control);
    list.append(item);
  }
  section.append(list);
  if (values.length) {
    const axis = element('div', '', 'release-chart-axis');
    axis.setAttribute('aria-hidden', 'true');
    axis.append(element('span', values[0].label.slice(0, 10)),
      element('span', values[Math.floor((values.length - 1) / 2)].label.slice(0, 10)),
      element('span', values.at(-1).label.slice(-10)));
    section.append(axis);
  }
  section.append(readout);
  const details = element('details', '', 'release-data-table');
  details.append(element('summary', 'View data table'));
  const table = element('table', '', 'df-table');
  table.append(element('caption', title));
  const head = table.createTHead().insertRow();
  for (const text of ['Value', 'Responses']) {
    const th = element('th', text); th.scope = 'col'; head.append(th);
  }
  const body = table.createTBody();
  for (const { label, count } of values) {
    const row = body.insertRow();
    row.insertCell().textContent = label;
    row.insertCell().textContent = count.toLocaleString();
  }
  details.append(table); section.append(details);
  return section;
}
