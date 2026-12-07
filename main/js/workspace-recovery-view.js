import { assessWorkspaceRecovery } from './workspace-recovery.js';
import { readLocalJson, archiveAndRepairLocalData, STORAGE_KEYS } from './storage.js';

const byId = id => document.getElementById('storage-recovery' + id);

export function renderWorkspaceRecovery(notice = '') {
  const assessment = assessWorkspaceRecovery();
  const archive = readLocalJson(STORAGE_KEYS.RECOVERY, []);
  const hasBackup = archive.status === 'ready' && Array.isArray(archive.value) && archive.value.length > 0;
  byId('').hidden = assessment.status === 'healthy' && !hasBackup && !notice;
  byId('-repair').hidden = assessment.status !== 'ready';
  byId('-download').hidden = !hasBackup;
  const plan = byId('-plan');
  plan.replaceChildren();
  plan.hidden = assessment.status !== 'ready';
  if (!plan.hidden) {
    for (const message of assessment.messages) {
      const item = document.createElement('li');
      item.textContent = message;
      plan.append(item);
    }
  }
  const descriptions = {
    healthy: hasBackup ? 'The workspace is readable. Your original recovery backup is available below.' : 'The workspace is readable.',
    ready: 'Repair keeps readable forms and responses in use. The original data for any changed collection is saved in this browser as a downloadable backup.',
    unavailable: 'The browser is blocking access to some local data. Allow site storage in your browser settings, then check again.',
    unsafe: 'Some stored numbers cannot be rewritten safely. Your existing data is still in this browser.'
  };
  byId('-status').textContent = [notice, descriptions[assessment.status]].filter(Boolean).join(' ');
}

export function initWorkspaceRecovery({ confirm, onRepair }) {
  byId('-retry').addEventListener('click', () => renderWorkspaceRecovery());
  byId('-repair').addEventListener('click', async () => {
    const assessment = assessWorkspaceRecovery();
    if (assessment.status !== 'ready') {
      renderWorkspaceRecovery();
      byId('-retry').focus();
      return;
    }
    const accepted = await confirm({
      title: 'Back up and repair local data?',
      message: 'Readable entries will stay in use. A recovery backup keeps the original contents of changed collections, including unreadable entries.',
      confirmText: 'Back up and repair'
    });
    if (!accepted) return;
    const outcome = archiveAndRepairLocalData(assessment.repairs);
    onRepair();
    const feedback = {
      saved: 'Repair complete.',
      conflict: 'Local data changed during recovery. Review the latest status before trying again.',
      unavailable: 'Browser storage became unavailable.',
      failed: 'Repair could not finish. A collection only changes after its original has been backed up.'
    };
    renderWorkspaceRecovery(feedback[outcome]);
    (byId('-download').hidden ? byId('-retry') : byId('-download')).focus();
  });
  byId('-download').addEventListener('click', () => {
    const backup = readLocalJson(STORAGE_KEYS.RECOVERY, []);
    if (backup.status !== 'ready' || backup.raw === null) {
      renderWorkspaceRecovery('The recovery backup could not be read.');
      return;
    }
    const url = URL.createObjectURL(new Blob([backup.raw], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'dataforge-recovery.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
