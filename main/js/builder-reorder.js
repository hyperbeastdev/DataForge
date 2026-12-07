const handleSelector = '.btn-field-reorder';

export function initQuestionDrag(canvas, moveQuestion) {
  let drag = null;
  let frame = 0;
  let suppressClick = false;

  function updateDropTarget() {
    const { bounds, cards, header, x, y } = drag;
    const insideList = x >= bounds.left && x <= bounds.right;
    const visible = canvas.getBoundingClientRect();
    let slot = -1;
    if (insideList && y >= Math.max(header, visible.top - 12)
      && y <= Math.min(window.innerHeight, visible.bottom + 12)) {
      slot = cards.findIndex(card => {
        const rect = card.getBoundingClientRect();
        return y < rect.top + rect.height / 2;
      });
      if (slot === -1) slot = cards.length;
    }
    const position = slot > drag.from ? slot - 1 : slot;
    if (slot === drag.slot) return;
    drag.marker?.removeAttribute('data-drop-edge');
    drag.marker = null;
    drag.slot = slot;
    drag.position = position;
    if (position < 0 || position === drag.from) return;
    drag.marker = cards[Math.min(slot, cards.length - 1)];
    drag.marker.dataset.dropEdge = slot === cards.length ? 'after' : 'before';
  }

  function autoscroll() {
    frame = 0;
    if (!drag?.active) return;
    const { x, y, header, bounds } = drag;
    if (x < bounds.left || x > bounds.right || y < header || y > window.innerHeight) return;
    const edge = Math.min(72, (window.innerHeight - header) / 4);
    const distance = y < header + edge ? y - (header + edge)
      : Math.max(0, y - (window.innerHeight - edge));
    if (!distance) return;
    const before = window.scrollY;
    window.scrollBy({ top: distance / 4, behavior: 'instant' });
    if (window.scrollY !== before) {
      updateDropTarget();
      frame = requestAnimationFrame(autoscroll);
    }
  }

  function endDrag(commit) {
    if (!drag) return;
    const { active, cards, from, handle, id, marker, position, pointerId } = drag;
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    if (!active) return;
    suppressClick = true;
    cards[from].classList.remove('is-dragging');
    marker?.removeAttribute('data-drop-edge');
    if (commit && position >= 0 && position !== from) moveQuestion(id, position);
  }

  canvas.addEventListener('pointerdown', event => {
    const handle = event.target.closest(handleSelector);
    if (!handle || handle.disabled || !event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    const cards = Array.from(canvas.querySelectorAll('.canvas-field-card'));
    const card = handle.closest('.canvas-field-card');
    const bounds = canvas.getBoundingClientRect();
    drag = {
      handle, cards, bounds, id: card.dataset.fieldId, from: cards.indexOf(card),
      pointerId: event.pointerId, startY: event.clientY, slot: -1, position: -1, active: false,
      header: document.getElementById('workspace-shell').getBoundingClientRect().bottom
    };
    handle.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.active && Math.abs(event.clientY - drag.startY) < 6) return;
    drag.active = true;
    drag.cards[drag.from].classList.add('is-dragging');
    drag.x = event.clientX;
    drag.y = event.clientY;
    updateDropTarget();
    if (!frame) frame = requestAnimationFrame(autoscroll);
  });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.pointerId) return;
    if (drag.active) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      updateDropTarget();
    }
    endDrag(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === drag?.pointerId) endDrag(false);
    });
  }
  // A drag can end on its own handle. Keep that pointer click from opening the move dialog.
  canvas.addEventListener('click', event => {
    if (!suppressClick || !event.detail || !event.target.closest(handleSelector)) return;
    suppressClick = false;
    event.stopImmediatePropagation();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !drag) return;
    event.preventDefault();
    endDrag(false);
  });
}
