import { responseCsv } from './csv-export.js';
import { DEFAULT_SETTINGS, STORAGE_KEYS, readLocalJson } from './storage.js';
import {
  readWorkspaceResponses, removeResponse, responseId, formName, responseTime, answerText, submittedFields, responseResults
} from './response-data.js';
import { refreshData } from './state.js';
import { applyTheme } from './theme.js';

const byId = id => document.getElementById(id);
const collectionLink = id => id === null ? '#responses' : '#responses?id=' + encodeURIComponent(id);
const detailLink = ({ formId, record }) => collectionLink(formId) + '&record=' + encodeURIComponent(record.id);
const listTitle = 'responses-heading';
const detailTitle = 'response-detail-heading';
const columnLimit = 6;

let navigate;
let destination;
let collection;
let filters = { query: '', sort: 'newest', page: 1, source: 'all' };
let entryFromList;
let returnFocus;
let pendingDelete;
let announceDeletion = false;
let searchTimer;

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, href, className = '') {
  const node = element('a', text, className);
  node.href = href;
  return node;
}

function action(text, run, className = 'df-button') {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', run);
  return node;
}

function message(title, body, { kind = '', button } = {}) {
  const box = element('div', '', kind ? 'df-alert df-alert--' + kind : 'responses-empty');
  box.append(element('h2', title), element('p', body));
  if (button) box.append(button);
  return box;
}

function time(value) {
  const label = responseTime(value);
  const node = element(label === 'Timestamp unavailable' ? 'span' : 'time', label, 'response-date');
  if (node.tagName === 'TIME') node.dateTime = value;
  return node;
}

function answerLabel(field) {
  return field.label || 'Field ' + (field.id || '(empty ID)');
}

function fieldContext(field) {
  if (!field.label && !field.type && field.required === null) return 'Submitted metadata unavailable';
  return [field.label ? 'Field ID: ' + (field.id || '(empty ID)') : 'Submitted label unavailable',
    field.type || 'Type unavailable',
    field.required === null ? 'Required status unavailable' : field.required ? 'Required' : 'Optional'].join(' · ');
}

function answerValue(value, className = '') {
  const placeholder = value == null || value === '' || (Array.isArray(value) && value.length === 0);
  return element('span', answerText(value), placeholder ? className + ' response-empty-value' : className);
}

function option(value, label) {
  const node = element('option', label);
  node.value = value;
  return node;
}

function syncControls() {
  const { id } = destination;
  const formSelect = byId('responses-form');
  const ids = new Set(collection.forms.keys());
  for (const formId of collection.groups.keys()) {
    if (responseId(formId)) ids.add(formId);
  }
  if (id !== null) ids.add(id);
  const ordered = [...ids].sort((a, b) =>
    formName(collection, a).localeCompare(formName(collection, b)) || a.localeCompare(b));
  const nameCounts = new Map();
  for (const formId of ordered) {
    const name = formName(collection, formId);
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  formSelect.replaceChildren(option('', 'All forms'), ...ordered.map(formId => {
    const name = formName(collection, formId);
    return option(formId, nameCounts.get(name) > 1 || !collection.forms.has(formId) ? name + ' · ' + formId : name);
  }));
  formSelect.value = id ?? '';
  byId('responses-search').value = filters.query;
  byId('responses-sort').value = filters.sort;
  byId('responses-source').value = filters.source;
  byId('responses-scope-note').textContent = id === null
    ? 'Fictional examples and responses added on this device.'
    : formName(collection, id) + ' · Fictional examples and responses added on this device.';
}

function returnToList() {
  const url = collectionLink(entryFromList ? entryFromList.scope : destination.id);
  return link('Back to responses', url, 'df-button df-button--quiet');
}

function reloadFromStorage() {
  collection = readWorkspaceResponses();
  render();
  focusResponsesHeading();
}

function missingFormNote() {
  const { id } = destination;
  if (id === null || collection.forms.has(id) || collection.formsStatus !== 'ready') return null;
  return message('Form not found', 'The original form is missing from this browser. Any readable submissions linked to its ID remain available.', {
    kind: 'warning', button: link('All responses', '#responses', 'df-button')
  });
}

function renderList() {
  syncControls();
  const container = byId('responses-results');
  container.replaceChildren();
  byId('responses-export').disabled = true;
  byId('responses-export-scope').textContent = '';
  const storageIssues = collection.issues ?? [];
  if (storageIssues.length) {
    container.append(message('Local data needs attention', storageIssues.join(' '), {
      kind: 'warning', button: link('Review local data in Settings', '#settings', 'df-button')
    }));
  }
  byId('responses-count').textContent = '';
  byId('responses-pagination').hidden = true;
  const failed = collection.status !== 'ready';
  byId('responses-search').disabled = failed;
  byId('responses-sort').disabled = failed;
  if (failed) {
    container.append(storageError());
    return;
  }
  const missing = missingFormNote();
  if (missing) container.append(missing);
  if (collection.formsStatus !== 'ready' && !storageIssues.length) {
    container.append(message('Some form names are unavailable',
      'Readable records can still be inspected using their form IDs.', { kind: 'warning' }));
  }
  const settings = readLocalJson(STORAGE_KEYS.SETTINGS, {});
  const configuredSize = settings.value?.recordsPerPage;
  const pageSize = Number.isInteger(configuredSize) && configuredSize >= 1 && configuredSize <= 50
    ? configuredSize : DEFAULT_SETTINGS.recordsPerPage;
  const result = responseResults(collection, { ...filters, formId: destination.id, pageSize });
  byId('responses-export').disabled = result.count === 0;
  byId('responses-export-scope').textContent = result.count + ' readable responses · all matching pages' + (result.invalid || result.malformed ? ' · invalid entries excluded' : '');
  if (result.invalid || result.malformed) {
    const parts = [];
    if (result.invalid) parts.push(result.invalid + (result.invalid === 1 ? ' record could' : ' records could') + ' not be displayed.');
    if (result.malformed) parts.push(result.malformed + (result.malformed === 1 ? ' form group is' : ' form groups are') + ' unreadable.');
    container.append(message('Some response data is invalid',
      parts.join(' ') + ' Those entries remain in browser storage.', { kind: 'warning' }));
  }
  if (!result.total) {
    if (!missing && !result.invalid && !result.malformed) {
      container.append(message('No responses yet', destination.id === null
        ? 'Submissions will appear here after someone fills in a saved form on this browser.'
        : 'Submissions for this form will appear here after it is filled in on this browser.',
      { button: link('Go to Forms', '#forms', 'df-button') }));
    }
    return;
  }
  if (!result.count) {
    byId('responses-count').textContent = '0 of ' + result.total + ' readable responses';
    container.append(message('No matching responses', 'Try a different search or clear your search terms.', {
      button: action('Clear search', () => {
        filters.query = '';
        renderList();
        byId('responses-search').focus();
      })
    }));
    return;
  }
  filters.page = result.page;
  const first = (result.page - 1) * pageSize + 1;
  const last = first + result.rows.length - 1;
  byId('responses-count').textContent = (first === last ? first : first + '–' + last)
    + ' of ' + result.count + (result.count === 1 ? ' response' : ' responses')
    + (result.total === result.count ? '' : ' · ' + result.total + ' in this view');
  container.append(renderTable(result), renderMobileList(result.rows));
  byId('responses-pagination').hidden = result.pages < 2;
  byId('responses-page-number').textContent = 'Page ' + result.page + ' of ' + result.pages;
  byId('responses-prev').disabled = result.page === 1;
  byId('responses-next').disabled = result.page === result.pages;
}

function responseLink(entry, text, className = '') {
  const node = link(text, detailLink(entry), className);
  node.dataset.responseLink = '';
  node.setAttribute('aria-label', 'Open response ' + entry.record.id + ' · ' + formName(collection, entry.formId)
    + ' · ' + responseTime(entry.record.createdAt));
  return node;
}

function renderTable({ rows, columns }) {
  const wrap = element('div', '', 'responses-table-wrap');
  const visibleColumns = columns.slice(0, columnLimit);
  if (columns.length) {
    wrap.append(element('p', (columns.length > columnLimit ? 'Showing ' + columnLimit + ' of ' + columns.length + ' question columns. ' : '')
      + 'Question labels come from the submission. Open a response for complete answers.', 'response-note responses-table-note'));
  }
  const scroll = element('div', '', 'df-table-region');
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'Responses table, scroll horizontally for additional columns');
  const table = element('table', '', 'df-table');
  if (destination.id === null) table.classList.add('responses-all-table');
  table.append(element('caption', 'Local responses', 'df-sr-only'));
  const head = table.createTHead().insertRow();
  for (const title of ['Submitted', ...(destination.id === null ? ['Form'] : []), 'Answers', ...visibleColumns.map(answerLabel)]) {
    const cell = element('th', title);
    cell.scope = 'col';
    head.append(cell);
  }
  head.cells[destination.id === null ? 2 : 1].classList.add('responses-answer-count');
  visibleColumns.forEach((field, index) => {
    const cell = head.cells[head.cells.length - visibleColumns.length + index];
    cell.append(element('span', field.type || 'Type unavailable', 'response-reference'));
    if (field.label && columns.some(other => other.id !== field.id && other.label === field.label)) {
      cell.append(element('span', field.id, 'response-reference'));
    }
  });
  const body = table.createTBody();
  for (const entry of rows) {
    const { record, formId } = entry;
    const row = body.insertRow();
    const open = responseLink(entry, '', 'response-open');
    open.append(time(record.createdAt), element('span', entry.source === 'example' ? 'Fictional example' : 'Added on this device', 'release-source'), element('span', record.id, 'response-reference'));
    const first = row.insertCell();
    first.append(open);
    if (destination.id === null) {
      const formCell = row.insertCell();
      formCell.textContent = formName(collection, formId);
      if (!collection.forms.has(formId)) formCell.append(element('span', formId, 'response-reference'));
    }
    const count = row.insertCell();
    count.className = 'responses-answer-count';
    count.textContent = Object.keys(record.data).length;
    const fields = new Map(submittedFields(record).map(field => [field.key, field]));
    for (const column of visibleColumns) {
      const cell = row.insertCell();
      const field = fields.get(column.key);
      cell.append(field ? answerValue(field.value, 'response-cell')
        : element('span', 'Not in this record', 'response-cell response-empty-value'));
    }
  }
  scroll.append(table);
  wrap.append(scroll);
  return wrap;
}

function renderMobileList(rows) {
  const list = element('ul', '', 'responses-mobile-list');
  list.setAttribute('aria-label', 'Local responses');
  list.setAttribute('role', 'list');
  for (const entry of rows) {
    const item = element('li');
    const { record, formId } = entry;
    const open = responseLink(entry, '');
    const count = Object.keys(record.data).length;
    open.append(time(record.createdAt), element('span', entry.source === 'example' ? 'Fictional example' : 'Added on this device', 'release-source'));
    if (destination.id === null) open.append(element('span', formName(collection, formId), 'response-form-name'));
    open.append(element('span', record.id + ' · ' + count + (count === 1 ? ' stored value' : ' stored values'), 'response-reference'));
    item.append(open);
    list.append(item);
  }
  return list;
}

function storageError() {
  const malformed = collection.status === 'malformed';
  return message(malformed ? 'Response storage is malformed' : 'Response storage is unavailable',
    malformed ? 'Saved response data could not be read as a record collection. Its contents have been left in place.'
      : 'This browser did not allow access to saved responses. Check storage access and retry.', {
      kind: 'danger', button: action('Retry reading', reloadFromStorage)
    });
}

function renderDetail() {
  const detail = byId('response-detail');
  const { id, recordId } = destination;
  const heading = element('h1', 'Response details');
  heading.id = detailTitle;
  heading.tabIndex = -1;
  const toolbar = element('div', '', 'response-detail-toolbar');
  toolbar.append(returnToList());
  detail.replaceChildren(toolbar, heading);
  if (collection.status !== 'ready') {
    detail.append(storageError());
    return;
  }
  const group = collection.groups.get(id);
  const entry = group?.entries.find(({ record }) => record.id === recordId);
  if (!entry) {
    const missing = missingFormNote();
    if (missing) detail.append(missing);
    detail.append(message(group?.status === 'malformed' ? 'Form response data is malformed' : 'Response unavailable',
      group?.invalid ? 'This response may be missing, malformed or have a duplicate ID. Unreadable records remain in storage.'
        : 'This response could not be found in the readable records for this form.', { kind: 'warning' }));
    return;
  }
  const { record } = entry;
  if (entry.source !== 'example') toolbar.append(action('Delete response', event => openDelete(entry, event.currentTarget), 'df-button df-button--danger'));
  const header = element('header', '', 'response-detail-header');
  header.append(element('p', entry.source === 'example' ? 'FICTIONAL EXAMPLE · PROTECTED' : 'ADDED ON THIS DEVICE', 'release-eyebrow'), heading, element('p', formName(collection, id) + ' · ' + id, 'response-meta'),
    element('p', 'Record ID: ' + record.id, 'response-reference'));
  for (const [label, value] of [['Submitted', record.createdAt], ['Last updated', record.updatedAt]]) {
    const line = element('p', label + ': ', 'response-meta');
    const stamp = time(value);
    line.append(stamp);
    if (stamp.dateTime) line.append(' · ' + value);
    header.append(line);
  }
  detail.append(header);
  if (!collection.forms.has(id)) {
    detail.append(message(formName(collection, id), 'The stored form ID is shown above. Answers below use the submission’s own metadata.', { kind: 'warning' }));
  }
  detail.append(element('h2', 'Submitted answers'));
  const fields = submittedFields(record);
  if (!fields.length) {
    detail.append(element('p', 'This record has no stored answers or field metadata.', 'response-note'));
    return;
  }
  if (fields.some(field => !field.label)) {
    detail.append(element('p', 'Where a submitted label is unavailable, the stored field ID identifies the answer.', 'response-note'));
  }
  const answers = element('dl', '', 'response-answers');
  for (const field of fields) {
    const row = element('div', '', 'response-answer');
    const term = element('dt', answerLabel(field));
    term.append(element('p', fieldContext(field), 'response-meta'));
    const definition = element('dd');
    definition.append(answerValue(field.value));
    for (const [key, value] of field.extra) definition.append(element('p', key + ': ' + answerText(value), 'response-meta response-extra'));
    row.append(term, definition);
    answers.append(row);
  }
  detail.append(answers);
}

function render() {
  byId('responses-list').hidden = Boolean(destination.recordId);
  byId('response-detail').hidden = !destination.recordId;
  if (destination.recordId) renderDetail();
  else renderList();
}

function openDelete(entry, opener) {
  if (entry.source === 'example') return;
  pendingDelete = { entry, opener };
  const { formId, record } = entry;
  byId('response-delete-description').textContent = 'Permanently delete ' + record.id + ' from '
    + formName(collection, formId) + '? This removes one response from this browser. There is no undo.';
  byId('response-delete-error').hidden = true;
  byId('response-delete-confirm').disabled = false;
  applyTheme();
  byId('response-delete-dialog').showModal();
  byId('response-delete-cancel').focus();
}

const deletionErrors = {
  protected: 'This built-in example is protected.',
  unavailable: 'Response storage is unavailable. Check browser storage access and retry.',
  malformed: 'Response storage could not be read. This attempt made no changes. Close this dialog and retry reading after checking storage.',
  missing: 'This response is no longer present. This attempt made no changes. Close this dialog to refresh.',
  conflict: 'Saved response data changed. This attempt made no changes. Close this dialog and review the latest data before retrying.',
  'unsafe-number': 'The collection contains a number this app cannot safely rewrite. No records were changed. Preserve the original browser storage for recovery.',
  failed: 'Could not delete this response in browser storage. The write did not complete. Check browser storage and retry.'
};

export function initResponses(onNavigate) {
  navigate = onNavigate;
  const dialog = byId('response-delete-dialog');
  const clearDelete = () => {
    const pending = pendingDelete;
    pendingDelete = null;
    return pending;
  };
  dialog.addEventListener('close', () => {
    const pending = clearDelete();
    if (!pending || !destination?.recordId) return;
    if (byId('response-delete-confirm').disabled) {
      reloadFromStorage();
    } else {
      pending.opener.focus();
    }
  });
  byId('response-delete-cancel').addEventListener('click', () => dialog.close());
  byId('response-delete-confirm').addEventListener('click', () => {
    if (!pendingDelete) return;
    const result = removeResponse(pendingDelete.entry);
    if (result === 'saved') {
      clearDelete();
      dialog.close();
      announceDeletion = true;
      const back = returnToList().getAttribute('href');
      navigate(back);
      refreshData();
      return;
    }
    const error = byId('response-delete-error');
    error.textContent = deletionErrors[result];
    error.hidden = false;
    if (['missing', 'conflict', 'malformed', 'unsafe-number'].includes(result)) {
      byId('response-delete-confirm').disabled = true;
      byId('response-delete-cancel').focus();
    }
  });
  byId('responses-source').addEventListener('change', event => {
    filters.source = event.target.value;
    filters.page = 1;
    renderList();
  });
  byId('responses-export').addEventListener('click', () => {
    collection = readWorkspaceResponses();
    const result = responseResults(collection, { ...filters, formId: destination.id, pageSize: 10 });
    if (!result.count) {
      renderList();
      byId('responses-feedback').textContent = 'No readable responses match the export.';
      return;
    }
    const csv = responseCsv(collection, result.matches);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const download = link('', url);
    download.download = 'dataforge-responses-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    byId('responses-feedback').textContent = result.count + ' readable responses exported. Source is included in the CSV.';
    renderList();
  });
  byId('responses-form').addEventListener('change', event => navigate(collectionLink(event.target.value || null)));
  byId('responses-search').addEventListener('input', event => {
    filters.query = event.target.value;
    filters.page = 1;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderList, 180);
  });
  byId('responses-sort').addEventListener('change', event => {
    filters.sort = event.target.value;
    filters.page = 1;
    renderList();
  });
  for (const [id, step] of [['responses-prev', -1], ['responses-next', 1]]) {
    byId(id).addEventListener('click', () => {
      filters.page += step;
      renderList();
      if (byId(id).disabled) byId(step === 1 ? 'responses-prev' : 'responses-next').focus({ preventScroll: true });
    });
  }
  byId('responses-results').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const opener = event.target.closest('[data-response-link]');
    if (opener) entryFromList = { scope: destination.id, url: opener.getAttribute('href') };
  });
  window.addEventListener('storage', event => {
    if (!destination || dialog.open || (event.key !== null && !Object.values(STORAGE_KEYS).includes(event.key))) return;
    const focused = document.activeElement;
    collection = readWorkspaceResponses();
    render();
    if (focused && !focused.isConnected) {
      returnFocus = focused.getAttribute('href');
      focusResponsesHeading();
    }
  });
}

export function setResponsesDestination(next) {
  clearTimeout(searchTimer);
  const previous = destination;
  destination = next;
  if (pendingDelete) {
    pendingDelete = null;
    byId('response-delete-dialog').close();
  }
  if (!next) {
    entryFromList = null;
    return;
  }
  byId('responses-feedback').textContent = '';
  returnFocus = null;
  if (!next.recordId) {
    if (previous?.recordId && entryFromList?.scope === next.id) returnFocus = entryFromList.url;
    else if (previous?.id !== next.id) filters = { ...filters, query: '', page: 1 };
    entryFromList = null;
  } else if (entryFromList?.url !== detailLink({ formId: next.id, record: { id: next.recordId } })) {
    entryFromList = null;
  }
  collection = readWorkspaceResponses();
  render();
}

export function focusResponsesHeading() {
  const rowLink = returnFocus && [...byId('responses-results').querySelectorAll('[data-response-link]')]
    .find(node => node.getAttribute('href') === returnFocus && node.getClientRects().length);
  (rowLink || byId(destination.recordId ? detailTitle : listTitle))?.focus({ preventScroll: !rowLink });
  returnFocus = null;
  if (announceDeletion) {
    announceDeletion = false;
    byId('responses-feedback').textContent = 'Response deleted from this browser.';
    const result = byId('responses-results');
    result.prepend(element('p', 'Response deleted from this browser.', 'df-alert df-alert--success'));
  }
}
