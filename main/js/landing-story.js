// Pure presentation model. No application imports, storage or submission calls.
export const SCENES = [
  { at: .06, title: 'Start with a question.', copy: 'A name, a purpose, a first question. The beginning of your form.', mode: 'Build' },
  { at: .28, title: 'Give it structure.', copy: 'Add a session dropdown and space for notes. Make essential answers required.', mode: 'Build' },
  { at: .44, title: 'Make room for an answer.', copy: 'The respondent takes over. Sam enters their name in the form.', mode: 'Fill locally' },
  { at: .69, title: 'A choice. A little context.', copy: 'Afternoon works best. A short note adds what a dropdown cannot.', mode: 'Fill locally' },
  { at: .81, title: 'Complete the form.', copy: 'The real app validates before saving locally. This demonstration saves nothing.', mode: 'Submission demo' },
  { at: 1, title: 'Answers become a record.', copy: 'The same answers, ready to inspect together in Responses.', mode: 'Responses' }
];
export const clamp = value => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
export const between = (value, from, to) => clamp((value - from) / (to - from));
export function storyFrame(progress, reduced = false) {
  const p = clamp(progress);
  const scene = p < .13 ? 0 : p < .32 ? 1 : p < .47 ? 2 : p < .70 ? 3 : p < .88 ? 4 : 5;
  const value = reduced ? SCENES[scene].at : p;
  const type = (text, from, to) => text.slice(0, Math.round(text.length * between(value, from, to)));
  return { progress: p, scene,
    fields: [between(value, 0, .06), between(value, .12, .20), between(value, .20, .28)],
    name: type('Sam Lee', .32, .44),
    session: value >= .56 ? 'Afternoon' : '',
    notes: type('Step-free route if available.', .61, .69),
    menu: value >= .48 && value < .60,
    selected: value >= .56,
    editing: value < .32,
    nameCaret: value >= .32 && value < .44,
    notesCaret: value >= .61 && value < .69,
    press: Math.sin(Math.PI * between(value, .70, .75)),
    receipt: between(value, .75, .78) * (1 - between(value, .85, .88)),
    record: value >= .88,
    recordReveal: between(value, .88, .98),
    sheetOpacity: 1 - .65 * Math.sin(Math.PI * between(value, .85, .91))
  };
}
