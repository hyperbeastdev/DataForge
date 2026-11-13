import { validateFormData } from './validation.js';

/** Render temporary answers against a detached draft snapshot. Never calls storage. */
export function renderBuilderPreview(schema,container) {
  const snapshot=JSON.parse(JSON.stringify(schema));
  container.replaceChildren();
  const intro=document.createElement('p');intro.className='preview-intro';intro.textContent=snapshot.description||'Complete the questions to test this draft.';
  const notice=document.createElement('p');notice.className='preview-safety';notice.textContent='Respondent preview · no records saved. Answers clear when you close preview.';
  const summary=document.createElement('p');summary.id='builder-preview-result';summary.setAttribute('role','status');
  const form=document.createElement('form');form.noValidate=true;form.id='preview-test-form';
  for(const field of snapshot.fields) {
    const grouped=['radio','rating'].includes(field.type);
    const group=document.createElement(grouped?'fieldset':'div');group.className='preview-question';
    const label=document.createElement(grouped?'legend':'label');label.textContent=field.label+(field.required?' *':'');
    const id='preview_field_'+field.id, errorId=id+'_error';
    if(!grouped)label.htmlFor=id;
    group.append(label);
    if(grouped) {
      const values=field.type==='rating'?Array.from({length:Number(field.max??5)-Number(field.min??1)+1},(_,i)=>String(i+Number(field.min??1))):field.options;
      const choices=document.createElement('div');choices.className=field.type==='rating'?'preview-rating':'preview-choices';
      values.forEach((value,index)=>{
        const choice=document.createElement('label');choice.className='df-choice';
        const input=document.createElement('input');input.type='radio';input.name=field.id;input.value=value;input.required=!!field.required;
        input.id=id+'_'+index;input.setAttribute('aria-describedby',errorId);
        choice.append(input,document.createTextNode(value));choices.append(choice);
      });group.append(choices);
    }else {
      const control=document.createElement(field.type==='select'?'select':field.type==='textarea'?'textarea':'input');
      if(control.tagName==='INPUT')control.type=field.type==='text'?'text':field.type;
      control.className='df-input';control.name=field.id;control.id=id;control.required=!!field.required;
      control.setAttribute('aria-describedby',errorId);
      if(field.placeholder)control.setAttribute('placeholder',field.placeholder);
      for(const key of ['min','max','step','maxLength','rows'])if(field[key]!==undefined&&field[key]!==null&&field[key]!=='')control.setAttribute(key,String(field[key]));
      if(field.type==='select') {
        const empty=document.createElement('option');empty.value='';empty.textContent='Choose an option';control.append(empty);
        field.options.forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;control.append(option);});
      }
      group.append(control);
    }
    const error=document.createElement('p');error.id=errorId;error.className='df-error';error.hidden=true;group.append(error);form.append(group);
  }
  const submit=document.createElement('button');submit.type='submit';submit.className='df-button df-button--primary';submit.textContent='Validate answers';
  form.append(submit);container.append(notice,intro,summary,form);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const answers=new FormData(form);
    const values=Object.fromEntries(snapshot.fields.map(field=>[field.id,answers.get(field.id)??'']));
    const result=validateFormData(snapshot,values);
    for(const field of snapshot.fields) {
      const message=result.errors[field.id];const error=container.querySelector('#preview_field_'+field.id+'_error');
      error.textContent=message||'';error.hidden=!message;
      for(const input of form.elements)if(input.name===field.id)input.setAttribute('aria-invalid',String(!!message));
    }
    summary.textContent=result.isValid?'All answers are valid. No records were saved.':'Correct the highlighted answers. Your entries are retained.';
    if(!result.isValid) [...form.elements].find(input=>input.name===result.firstInvalidFieldId)?.focus();
  });
}
