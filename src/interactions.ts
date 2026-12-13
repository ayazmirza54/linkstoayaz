// Global listeners: first-gesture audio unlock, data-sfx hooks, key clicks, tab visibility.
import { audioContext, sfx, unlock, type SfxName } from './sfx';
import { pauseForHidden, resumeIfEnabled } from './music';

export function installInteractions() {
  const firstGesture = () => {
    unlock();
    resumeIfEnabled();
    window.removeEventListener('pointerdown', firstGesture, true);
    window.removeEventListener('keydown', firstGesture, true);
  };
  window.addEventListener('pointerdown', firstGesture, true);
  window.addEventListener('keydown', firstGesture, true);

  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-sfx], a, button');
    if (!el) return;
    const name = (el.dataset.sfx ?? 'click') as SfxName | 'none';
    if (name !== 'none') sfx[name]?.();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key === 'Escape' || e.key.startsWith('Arrow')) sfx.key();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseForHidden();
    else if (audioContext()) resumeIfEnabled(); // no context yet = no gesture yet; wait for one
  });
}
