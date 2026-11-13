export function createNavigation({ parse, dirty, confirm, commit, restore }) {
  let active = null;
  let pending = false;
  return async target => {
    const next = parse(target);
    if (pending) { restore(active); return false; }
    if (active && next.key === active.key) { restore(active); return true; }
    pending = true;
    try {
      if (active?.route === 'builder' && dirty() && !await confirm()) {
        restore(active);
        return false;
      }
      commit(next);
      active = next;
      return true;
    } finally { pending = false; }
  };
}
