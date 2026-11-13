// Pure temporary editor model used only by the component reference.
export function createEditor(labels = ['Your name', 'Access requirements']) {
  const draft = [...labels];
  let selected = 0, mode = 'edit';
  return {
    snapshot: () => ({ labels:[...draft], selected, mode }),
    select(index) { if (mode !== 'edit' || !Number.isInteger(index) || index < 0 || index >= draft.length) return false; selected=index; return true; },
    rename(value) { if (mode !== 'edit' || typeof value !== 'string') return false; draft[selected]=value; return true; },
    preview() { if (draft.some(label=>!label.trim())) return false; mode='preview'; return true; },
    edit() { mode='edit'; }
  };
}
