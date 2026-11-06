/** Browser-local respondent controller. Preview owns a separate renderer and state. */
import * as storage from './storage.js';
import * as state from './state.js';
import { validateSchema } from './schema.js';
import { validateFieldValue } from './validation.js';
import { submitLocalResponse, runnerComposition } from './runner-submission.js';

let currentForm = null;
let isSubmitting = false;
let completed = false;
let theme = 'system';
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function applyTheme() {
  const section = document.getElementById('view-fill');
  if (section) section.dataset.theme = theme === 'system' ? (media?.matches ? 'dark' : 'light') : theme;
}

export function setRunnerRouteActive(active) {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('runner-active', active);
  applyTheme();
}

export function focusRunnerHeading() {
  const heading = document.querySelector('#view-fill h1');
  if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
}

function frame(container) {
  container.replaceChildren();
  const shell = element('div', 'respondent-shell');
  const masthead = element('header', 'respondent-masthead');
  masthead.append(element('span', 'respondent-wordmark', 'DataForge.'));
  const label = element('label', 'respondent-theme', 'Theme');
  const select = element('select', 'df-input');
  select.id = 'runner-theme';
  for (const [value, text] of [['system','System'],['light','Light'],['dark','Dark']]) {
    const option = element('option', '', text); option.value = value; select.append(option);
  }
  select.value = theme;
  select.addEventListener('change', () => { theme = select.value; applyTheme(); });
  label.append(select); masthead.append(label); shell.append(masthead); container.append(shell);
  applyTheme();
  return shell;
}

function workspaceLink() {
  const link = element('a', 'respondent-workspace-link', 'Return to local workspace');
  link.href = '#forms';
  return link;
}

function unavailable(container, title, message) {
  const shell = frame(container);
  const content = element('div', 'respondent-unavailable');
  content.append(element('h1', '', title), element('p', '', message), workspaceLink());
  shell.append(content);
}

export function loadFormRunner(formId) {
  const container = document.getElementById('form-runner-container');
  if (!container) return;
  // Clear old identity before every early return: an unavailable route cannot submit an old form.
  currentForm = null;
  isSubmitting = false;
  completed = false;
  if (!formId) {
    unavailable(container, 'Choose a local form', 'Open a saved form from the local workspace. Nothing has been submitted.');
    return;
  }
  const saved = storage.getFormById(formId);
  if (!saved) {
    unavailable(container, 'This local form is unavailable', 'It may be missing, or browser storage may be blocked or unreadable. Forms are available only in the browser and profile where they were saved. Existing data has not been replaced.');
    return;
  }
  if (!validateSchema(saved).valid) {
    unavailable(container, 'This form needs attention', 'Its saved configuration is invalid. Ask the owner to review the form. Existing data is retained and no response can be submitted here.');
    return;
  }
  if (!saved.fields.length) {
    unavailable(container, 'No questions yet', 'The owner needs to add and save questions before this form can accept a local response.');
    return;
  }
  currentForm = JSON.parse(JSON.stringify(saved));
  renderFormRunner(container, currentForm);
}

function guidance(field) {
  const parts = [];
  if (field.type === 'number') {
    if (field.min != null && field.min !== '') parts.push(`Minimum ${field.min}.`);
    if (field.max != null && field.max !== '') parts.push(`Maximum ${field.max}.`);
    if (field.step && field.step !== 'any') parts.push(`Use increments of ${field.step}${field.min != null && field.min !== '' ? ' from ' + field.min : ' from zero'}.`);
  }
  if (field.type === 'date') {
    if (field.min) parts.push(`On or after ${field.min}.`);
    if (field.max) parts.push(`On or before ${field.max}.`);
  }
  if (field.maxLength != null) parts.push(`Up to ${field.maxLength} characters.`);
  if (field.type === 'rating') parts.push(`Choose a rating from ${field.min ?? 1} to ${field.max ?? 5}.`);
  return parts.join(' ');
}

function renderField(field, index) {
  const grouped = ['radio','rating'].includes(field.type);
  const group = element(grouped ? 'fieldset' : 'div', 'respondent-question');
  group.id = 'group_' + field.id;
  const label = element(grouped ? 'legend' : 'label', 'respondent-label');
  label.append(element('span', 'respondent-index', String(index + 1).padStart(2, '0')),
    document.createTextNode(field.label));
  label.id = 'label_' + field.id;
  if (!grouped) label.htmlFor = 'field_' + field.id;
  if (field.required) {
    const required = element('span', 'respondent-required', ' *');
    required.setAttribute('aria-hidden', 'true'); label.append(required);
    label.append(element('span', 'df-sr-only', ' (required)'));
  } else label.append(element('span', 'respondent-optional', 'Optional'));
  group.append(label);
  const helpText = guidance(field);
  const describedBy = (helpText ? 'help_' + field.id + ' ' : '') + 'error_' + field.id;
  function decorate(control) {
    control.name = field.id;
    control.required = !!field.required;
    control.setAttribute('aria-describedby', describedBy);
    control.setAttribute('aria-invalid', 'false');
    return control;
  }
  if (grouped) {
    const choices = element('div', field.type === 'rating' ? 'respondent-rating' : 'respondent-choices');
    const values = field.type === 'rating'
      ? Array.from({ length: Number(field.max ?? 5) - Number(field.min ?? 1) + 1 }, (_, i) => String(i + Number(field.min ?? 1)))
      : field.options;
    values.forEach((value, optionIndex) => {
      const choice = element('label', 'df-choice');
      const control = decorate(element('input'));
      control.type = 'radio'; control.value = value; control.id = 'field_' + field.id + '_' + optionIndex;
      if (field.type === 'rating') control.setAttribute('aria-label', `${value} of ${field.max ?? 5}`);
      choice.append(control, element('span', '', value)); choices.append(choice);
    });
    group.append(choices);
  } else {
    const control = decorate(element(field.type === 'textarea' ? 'textarea' : field.type === 'select' ? 'select' : 'input', 'df-input'));
    control.id = 'field_' + field.id;
    if (control.tagName === 'INPUT') control.type = field.type;
    if (field.type === 'email') control.autocomplete = 'email';
    if (field.placeholder) control.placeholder = field.placeholder;
    for (const key of ['min','max','step','maxLength','rows']) {
      if (field[key] !== undefined && field[key] !== null && field[key] !== '') control.setAttribute(key, String(field[key]));
    }
    if (field.type === 'number' && !field.step) control.step = 'any';
    if (field.type === 'select') {
      const empty = element('option', '', 'Choose an option'); empty.value = ''; control.append(empty);
      field.options.forEach(value => { const option = element('option', '', value); option.value = value; control.append(option); });
    }
    group.append(control);
  }
  if (helpText) { const help = element('p', 'df-help', helpText); help.id = 'help_' + field.id; group.append(help); }
  const error = element('p', 'df-error'); error.id = 'error_' + field.id; error.hidden = true; group.append(error);
  return group;
}

function renderFormRunner(container, form) {
  const shell = frame(container);
  const layout = element('div', 'respondent-layout');
  layout.dataset.composition = runnerComposition(form);
  const context = element('div', 'respondent-context');
  context.append(element('p', 'respondent-eyebrow', 'LOCAL FORM'), element('h1', 'respondent-title', form.name));
  if (form.description) context.append(element('p', 'respondent-description', form.description));
  context.append(element('p', 'respondent-meta', `${form.fields.length} ${form.fields.length === 1 ? 'question' : 'questions'} · Required questions are marked *`));
  const formEl = element('form', 'respondent-form');
  formEl.id = 'runner-submission-form'; formEl.noValidate = true;
  const summary = element('div', 'df-alert df-alert--danger respondent-summary');
  summary.id = 'runner-error-summary'; summary.tabIndex = -1; summary.hidden = true;
  const live = element('p', 'df-sr-only'); live.id = 'runner-live'; live.setAttribute('role','status');
  formEl.append(live, summary);
  form.fields.forEach((field,index) => formEl.append(renderField(field,index)));
  const footer = element('footer', 'respondent-footer');
  footer.append(element('p', 'df-help', 'Saved only in this browser and profile. This local link does not collect responses from other devices.'));
  const status = element('p', 'respondent-save-status'); status.id = 'runner-save-status'; status.tabIndex = -1; status.setAttribute('role','status');
  const actions = element('div', 'respondent-actions');
  const clear = element('button','df-button df-button--quiet','Clear answers'); clear.type = 'button'; clear.id = 'runner-btn-reset';
  const submit = element('button','df-button df-button--primary','Submit response'); submit.type = 'submit'; submit.id = 'runner-btn-submit';
  actions.append(clear,submit); footer.append(status,actions); formEl.append(footer);
  layout.append(context,formEl); shell.append(layout);
  formEl.addEventListener('submit', event => { event.preventDefault(); handleFormSubmission(container,form); });
  // Revalidate only a previously marked field; never erase a still-invalid error on typing.
  const revalidate = event => {
    const field = form.fields.find(item => item.id === event.target.name);
    if (!field || document.getElementById('error_' + field.id).hidden) return;
    const values = collectAnswers(formEl,form);
    const result = validateFieldValue(field,values[field.id]);
    setFieldError(container,field.id,result.error);
  };
  formEl.addEventListener('input',revalidate); formEl.addEventListener('change',revalidate);
  clear.addEventListener('click', () => {
    formEl.reset(); form.fields.forEach(field => setFieldError(container,field.id,null));
    summary.hidden = true; status.textContent = ''; live.textContent = 'Answers cleared. Nothing was submitted.';
    formEl.querySelector('input,select,textarea')?.focus();
  });
}

function collectAnswers(formEl, form) {
  const data = new FormData(formEl);
  return Object.fromEntries(form.fields.map(field => {
    const value = data.get(field.id) ?? '';
    // Preserve the existing record representation: ratings are numbers, other controls strings.
    return [field.id, field.type === 'rating' && value !== '' ? Number(value) : value];
  }));
}

function setFieldError(container, id, message) {
  const error = container.querySelector('#error_' + id);
  error.textContent = message || ''; error.hidden = !message;
  for (const control of container.querySelectorAll(`[name="${id}"]`)) control.setAttribute('aria-invalid', String(!!message));
}

export function handleFormSubmission(container, form) {
  if (isSubmitting || completed || form !== currentForm) return;
  const formEl = container.querySelector('#runner-submission-form');
  if (!formEl) return;
  const values = collectAnswers(formEl,form);
  const button = container.querySelector('#runner-btn-submit');
  const summary = container.querySelector('#runner-error-summary');
  const status = container.querySelector('#runner-save-status');
  isSubmitting = true; button.disabled = true; button.textContent = 'Saving locally…'; formEl.setAttribute('aria-busy','true');
  try {
    const result = submitLocalResponse(form,values);
    for (const field of form.fields) setFieldError(container,field.id,null);
    if (result.status === 'invalid') {
      for (const field of form.fields) setFieldError(container,field.id,result.validation.errors[field.id]);
      summary.replaceChildren(element('p','','Review the highlighted answers. Your entries are retained.'));
      const links = element('ul');
      for (const field of form.fields.filter(field => result.validation.errors[field.id])) {
        const item = element('li'), link = element('a','',result.validation.errors[field.id]);
        const target = container.querySelector(`[name="${field.id}"]`);
        link.href = '#' + target.id;
        link.addEventListener('click',event => { event.preventDefault(); target.focus(); });
        item.append(link); links.append(item);
      }
      summary.append(links); summary.hidden = false; status.textContent = '';
      container.querySelector('#runner-live').textContent = `${links.children.length} questions need attention. Your entries are retained.`;
      container.querySelector(`[name="${result.validation.firstInvalidFieldId}"]`)?.focus();
      return;
    }
    if (result.status === 'failed') {
      summary.hidden = true;
      status.dataset.kind = 'error';
      status.textContent = 'Could not save in this browser. Your answers are still here. Check browser storage and retry; do not reload this page.';
      status.focus();
      return;
    }
    // Only an acknowledged write permits replacing entered answers with a receipt.
    completed = true;
    state.refreshData();
    renderSuccess(container,form);
  } finally {
    isSubmitting = false;
    button.disabled = false; button.textContent = 'Submit response'; formEl.removeAttribute('aria-busy');
  }
}

function renderSuccess(container, form) {
  const shell = frame(container);
  const receipt = element('div','respondent-receipt');
  receipt.append(element('p','respondent-eyebrow','SAVED IN THIS BROWSER'));
  const heading = element('h1','respondent-title','Your response is saved'); heading.id = 'runner-success-title'; heading.tabIndex = -1;
  receipt.append(heading,element('p','',form.name),element('p','df-help','The response is stored in this browser and profile only. It has not been sent to a server or synchronized to another device.'));
  const actions = element('div','respondent-receipt-actions');
  const another = element('button','df-button df-button--primary','Submit another response'); another.type='button'; another.id='btn-submit-another';
  another.addEventListener('click', () => { loadFormRunner(form.id); document.querySelector('#runner-submission-form input, #runner-submission-form select, #runner-submission-form textarea')?.focus(); });
  actions.append(another,workspaceLink()); receipt.append(actions); shell.append(receipt); heading.focus();
}

export function initFormRunner() {
  media?.addEventListener('change',applyTheme);
}
