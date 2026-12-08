const handleSelector = '.btn-field-reorder';
const cardSelector = '.canvas-field-card';

export function initQuestionDrag(canvas, moveQuestion) {
  const header = document.getElementById('workspace-shell');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let drag = null;
  let frame = 0;
  let suppressClick = false;
  let settling = [];

  function startPreview() {
    for (const animation of settling) animation.cancel();
    settling = [];
    const bounds = canvas.getBoundingClientRect();
    drag.rows = Array.from(canvas.querySelectorAll(cardSelector), card => {
      const rect = card.getBoundingClientRect();
      return { card, top: rect.top - bounds.top, height: rect.height };
    });
    drag.from = drag.rows.findIndex(row => row.card === drag.card);
    const source = drag.rows[drag.from];
    const next = drag.rows[drag.from + 1];
    const previous = drag.rows[drag.from - 1];
    let gap = 0;
    if (next) gap = next.top - source.top - source.height;
    else if (previous) gap = source.top - previous.top - previous.height;
    drag.span = source.height + gap;
    drag.active = true;
    canvas.classList.add('is-reordering');
    drag.card.classList.add('is-dragging');
  }

  function previewPosition(bounds, headerBottom) {
    const { x, y, rows, from, span, card, grabOffset } = drag;
    const inside = x >= bounds.left && x <= bounds.right && y >= Math.max(headerBottom, bounds.top - 12)
      && y <= Math.min(window.innerHeight, bounds.bottom + 12);
    let position = -1;
    if (inside) {
      // Compare against the starting layout so displaced rows cannot change the target while animating.
      const index = rows.findIndex(row => y - bounds.top < row.top + row.height / 2);
      const slot = index < 0 ? rows.length : index;
      position = slot > from ? slot - 1 : slot;
    }

    const source = rows[from];
    const top = Math.min(bounds.height - source.height, Math.max(0, y - bounds.top - grabOffset));
    card.style.setProperty('--question-drag-y', (top - source.top) + 'px');
    if (position === drag.position) return;
    drag.position = position;
    for (const [index, row] of rows.entries()) {
      if (index === from) continue;
      const offset = index > from && index <= position ? -span
        : position >= 0 && index >= position && index < from ? span : 0;
      row.card.style.setProperty('--question-drag-y', offset + 'px');
    }
  }

  function paint() {
    frame = 0;
    if (!drag?.active) return;
    if (!drag.card.isConnected || !canvas.getClientRects().length) {
      endDrag(false, false);
      return;
    }

    const headerBottom = header.getBoundingClientRect().bottom;
    const bounds = canvas.getBoundingClientRect();
    const { x, y } = drag;
    const edge = Math.min(72, (window.innerHeight - headerBottom) / 4);
    let distance = 0;
    if (x >= bounds.left && x <= bounds.right && y >= headerBottom && y <= window.innerHeight) {
      distance = y < headerBottom + edge ? y - (headerBottom + edge)
        : Math.max(0, y - (window.innerHeight - edge));
    }

    const before = window.scrollY;
    if (distance) window.scrollBy({ top: distance / 4, behavior: 'instant' });
    const scrolled = window.scrollY !== before;
    previewPosition(scrolled ? canvas.getBoundingClientRect() : bounds, headerBottom);
    if (scrolled) requestPaint();
  }

  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function endDrag(commit, animate = true) {
    if (!drag) return;
    const { active, rows, card, from, handle, position, pointerId } = drag;
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    if (!active) return;
    suppressClick = true;

    let before;
    if (animate && !reducedMotion.matches && card.isConnected && canvas.getClientRects().length) {
      const top = canvas.getBoundingClientRect().top;
      before = new Map(rows.map(row => [row.card.dataset.fieldId, row.card.getBoundingClientRect().top - top]));
    }
    canvas.classList.remove('is-reordering');
    card.classList.remove('is-dragging');
    for (const row of rows) row.card.style.removeProperty('--question-drag-y');

    if (commit && card.isConnected && position >= 0 && position !== from) moveQuestion(card.dataset.fieldId, position);
    if (!before) return;

    // Match the final DOM by field ID and settle from the displayed positions, even on cancellation.
    const top = canvas.getBoundingClientRect().top;
    const movements = Array.from(canvas.querySelectorAll(cardSelector), item => ({
      item, dy: before.get(item.dataset.fieldId) - (item.getBoundingClientRect().top - top)
    }));
    settling = movements.filter(({ dy }) => Math.abs(dy) > 1).map(({ item, dy }) =>
      item.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }],
        { duration: 160, easing: 'cubic-bezier(.2,.65,.3,1)' }));
  }

  canvas.addEventListener('pointerdown', event => {
    const handle = event.target.closest(handleSelector);
    if (!handle || handle.disabled || !event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    const card = handle.closest(cardSelector);
    drag = {
      handle, card, pointerId: event.pointerId, startY: event.clientY,
      grabOffset: event.clientY - card.getBoundingClientRect().top, position: -1, active: false
    };
    handle.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return;
    if (!drag.active) {
      if (Math.abs(event.clientY - drag.startY) < 6) return;
      startPreview();
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    requestPaint();
  });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.pointerId) return;
    if (drag.active) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      previewPosition(canvas.getBoundingClientRect(), header.getBoundingClientRect().bottom);
    }
    endDrag(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === drag?.pointerId) endDrag(false);
    });
  }
  window.addEventListener('scroll', () => {
    if (drag?.active) requestPaint();
  }, { passive: true });
  window.addEventListener('resize', () => endDrag(false, false));
  window.addEventListener('blur', () => endDrag(false, false));

  // A drag can end on its own handle. Keep that pointer click from opening the move dialog.
  canvas.addEventListener('click', event => {
    if (!suppressClick || !event.detail || !event.target.closest(handleSelector)) return;
    suppressClick = false;
    event.stopImmediatePropagation();
  }, true);
  document.addEventListener('keydown', event => {
    if (!drag?.active) return;
    if (event.key === 'Escape') event.preventDefault();
    endDrag(false);
  }, true);
}
