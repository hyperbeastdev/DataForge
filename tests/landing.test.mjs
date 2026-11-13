import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../main/js/landing.js', import.meta.url), 'utf8');
function fixture({ reduce = false, observer = true } = {}) {
  let notify, change;
  const animations = [];
  const chapters = ['build', 'fill', 'review'].map(id => ({ id, querySelector: () => ({
    animate: (frames, options) => {
      const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; } };
      animations.push(animation);
      return animation;
    }
  }) }));
  const links = chapters.map(({ id }) => ({ hash: '#' + id, attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; }
  }));
  const media = { matches: reduce, addEventListener: (_, fn) => { change = fn; } };
  const context = { document: { documentElement: { dataset: {} },
    querySelectorAll: selector => selector === '[data-chapter]' ? chapters : links },
  matchMedia: () => media, window: {} };
  if (observer) {
    context.IntersectionObserver = class {
      constructor(fn) { notify = fn; }
      observe() {}
    };
    context.window.IntersectionObserver = context.IntersectionObserver;
  }
  vm.runInNewContext(source, context);
  return { chapters, links, animations, media,
    enter(index, old) {
      notify([...(old === undefined ? [] : [{ target: chapters[old], isIntersecting: false }]),
        { target: chapters[index], isIntersecting: true }]);
    }, reduce() { media.matches = true; change({ matches: true }); } };
}

test('chapter navigation tracks the visible stage without replaying motion on revisit', () => {
  const f = fixture();
  f.enter(0); f.enter(1, 0);
  assert.equal(f.links[0].attributes['aria-current'], undefined);
  assert.equal(f.links[1].attributes['aria-current'], 'location');
  assert.equal(f.animations.length, 2);
  assert.equal(f.animations[0].cancelled, true);
  f.enter(0, 1);
  assert.equal(f.animations.length, 2);
  assert.equal(f.links[0].attributes['aria-current'], 'location');
});

test('reduced motion retains chapter feedback and cancels motion when preference changes', () => {
  const reduced = fixture({ reduce: true }); reduced.enter(2);
  assert.equal(reduced.links[2].attributes['aria-current'], 'location');
  assert.equal(reduced.animations.length, 0);
  const f = fixture(); f.enter(0); f.reduce(); f.enter(1, 0);
  assert.equal(f.animations[0].cancelled, true);
  assert.equal(f.animations.length, 1);
  assert.equal(f.links[1].attributes['aria-current'], 'location');
});

test('missing IntersectionObserver leaves native chapter destinations intact', () => {
  const f = fixture({ observer: false });
  assert.deepEqual(f.links.map(link => link.hash), ['#build', '#fill', '#review']);
  assert.equal(f.animations.length, 0);
});
