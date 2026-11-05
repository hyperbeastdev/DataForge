// Review-only interaction model. No application imports, persistence or network requests.
if (document.documentElement.dataset.direction === 'tidal') {
  const q = new URLSearchParams(location.search);
  const scenario = q.get('scenario') || 'standard';
  const screen = q.get('view') || 'builder';
  const labels = ['Your name', 'Email address', 'Which fieldwork session can you attend?', 'Tell us about access requirements or anything that would help you participate'];
  const descriptions = ['', 'We will use this to send practical session information.', 'Choose the session you can attend in full.', 'Please share only the information you are comfortable providing.'];
  const required = [true, true, true, false];
  const kinds = ['Short text', 'Email', 'Single choice', 'Long text'];
  let selected = 2;
  let previewing = false;
  const say = message => { document.getElementById('study-status').textContent = message; };
  document.querySelector('.review-note').textContent = 'Tidal Index · refinement 02 · fictional data · nothing saved or sent';
  const scenarioLabel = document.createElement('label');
  scenarioLabel.innerHTML = 'Content <select aria-label="Study content"><option value="standard">Standard</option><option value="long">Long content</option><option value="error">Error state</option></select>';
  document.querySelector('.review-controls').append(scenarioLabel);
  scenarioLabel.querySelector('select').value = scenario;
  scenarioLabel.querySelector('select').addEventListener('change', e => { q.set('scenario', e.target.value); location.search = q.toString(); });
  document.querySelectorAll('.study-views a,.form-nav a').forEach(a => { const u = new URL(a.href); u.searchParams.set('scenario',scenario); a.href=u.href; });
  document.querySelector('.workspace-top')?.remove();
  document.querySelector('.page-heading .section-label')?.remove();
  const foot = document.querySelector('.nav-foot'); if (foot) foot.textContent = 'From question to record.';
  if (screen === 'builder') {
    document.querySelector('.page-heading .muted').textContent = 'Draft / 04 questions';
    document.querySelector('.canvas-heading h2').remove();
    document.querySelector('.canvas-heading .folio').textContent = 'QUESTIONNAIRE / 01';
    const canvas = document.querySelector('.canvas');
    const modebar = document.createElement('div');
    modebar.className='editor-mode';
    modebar.innerHTML='<span>Question editor</span><button type="button" class="button quiet" id="mode-switch" aria-pressed="false">Try respondent preview ↗</button>';
    canvas.before(modebar);
    // Keep the mode bar inside the canvas region so mobile panel isolation remains correct.
    canvas.prepend(modebar);
    const note = document.createElement('p');note.className='editing-note';note.textContent='Select a question to edit its settings. Answer shapes below are illustrations.';
    document.querySelector('.canvas-heading').append(note);
    const warning=document.createElement('div');warning.className='draft-warning';warning.hidden=scenario!=='error';warning.setAttribute('role','status');warning.textContent='Save failed — example only. Your draft remains here. Nothing was written; retry would be available in the working product.';
    document.querySelector('.form-nav').after(warning);
    document.querySelectorAll('[data-question-card]').forEach((card,i)=>{
      const h=card.querySelector('h3');const b=document.createElement('button');b.type='button';b.className='question-select';h.replaceChildren(b);
      b.addEventListener('click',()=>selectQuestion(i));
    });
    const outline=document.querySelector('.outline ol');
    outline.replaceWith(outline.cloneNode(true)); // Replace the first study's scroll-only handlers.
    document.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>{
      selectQuestion(Number(b.dataset.question));
      if(innerWidth<900) document.querySelector('[data-panel-button="canvas"]').click();
      document.querySelector(`[data-question-card="${selected}"]`).scrollIntoView({block:'nearest'});
    }));
    const inspector=document.querySelector('.inspector-body');
    inspector.innerHTML='<label for="question-label">Question label</label><textarea id="question-label" rows="3" aria-describedby="label-error"></textarea><p id="label-error" class="error-copy" hidden>A question needs a label. Your previous answers are unaffected.</p><p class="kind-summary"></p><div class="checkline"><label for="required">Required answer</label><input id="required" type="checkbox"></div><label for="question-help">Help text</label><textarea id="question-help" rows="3"></textarea><div class="choices-settings"><hr><h3>Answer options</h3><label for="choice-one">First option</label><input id="choice-one" value="Morning · 09:00–12:00"><label for="choice-two">Second option</label><input id="choice-two" value="Afternoon · 13:00–16:00"></div><hr><p class="help">Edits affect this temporary study only. Existing application forms and responses remain untouched.</p>';
    const labelInput=document.getElementById('question-label');
    labelInput.addEventListener('input',()=>{labels[selected]=labelInput.value;renderLabels();const invalid=!labelInput.value.trim();labelInput.setAttribute('aria-invalid',String(invalid));document.getElementById('label-error').hidden=!invalid;say(invalid?'Illustrative invalid question: add a label before saving.':'Temporary draft changed. No data has been saved.');});
    document.getElementById('required').addEventListener('change',e=>{required[selected]=e.target.checked;renderLabels();});
    document.getElementById('question-help').addEventListener('input',e=>{descriptions[selected]=e.target.value;renderLabels();});
    for (const [id,index] of [['choice-one',0],['choice-two',1]]) document.getElementById(id).addEventListener('input',e=>{document.querySelectorAll('.choice-preview>span')[index].textContent=e.target.value;});
    function renderLabels(){
      document.querySelectorAll('[data-question-card]').forEach((card,i)=>{
        const button=card.querySelector('.question-select');button.textContent=(labels[i]||'Untitled question')+(required[i]?' *':'');button.setAttribute('aria-pressed',String(i===selected));
        let help=card.querySelector('.question-help');if(!help){help=document.createElement('p');help.className='question-help help';card.querySelector('.question-head').after(help);}help.textContent=descriptions[i];help.hidden=!descriptions[i];
        card.classList.toggle('chosen',i===selected);
        const outlineButton=document.querySelector(`[data-question="${i}"]`);outlineButton.classList.toggle('selected',i===selected);outlineButton.setAttribute('aria-current',i===selected?'true':'false');outlineButton.querySelector('span:nth-child(2)').firstChild.textContent=labels[i]||'Untitled question';
      });
    }
    function selectQuestion(i){if(previewing)return;selected=i;labelInput.value=labels[i];labelInput.setAttribute('aria-invalid',String(!labels[i].trim()));document.getElementById('label-error').hidden=!!labels[i].trim();document.getElementById('question-help').value=descriptions[i];document.getElementById('required').checked=required[i];document.querySelector('.choices-settings').hidden=i!==2;document.querySelector('.kind-summary').textContent=kinds[i]+' · question '+String(i+1).padStart(2,'0');document.querySelector('.selected-name')?.remove();document.querySelector('.panel-heading .number').textContent=String(i+1).padStart(2,'0');renderLabels();}
    if(scenario==='long')labels[2]='Which of the two campus biodiversity fieldwork sessions can you attend for the full duration, including the introductory safety briefing?';
    const placeholders=[...document.querySelectorAll('.answer-placeholder,.choice-preview')];
    const originals=placeholders.map(e=>e.innerHTML);
    document.getElementById('mode-switch').addEventListener('click',e=>{
      if(!previewing)placeholders.forEach((el,i)=>{originals[i]=el.innerHTML;});
      previewing=!previewing;inspector.querySelectorAll('input,textarea,select').forEach(el=>el.disabled=previewing);canvas.classList.toggle('preview-mode',previewing);e.currentTarget.setAttribute('aria-pressed',String(previewing));e.currentTarget.textContent=previewing?'Return to question editor':'Try respondent preview ↗';modebar.firstElementChild.textContent=previewing?'Respondent preview · nothing submitted':'Question editor';note.textContent=previewing?'Try entering answers. Preview answers are temporary and are cleared when returning to editing.':'Select a question to edit its settings. Answer shapes below are illustrations.';
      placeholders.forEach((el,i)=>{if(previewing){el.innerHTML=i===2?'<select aria-label="Preferred session"><option>Select a session</option><option>Morning</option><option>Afternoon</option></select>':i===3?'<textarea aria-label="Additional information" rows="2"></textarea>':`<input aria-label="${i===0?'Your name':'Email address'}" type="${i===1?'email':'text'}">`;}else el.innerHTML=originals[i];});
      document.querySelectorAll('.question-select').forEach(b=>b.disabled=previewing);say(previewing?'Preview mode: answer controls are interactive; question editing is paused.':'Editing mode restored; temporary preview answers cleared.');
    });
    document.querySelectorAll('.heading-actions a,.form-nav a').forEach(a=>{if(a.textContent.trim()==='Preview')a.addEventListener('click',e=>{e.preventDefault();document.getElementById('mode-switch').click();});});
    selectQuestion(selected);
  }
  if(screen==='respondent'){
    document.querySelector('.invitation h1').textContent='Fieldwork registration';
    document.querySelector('.sheet-heading h2').textContent='Your details';
    document.querySelector('.intro').textContent='Choose a session and tell the organiser what you need to take part. Four questions; required items are marked *.';
    if(scenario==='long'){
      document.querySelector('legend').lastChild.textContent=' Which campus biodiversity fieldwork session can you attend in full, including the safety briefing? *';
      document.querySelector('.intro').textContent='Register for the campus biodiversity fieldwork programme. The walk includes uneven ground and an outdoor observation session. Tell the organiser about any adjustments you would like to discuss; sharing this information is optional.';
      document.getElementById('answer-note').value='I would appreciate a step-free meeting point and written instructions before the session. Please contact me about the route before confirming arrangements.';
    }
    if(scenario==='error'){document.querySelector('[data-error]').click();document.getElementById('answer-email').value='mira@';}
  }
  if(screen==='responses'){
    document.querySelector('.page-heading h1').textContent='Responses';
    document.querySelector('.page-heading .muted').textContent='Fieldwork registration / fictional dataset';
    if(scenario==='long'){
      document.querySelector('tbody tr td:nth-child(2)').textContent='Ananya Krishnamurthy–Fernandes';
      document.querySelector('#record-detail h2').textContent='Ananya Krishnamurthy–Fernandes';
      const answers=document.querySelectorAll('#record-detail dd');answers[0].textContent='Ananya Krishnamurthy–Fernandes';answers[3].textContent='Please send written route information and confirm whether the meeting point is step-free. I may arrive with a support person and would like to discuss access before the session.';
    }
    if(scenario==='error'){const state=document.getElementById('response-state');state.value='error';state.dispatchEvent(new Event('change'));}
  }
}
