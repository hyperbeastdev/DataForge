import { readWorkspaceResponses, formName } from './response-data.js';
import { selectInsightEntries, summarizeQuestions, responseActivity } from './insights-data.js';
import { element, link, feedback, bars } from './release-ui.js';

let formId = null;
let navigate;
const format = number => number == null ? 'Unavailable' : number.toLocaleString(undefined, { maximumFractionDigits: 2 });

export function renderInsights(nextId = formId) {
  formId = nextId;
  const collection = readWorkspaceResponses();
  const select = document.getElementById('insights-form');
  const ids = [...new Set([...collection.forms.keys(), ...collection.groups.keys()])];
  if (formId && !ids.includes(formId)) ids.push(formId);
  select.replaceChildren();
  for (const [id, label] of [['', 'All forms'], ...ids.map(id => [id, formName(collection, id)])]) {
    const option = element('option', label); option.value = id; select.append(option);
  }
  select.value = formId ?? '';
  const from = document.getElementById('insights-from');
  const to = document.getElementById('insights-to');
  for (const input of [from, to]) input.toggleAttribute('data-empty', !input.value);
  const filter = {
    formId, source: document.getElementById('insights-source').value,
    from: from.value, to: to.value
  };
  const selected = selectInsightEntries(collection, filter);
  const messages = [...collection.issues];
  if (selected.invalid || selected.malformed) messages.push('Unreadable records were excluded from these calculations.');
  feedback(document.getElementById('insights-feedback'), messages, { recovery: collection.issues.length > 0 });
  const content = document.getElementById('insights-content');
  content.replaceChildren();
  if (selected.status !== 'ready') {
    content.append(element('p', 'Choose valid dates with the start on or before the end.', 'release-warning'));
    return;
  }
  const { entries } = selected;
  const exampleCount = entries.filter(entry => entry.source === 'example').length;
  const summary = element('div', '', 'release-summary');
  const localCount = entries.length - exampleCount;
  const localSummary = collection.localRecordsStatus === 'ready' ? localCount + ' added on this device'
    : collection.localRecordsStatus === 'partial' ? localCount + ' readable local responses' : 'local responses unavailable';
  summary.append(element('p', entries.length.toLocaleString() + ' responses', 'release-total'),
    element('p', exampleCount + ' fictional examples · ' + localSummary, 'release-muted'),
    link('Inspect responses →', '#responses' + (formId ? '?id=' + encodeURIComponent(formId) : ''), 'dash-link'));
  content.append(summary);
  if (!entries.length) {
    const canReadSelection = filter.source === 'example' || collection.localRecordsStatus === 'ready';
    content.append(element('h2', canReadSelection ? 'No responses in this selection' : 'No readable responses in this selection'), element('p', 'Choose another form, source or date range.', 'release-muted'));
    return;
  }
  const activity = responseActivity(entries);
  if (activity.values.length) {
    const chart = bars('Response activity', activity.values, {
      actionLabel: 'Focus this date range →',
      onSelect: period => {
        document.getElementById('insights-from').value = period.from;
        document.getElementById('insights-to').value = period.to;
        renderInsights();
        document.getElementById('insights-from').focus();
      }
    });
    chart.classList.add('release-activity');
    chart.prepend(element('p', activity.from + ' to ' + activity.to + ' · UTC submission dates', 'release-muted'));
    content.append(chart);
  }
  if (activity.unavailable) content.append(element('p', activity.unavailable + ' responses have unavailable submission dates.', 'release-muted'));
  if (!formId) {
    const counts = new Map();
    for (const entry of entries) counts.set(entry.formId, (counts.get(entry.formId) ?? 0) + 1);
    content.append(bars('Responses by form', [...counts].map(([id, count]) => ({ id, label: formName(collection, id), count })), {
      percent: true, total: entries.length, actionLabel: 'Explore this form →',
      onSelect: item => navigate('insights?id=' + encodeURIComponent(item.id))
    }));
    content.append(element('p', 'Select a form above to explore its question summaries.', 'release-muted'));
    return;
  }
  const questions = element('div', '', 'insight-questions');
  const summaries = summarizeQuestions(entries);
  summaries.forEach((summary, index) => {
    const section = element('section', '', 'insight-question');
    section.append(element('p', summary.type || 'Historical type unavailable', 'release-eyebrow'),
      element('h2', summary.label));
    if (summaries.some((other, otherIndex) => otherIndex !== index && other.id === summary.id)) {
      section.append(element('p', 'Separate submitted definition · ' + summary.id + ' · group ' + (index + 1), 'release-muted'));
    }
    if (summary.invalid || summary.missing || summary.absent) {
      section.append(element('p', summary.count + ' valid · ' + summary.missing + ' empty · ' + summary.invalid + ' invalid or untyped · ' + summary.absent + ' absent from this definition', 'release-muted'));
    }
    if (['number', 'rating'].includes(summary.type)) {
      const stats = element('dl', '', 'insight-stats');
      for (const [label, value] of [['Answers', summary.count], ['Average', summary.average], ['Minimum', summary.min], ['Maximum', summary.max], ...(summary.type === 'number' ? [['Sum', summary.sum]] : [])]) {
        const item = element('div'); item.append(element('dt', label), element('dd', format(value))); stats.append(item);
      }
      section.append(stats);
      if (summary.type === 'rating') {
        section.append(element('p', summary.rules.min != null && summary.rules.max != null
          ? 'Submitted scale ' + summary.rules.min + '–' + summary.rules.max
          : 'Original rating scale unavailable.', 'release-muted'));
      }
    }
    if (summary.distribution.length) section.append(bars('Answer distribution', summary.distribution, { percent: true, total: summary.count }));
    if (!['number', 'rating', 'select', 'radio'].includes(summary.type)) {
      section.append(element('p', 'Complete submitted values are available in response details.', 'release-muted'));
      section.append(link('View answers →', '#responses?id=' + encodeURIComponent(formId), 'dash-link'));
    }
    questions.append(section);
  });
  content.append(questions);
}

export function initInsights(onNavigate) {
  navigate = onNavigate;
  document.getElementById('insights-form').addEventListener('change', event => navigate('insights' + (event.target.value ? '?id=' + encodeURIComponent(event.target.value) : '')));
  for (const id of ['insights-source', 'insights-from', 'insights-to']) document.getElementById(id).addEventListener('change', () => renderInsights());
  document.getElementById('insights-reset').addEventListener('click', () => {
    document.getElementById('insights-source').value = 'all';
    document.getElementById('insights-from').value = '';
    document.getElementById('insights-to').value = '';
    renderInsights();
  });
}
