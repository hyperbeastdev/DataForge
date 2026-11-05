// Isolated design material. No app imports, storage access, network writes or service SDKs.
const params = new URLSearchParams(location.search);
const direction = params.get('direction') === 'fieldbook' ? 'fieldbook' : 'tidal';
const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
const view = ['builder', 'respondent', 'responses'].includes(params.get('view')) ? params.get('view') : 'builder';
document.documentElement.dataset.direction = direction;
document.documentElement.dataset.theme = theme;
document.title = `DataForge · ${direction === 'tidal' ? 'Tidal Index' : 'Fieldbook'} · ${view} · ${theme}`;
for (const [id, value] of [['direction', direction], ['theme', theme]]) {
  const select = document.getElementById(id);
  select.value = value;
  select.addEventListener('change', () => {
    params.set(id, select.value);
    params.set('view', view);
    location.search = params.toString();
  });
}
const link = screen => `?direction=${direction}&theme=${theme}&view=${screen}`;
document.querySelectorAll('[data-view]').forEach(a => {
  a.href = link(a.dataset.view);
  if (a.dataset.view === view) a.setAttribute('aria-current', 'page');
});
const mark = '<svg class="mark" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 4h20v5H9v5h11v5H9v5H4z" fill="currentColor"/><path d="M23 14h1v10h-5v-5h4z" fill="currentColor"/></svg>';
const brand = `<a class="brand" href="index.html">${mark}<span>DataForge<span class="brand-dot">.</span></span></a>`;
const fields = ['Your name', 'Email address', 'Preferred session', 'Anything we should know?'];
const types = ['Short text', 'Email', 'Single choice', 'Long text'];
const rows = [
  ['DF–0048', 'Mira Sen', 'mira@example.test', 'Morning', '06 Nov · 10:42'],
  ['DF–0047', 'Alex Rivera', 'alex@example.test', 'Afternoon', '06 Nov · 10:36'],
  ['DF–0046', 'Sam Lee', 'sam@example.test', 'Morning', '06 Nov · 10:28'],
  ['DF–0045', 'Noor Ali', 'noor@example.test', 'Morning', '06 Nov · 10:17'],
  ['DF–0044', 'Robin Das', 'robin@example.test', 'Afternoon', '06 Nov · 09:56']
];
const action = (text, cls = '') => `<button type="button" class="button ${cls}" data-illustration>${text}</button>`;
const shell = content => `<div class="owner-shell">
  <aside class="global-nav">${brand}<p class="nav-context">Your workspace</p><span class="nav-item">Forms</span><span class="nav-item ${view === 'responses' ? 'current' : ''}">Responses <small>Concept</small></span><div class="nav-foot">Made for careful work.<br><span>Local prototype → future product</span></div></aside>
  <main id="workspace" class="owner-main" tabindex="-1"><div class="workspace-top"><span>Forms <span class="slash">/</span> Fieldwork registration</span><span class="context-note">Design study 01</span></div>${content}</main></div>`;
const heading = (title, desc, actions) => `<header class="page-heading"><div><p class="section-label">${view==='builder'?'Form builder':'Fieldwork registration'}</p><h1>${title}</h1><p class="muted">${desc}</p></div><div class="heading-actions">${actions}</div></header>`;
const formTabs = `<nav class="form-nav" aria-label="Form study"><a class="${view === 'builder' ? 'active' : ''}" href="${link('builder')}">Questions <small>04</small></a><a href="${link('respondent')}">Preview</a><a class="${view === 'responses' ? 'active' : ''}" href="${link('responses')}">Responses <small>Concept</small></a></nav>`;
const outline = `<aside class="outline panel" data-panel="library"><h2>Form outline <span>04</span></h2><ol>${fields.map((f,i)=>`<li><button type="button" data-question="${i}" class="${i===2?'selected':''}"><span class="number">0${i+1}</span><span>${f}<small>${types[i]}</small></span></button></li>`).join('')}</ol><button class="add-question" type="button" data-library>＋ Add question</button><div class="type-library" hidden><h3>Question types</h3>${['Short text','Long text','Email','Number','Date','Dropdown','Single choice','Rating'].map(t=>action(t)).join('')}</div><p class="outline-note">A clear question.<br>A useful answer.</p></aside>`;
const inspector = `<aside class="inspector panel" data-panel="inspector"><div class="panel-heading"><h2>Question settings</h2><span class="number">03</span></div><div class="inspector-body"><p class="selected-name">Preferred session</p><label for="question-type">Question type</label><select id="question-type"><option>Single choice</option><option>Dropdown</option></select><label for="question-label">Label</label><input id="question-label" value="Preferred session"><div class="checkline"><label for="required">Required answer</label><input id="required" type="checkbox" checked></div><p class="help">People must answer before submitting.</p><hr><h3>Answer options</h3><label class="option-editor"><span>01</span><input aria-label="First option" value="Morning"></label><label class="option-editor"><span>02</span><input aria-label="Second option" value="Afternoon"></label>${action('＋ Add option','quiet')}<hr><p class="help">Selection is stored as a choice.<br>Changing options can affect earlier responses.</p><div class="field-actions">${action('↑ Move up','quiet')}${action('↓ Move down','quiet')}</div>${action('Duplicate','quiet')}${action('Delete question','danger quiet')}</div></aside>`;
const question = (i, content) => `<section class="question ${i===2?'chosen':''}" data-question-card="${i}"><div class="question-head"><span class="number">0${i+1}</span><h3>${fields[i]} ${i<3?'<span class="required">*</span>':''}</h3><span class="question-type">${types[i]}</span></div>${content}${i===2&&direction==='fieldbook'?`<div class="inline-tools"><label><input type="checkbox" checked> Required</label>${action('↑ Move up','quiet')}${action('Duplicate','quiet')}<button type="button" class="button quiet" data-settings>Edit settings →</button></div>`:''}</section>`;
function builder() {
  return shell(heading('Fieldwork registration', 'Four questions. One clear invitation.', `<span class="draft-state">Unsaved · illustration</span><a class="button" href="${link('respondent')}">Preview</a>${action('Save draft','primary')}`)+formTabs+
    `<div class="mobile-panels" role="group" aria-label="Builder panels"><button type="button" data-panel-button="library" aria-pressed="false">Outline</button><button type="button" data-panel-button="canvas" aria-pressed="true">Canvas</button><button type="button" data-panel-button="inspector" aria-pressed="false">Settings</button></div>
    <div class="builder-grid" data-active-panel="canvas">${outline}<div class="canvas panel" data-panel="canvas"><div class="canvas-heading"><div class="form-identity"><span class="folio">FORM / 01</span><span class="fine-rule"></span></div><h2>Fieldwork<br class="editorial-break"> registration</h2><p>Join the campus fieldwork session. Tell us how you’d like to take part.</p><span class="help">* Required questions</span></div>
    ${question(0,'<div class="answer-placeholder">Full name</div>')}${question(1,'<div class="answer-placeholder">you@example.com</div>')}${question(2,'<div class="choice-preview"><span><i></i>Morning <small>09:00–12:00</small></span><span><i></i>Afternoon <small>13:00–16:00</small></span></div>')}${question(3,'<div class="answer-placeholder long">Access needs, questions or a note for the organiser</div>')}
    <div class="canvas-footer"><button class="button quiet tablet-settings" type="button" data-settings>Question settings</button><span>End of form</span><button class="button quiet" type="button" data-library>＋ Add question</button></div></div>${inspector}</div>`);
}
function respondent() {
  return `<main id="workspace" class="respondent" tabindex="-1"><header class="respondent-nav">${brand}<span>Form preview · not accepting answers</span></header><div class="respondent-layout"><section class="invitation"><div class="form-identity"><span class="folio">FIELD NOTES / 01</span><span class="fine-rule"></span></div><p class="organiser">Campus Fieldwork Society · fictional organiser</p><h1>A little about you.<br>A day in the field.</h1><p class="intro">Join our campus fieldwork session. Let us know which session suits you and how we can make the day work for you.</p><details class="event-context" ${innerWidth>599?'open':''}><summary>Session details &amp; use of answers</summary><dl class="event-details"><div><dt>When</dt><dd>14 November 2026</dd></div><div><dt>Where</dt><dd>Campus meeting point</dd></div></dl><p class="privacy-copy">In the proposed live form, the organiser would explain who receives your answers and how long they keep them. No privacy promise is implied by this study.</p></details></section><section class="respondent-sheet" aria-label="Illustrative registration form"><div class="sheet-heading"><h2>Fieldwork registration</h2><p>Four questions · * Required</p></div><form id="sample-form">
    <div class="form-field"><label for="answer-name"><span class="number">01</span> Your name <span class="required">*</span></label><input id="answer-name" name="name" autocomplete="off" placeholder="Full name" required></div>
    <div class="form-field"><label for="answer-email"><span class="number">02</span> Email address <span class="required">*</span></label><input id="answer-email" type="email" name="email" autocomplete="off" placeholder="you@example.com" required aria-describedby="email-help email-error"><p id="email-help" class="help">Used by the organiser for session information.</p><p id="email-error" class="error-copy" hidden>Enter an email address, such as name@example.com.</p></div>
    <fieldset class="form-field"><legend><span class="number">03</span> Preferred session <span class="required">*</span></legend><label class="choice"><input type="radio" name="session" value="morning"><span>Morning<small>09:00–12:00</small></span></label><label class="choice"><input type="radio" name="session" value="afternoon"><span>Afternoon<small>13:00–16:00</small></span></label></fieldset>
    <div class="form-field"><label for="answer-note"><span class="number">04</span> Anything we should know? <small>Optional</small></label><textarea id="answer-note" name="note" rows="2" placeholder="Access needs or a note for the organiser"></textarea></div>
    <div class="submit-area"><button type="submit" class="button primary" disabled>Submit response →</button><p class="help">Design preview only. Nothing is collected.</p></div></form><button type="button" class="error-preview" data-error>Show validation error example</button></section></div><footer class="respondent-footer"><span>Thoughtfully collected. Clearly understood.</span><span>DataForge · design study</span></footer></main>`;
}
const detail = row => `<div class="detail-head"><span class="section-label">Response detail · fictional</span><span class="number">${row[0]}</span></div><h2>${row[1]}</h2><p class="help">${row[4]} · Asia/Kolkata</p><dl><div><dt>Your name</dt><dd>${row[1]}</dd></div><div><dt>Email address</dt><dd>${row[2]}</dd></div><div><dt>Preferred session</dt><dd>${row[3]}</dd></div><div><dt>Anything we should know?</dt><dd class="muted">No answer</dd></div></dl><div class="provenance"><span class="status-dot"></span><div>Illustrative record<small>Version and source would appear here.<br>No historical metadata is invented.</small></div></div>`;
function responses() {
  const records = direction==='tidal' ? `<div class="table-region" role="region" aria-label="Fictional responses" tabindex="0"><table><caption>Five fictional records · layout example</caption><thead><tr><th scope="col">Response</th><th scope="col">Name</th><th scope="col">Session</th><th scope="col">Received · IST</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${i===0?'selected':''}"><td><button class="record-link" type="button" data-record="${i}" aria-label="Open fictional response ${r[0]} from ${r[1]}">${r[0]}</button></td><td>${r[1]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join('')}</tbody></table></div>` : `<div class="ledger-list" aria-label="Fictional responses">${rows.map((r,i)=>`<button type="button" class="ledger-row ${i===0?'selected':''}" data-record="${i}"><span class="number">${r[0]}</span><span class="ledger-person">${r[1]}<small>${r[3]} session</small></span><span class="ledger-time">${r[4]}<span>↗</span></span></button>`).join('')}</div>`;
  return shell(heading(direction==='tidal'?'Every answer, in view.':'The response ledger.', 'A considered place to inspect and take your data with you.', `<span class="concept-tag">Future capability · synthetic records</span><button type="button" class="button" disabled>Import</button><button type="button" class="button primary" disabled>Export ↗</button>`)+formTabs+`<div class="response-tools"><p><strong>05</strong> illustrative responses</p><label>Show state <select id="response-state"><option value="ready">Records</option><option value="empty">Empty</option><option value="loading">Loading</option><option value="error">Load error</option></select></label></div><div id="response-ready" class="response-grid">${records}<aside class="response-detail" id="record-detail" tabindex="-1">${detail(rows[0])}</aside></div><div class="state-example" id="response-state-example" role="status" hidden></div><div class="response-foot"><span>Showing 5 fictional rows. Import and export are not connected.</span><span>Your data should remain yours.</span></div>`);
}
document.getElementById('study').innerHTML = view === 'builder' ? builder() : view === 'respondent' ? respondent() : responses();
const announce = text => { document.getElementById('study-status').textContent = text; };
document.querySelectorAll('[data-illustration]').forEach(button => button.addEventListener('click',()=>announce('Design illustration only. This action is not connected; no data was changed.')));
function setPanel(panel) {
  document.querySelector('.builder-grid')?.setAttribute('data-active-panel',panel);
  document.querySelectorAll('[data-panel-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panelButton===panel)));
}
document.querySelectorAll('[data-panel-button]').forEach(b=>b.addEventListener('click',()=>setPanel(b.dataset.panelButton)));
document.querySelectorAll('[data-library]').forEach(b=>b.addEventListener('click',()=>{setPanel('library');const library=document.querySelector('.type-library');library.hidden=!library.hidden;announce('Eight existing question types. Adding a question is not connected in this study.');}));
document.querySelectorAll('[data-settings]').forEach(b=>b.addEventListener('click',()=>{setPanel('inspector');document.querySelector('.inspector').classList.add('inspect-open');document.getElementById('question-label').focus();}));
document.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>{setPanel('canvas');document.querySelector(`[data-question-card="${b.dataset.question}"]`).scrollIntoView({block:'center'});announce('Outline navigation only. Settings illustrate question 03.');}));
document.getElementById('sample-form')?.addEventListener('submit',e=>{e.preventDefault();announce('No submission endpoint exists in this design study.');});
document.querySelector('[data-error]')?.addEventListener('click',e=>{
  const error=document.getElementById('email-error'); error.hidden=!error.hidden;
  document.getElementById('answer-email').setAttribute('aria-invalid',String(!error.hidden));
  e.currentTarget.textContent=error.hidden?'Show validation error example':'Hide validation error example';
  announce(error.hidden?'Error example hidden.':'Illustrative validation error; answers have not been submitted.');
});
document.querySelectorAll('[data-record]').forEach(b=>b.addEventListener('click',()=>{
  document.getElementById('record-detail').innerHTML=detail(rows[Number(b.dataset.record)]);
  document.querySelectorAll('tr.selected,.ledger-row.selected').forEach(r=>r.classList.remove('selected'));
  (b.closest('tr')||b).classList.add('selected');
  if(innerWidth<760) document.getElementById('record-detail').focus();
  announce('Opened a fictional response. This is a design example, not stored user data.');
}));
document.getElementById('response-state')?.addEventListener('change',e=>{
  const state=e.target.value, target=document.getElementById('response-state-example');
  document.getElementById('response-ready').hidden=state!=='ready';target.hidden=state==='ready';
  const examples={empty:'<h2>No responses yet.</h2><p>In the future product, accepted responses would appear here. This is an empty-state illustration.</p>',loading:'<h2>Loading responses…</h2><p>Illustrative loading state. No request is running.</p><div class="skeleton"></div><div class="skeleton"></div>',error:'<h2>Responses could not be loaded.</h2><p>This is a failure-state example, not an empty dataset. A live implementation must preserve the last known view and offer retry.</p>'};
  target.innerHTML=examples[state]||'';
});
