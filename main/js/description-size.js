export function sizeDescription(field) {
  if (!field?.getClientRects().length) return;
  const scroll = field.scrollTop;
  const borders = field.offsetHeight - field.clientHeight;
  field.style.height = '0px';
  field.style.height = field.scrollHeight + borders + 'px';
  field.scrollTop = scroll;
}

export function initDescriptionFields() {
  const widths = new WeakMap();
  const observer = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      if (widths.get(target) === contentRect.width) continue;
      widths.set(target, contentRect.width);
      sizeDescription(target);
    }
  });
  for (const field of document.querySelectorAll('[data-grow-description]')) {
    field.addEventListener('input', () => sizeDescription(field));
    observer.observe(field);
  }
}
