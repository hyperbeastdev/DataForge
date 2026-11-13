import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, clamp, storyFrame } from '../main/js/landing-story.js';

test('scroll frame clamps out-of-range or invalid positions', () => {
  for (const input of [-2, NaN, Infinity, undefined]) assert.equal(clamp(input), 0);
  assert.equal(storyFrame(2).scene, 5);
  assert.equal(storyFrame(-1).scene, 0);
});

test('the form assembles before a respondent enters answers', () => {
  assert.deepEqual(storyFrame(0).fields, [0, 0, 0]);
  assert.deepEqual(storyFrame(.30).fields, [1, 1, 1]);
  assert.equal(storyFrame(.30).name, '');
  assert.equal(storyFrame(.30).editing, true);
  assert.equal(storyFrame(.38).name, 'Sam ');
  assert.equal(storyFrame(.44).name, 'Sam Lee');
  assert.equal(storyFrame(.44).editing, false);
});

test('choice, notes and submission remain ordered on the scroll timeline', () => {
  assert.equal(storyFrame(.50).menu, true);
  assert.equal(storyFrame(.50).session, '');
  assert.equal(storyFrame(.57).session, 'Afternoon');
  assert.equal(storyFrame(.57).selected, true);
  assert.equal(storyFrame(.61).menu, false);
  assert.equal(storyFrame(.69).notes, 'Step-free route if available.');
  assert.equal(storyFrame(.69).receipt, 0);
  assert.ok(storyFrame(.725).press > .9);
  assert.equal(storyFrame(.81).receipt, 1);
  assert.equal(storyFrame(.81).record, false);
  assert.equal(storyFrame(1).record, true);
  assert.equal(storyFrame(1).receipt, 0);
});

test('scrolling backwards deterministically restores earlier state without discarding final values', () => {
  const expected = storyFrame(.65);
  storyFrame(1); storyFrame(.1);
  assert.deepEqual(storyFrame(.65), expected);
  const final = storyFrame(1);
  assert.deepEqual([final.name, final.session, final.notes], ['Sam Lee', 'Afternoon', 'Step-free route if available.']);
  assert.equal(storyFrame(.1).name, '');
  assert.equal(storyFrame(.1).record, false);
});

test('reduced motion and direct scene selection have complete representative states', () => {
  for (let i = 0; i < SCENES.length; i++) assert.equal(storyFrame(SCENES[i].at, true).scene, i);
  assert.equal(storyFrame(.36, true).name, 'Sam Lee');
  assert.equal(storyFrame(.51, true).notes, 'Step-free route if available.');
  assert.equal(storyFrame(.72, true).receipt, 1);
  assert.equal(storyFrame(.90, true).recordReveal, 1);
});
