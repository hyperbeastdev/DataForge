import { SCENES, storyFrame, clamp } from './landing-story.js';
import { initTheme } from './theme.js';
initTheme();

const film = document.querySelector('.film');
const track = document.querySelector('.film-track');
const sticky = document.querySelector('.film-sticky');
const sheet = document.querySelector('.demo-sheet');
const buttons = [...document.querySelectorAll('[data-scene]')];
const fields = [...document.querySelectorAll('[data-demo-field]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const title = document.querySelector('#scene-title');
const copy = document.querySelector('#scene-copy');
const mode = document.querySelector('.sheet-mode');
const number = document.querySelector('.scene-number');
const instructions = document.querySelector('#walkthrough-instructions');
const scrollCue = document.querySelector('.scroll-cue');
const progressLine = document.querySelector('.scene-progress span');
const receipt = document.querySelector('.demo-receipt');
const menu = document.querySelector('.demo-options');
const submit = document.querySelector('.demo-submit');
const stamp = document.querySelector('.record-stamp');
const valueNodes = Object.fromEntries([...document.querySelectorAll('[data-value]')].map(el => [el.dataset.value, el]));
let pinned = false;
let frameId = 0;
let current = 0;
let currentScene = -1;
let start = 0;
let distance = 1;
let manual = false;
let lastScroll = window.scrollY;

function render(progress) {
  current = clamp(progress);
  const f = storyFrame(current, reduced.matches);
  if (f.scene !== currentScene) {
    currentScene = f.scene;
    const scene = SCENES[f.scene];
    title.textContent = scene.title; copy.textContent = scene.copy; mode.textContent = scene.mode;
    number.textContent = String(f.scene + 1).padStart(2, '0');
    buttons.forEach((button, i) => { if (i === f.scene) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
  }
  progressLine.style.transform = `scaleX(${current})`;
  fields.forEach((field, i) => {
    const reveal = reduced.matches ? (f.fields[i] > 0 ? 1 : 0) : f.fields[i];
    field.style.opacity = reveal;
    field.style.transform = reduced.matches ? 'none' : `translateY(${(1 - reveal) * 24}px)`;
    field.querySelector('.field-type').style.opacity = f.editing ? reveal : 0;
  });
  for (const key of ['name', 'session', 'notes']) {
    const node = valueNodes[key];
    if (node.textContent !== f[key]) node.textContent = f[key];
    node.parentElement.querySelector('.placeholder').style.visibility = f[key] ? 'hidden' : 'visible';
  }
  document.querySelector('[data-caret="name"]').style.opacity = f.nameCaret ? 1 : 0;
  document.querySelector('[data-caret="notes"]').style.opacity = f.notesCaret ? 1 : 0;
  fields[1].style.zIndex = f.menu ? '3' : '';
  menu.querySelector('.chosen').classList.toggle('is-selected', f.selected);
  menu.style.visibility = f.menu ? 'visible' : 'hidden'; menu.style.opacity = f.menu ? 1 : 0;
  menu.querySelector('.chosen').style.fontWeight = f.selected ? '650' : '400';
  menu.querySelector('b').style.visibility = f.selected ? 'visible' : 'hidden';
  submit.style.transform = reduced.matches ? 'none' : `scale(${1 - .055 * f.press})`;
  document.querySelector('.submit-label').textContent = current >= .73 ? 'Checking answers…' : 'Submit response';
  receipt.style.visibility = f.receipt > 0 ? 'visible' : 'hidden';
  receipt.style.opacity = reduced.matches ? (f.receipt > 0 ? 1 : 0) : f.receipt;
  receipt.style.transform = reduced.matches ? 'none' : `translateY(${(1 - f.receipt) * 12}px)`;
  sheet.classList.toggle('is-record', f.record);
  for (const field of fields) {
    field.querySelector('.demo-input').style.transform = f.record && !reduced.matches
      ? `translate(${82 * f.recordReveal}%, ${-1.8 * f.recordReveal}rem)` : 'none';
  }
  sheet.style.opacity = reduced.matches ? 1 : f.sheetOpacity;
  sheet.style.transform = reduced.matches ? 'none' : `translateY(${-12 * f.recordReveal}px)`;
  document.querySelector('.sheet-heading h4').textContent = f.record ? 'Response details' : 'Fieldwork registration';
  document.querySelector('.sheet-heading > p').textContent = f.record ? 'Submitted answers · Illustrative record' : 'Choose a session for the campus fieldwork day.';
  document.querySelector('.sheet-heading > .index').textContent = f.record ? 'Fieldwork registration / Example record' : 'Example form';
  stamp.style.opacity = f.recordReveal;
  stamp.style.transform = reduced.matches ? 'none' : `translateY(${(1 - f.recordReveal) * 12}px)`;
}
function measure() {
  // When enlarged text or a short viewport cannot fit the scene, use normal flow
  // and the same accessible scene buttons. Never clip the scene or trap scrolling.
  pinned = !reduced.matches && sticky.offsetHeight + 24 < window.innerHeight;
  film.classList.toggle('is-pinned', pinned);
  film.classList.toggle('is-reduced', reduced.matches);
  start = track.getBoundingClientRect().top + window.scrollY;
  distance = Math.max(1, track.offsetHeight - sticky.offsetHeight);
  instructions.textContent = pinned
    ? 'Scroll forward to follow the answer from form to record. Scroll back to rewind.'
    : 'Choose a scene above the example to step through the walkthrough.';
  scrollCue.hidden = !pinned;
  schedule();
}
function update() {
  frameId = 0;
  const changed = lastScroll !== window.scrollY;
  lastScroll = window.scrollY;
  if (changed) manual = false;
  if (pinned && !manual) render((window.scrollY - start) / distance);
}
function schedule() { if (!frameId) frameId = requestAnimationFrame(update); }
buttons.forEach((button, index) => button.addEventListener('click', () => {
  manual = true;
  const target = SCENES[index].at;
  if (pinned) {
    window.scrollTo({ top: start + target * distance, behavior: 'instant' });
    lastScroll = window.scrollY;
  }
  render(target);
  document.querySelector('.scene-announcement').textContent = `${index + 1} of ${SCENES.length}. ${SCENES[index].title} ${SCENES[index].copy}`;
}));
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', measure);
reduced.addEventListener('change', () => { render(current); measure(); });
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(sticky);
document.documentElement.dataset.enhanced = '';
render(0);
measure();
