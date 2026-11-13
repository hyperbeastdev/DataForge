/* All chapters and their links work before enhancements run. */
const chapters = [...document.querySelectorAll('[data-chapter]')];
const links = [...document.querySelectorAll('.chapter-nav a')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.dataset.motion = '';
let activeTrace;
reducedMotion.addEventListener('change', event => {
  if (event.matches) activeTrace?.cancel();
});

if ('IntersectionObserver' in window) {
  const visible = new Set();
  const revealed = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const chapter = chapters.find(item => visible.has(item));
    if (!chapter) return;

    for (const link of links) {
      if (link.hash === '#' + chapter.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    if (revealed.has(chapter)) return;
    revealed.add(chapter);
    const trace = chapter.querySelector('.product-trace');
    if (!reducedMotion.matches && trace.animate) {
      activeTrace?.cancel();
      activeTrace = trace.animate(
        [
          { clipPath: chapter.id === 'fill' ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0 0 0)' }
        ],
        { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' }
      );
    }
  }, { rootMargin: '-29% 0px -47% 0px' });

  chapters.forEach(chapter => observer.observe(chapter));
}
