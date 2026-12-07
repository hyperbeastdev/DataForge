import { TEMPLATE_CATALOG } from './template-catalog.js';
import { EXAMPLE_FORMS } from './example-data.js';
import { createFromTemplate } from './forms-workspace-data.js';
import { instantiateTemplate } from './schema.js';
import { renderBuilderPreview } from './builder-preview.js';
import { refreshData } from './state.js';
import { applyTheme } from './theme.js';
import { element, link, button } from './release-ui.js';

let navigate;
let opener;

function useTemplate(id, trigger) {
  trigger.disabled = true;
  const result = createFromTemplate(id);
  trigger.disabled = false;
  const status = document.getElementById('templates-feedback');
  if (result.status !== 'saved') {
    status.textContent = 'Couldn’t create this form. Existing forms are retained.';
    if (result.status === 'unavailable') {
      status.append(' ', link('Review local data in Settings', '#settings', 'dash-link'));
    } else if (result.status === 'failed') {
      status.append(' Check that the browser can save site data and try again.');
    }
    return;
  }
  status.textContent = '';
  refreshData();
  navigate('builder?id=' + encodeURIComponent(result.form.id));
}

function preview(template, trigger) {
  const dialog = document.getElementById('template-preview-dialog');
  opener = trigger;
  document.getElementById('template-preview-title').textContent = template.name;
  renderBuilderPreview(instantiateTemplate(template.id), document.getElementById('template-preview-content'));
  applyTheme();
  dialog.showModal();
  document.getElementById('template-preview-close').focus();
}

export function renderTemplates() {
  document.getElementById('templates-feedback').textContent = '';
  const query = document.getElementById('templates-search').value.trim().toLowerCase();
  const category = document.getElementById('templates-category').value;
  const matches = TEMPLATE_CATALOG.filter(template =>
    (category === 'all' || template.category === category)
    && (template.name + ' ' + template.description).toLowerCase().includes(query));
  const list = document.getElementById('templates-list');
  list.replaceChildren();
  document.getElementById('templates-count').textContent = matches.length + ' of 8 templates';
  if (!matches.length) {
    list.append(element('p', 'No templates match. Try a different search or category.', 'release-empty'));
    return;
  }
  for (const template of matches) {
    const item = element('li', '', 'template-row');
    const body = element('div');
    body.append(element('p', template.category + ' · ' + template.fields.length + ' questions', 'release-eyebrow'),
      element('h2', template.name), element('p', template.description, 'release-muted'));
    const actions = element('div', '', 'release-actions');
    actions.append(
      button('Use template', event => useTemplate(template.id, event.currentTarget), 'df-button df-button--primary'),
      button('Preview', event => preview(template, event.currentTarget)),
      link('Explore example →', '#insights?id=' + EXAMPLE_FORMS.find(form => form.templateId === template.id).id, 'dash-link')
    );
    body.append(actions);
    const types = [...new Set(template.fields.map(field => field.type))];
    const detail = element('p', 'Includes ' + types.join(', ') + '.', 'template-field-note');
    item.append(body, detail);
    list.append(item);
  }
}

export function initTemplates(onNavigate) {
  navigate = onNavigate;
  document.getElementById('templates-search').addEventListener('input', renderTemplates);
  document.getElementById('templates-category').addEventListener('change', renderTemplates);
  const dialog = document.getElementById('template-preview-dialog');
  document.getElementById('template-preview-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.getElementById('template-preview-content').replaceChildren();
    if (opener?.isConnected && opener.getClientRects().length) opener.focus();
  });
}
