import { post } from '../api.ts';
import { nextStep } from './rules.ts';

/** Surveille l'activité : prolonge la session quand on travaille, prévient, puis ferme un écran oublié. */
export function watchSession({ onWarning, onExpired }: { onWarning: (soon: boolean) => void; onExpired: () => void }): () => void {
  let lastActivity = Date.now();
  let lastPresence = Date.now();
  let warned = false;
  let over = false;
  const warn = (soon: boolean) => {
    if (warned !== soon) onWarning((warned = soon));
  };

  const expire = () => {
    if (over) return;
    over = true;
    onExpired();
  };

  const check = () => {
    const step = nextStep({ lastActivity, lastPresence }, Date.now());
    if (step === 'fermer') expire();
    else if (step === 'prévenir') warn(true);
    else if (step === 'prolonger') {
      lastPresence = Date.now();
      post('presence').catch(() => (lastPresence = 0)); // hors ligne : on réessaiera au prochain passage
    }
  };

  const active = () => {
    // Au réveil de l'ordinateur, le premier geste ne doit pas rouvrir une session périmée.
    if (nextStep({ lastActivity, lastPresence }, Date.now()) === 'fermer') return expire();
    lastActivity = Date.now();
    warn(false);
  };

  const gestures = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
  for (const gesture of gestures) addEventListener(gesture, active, { capture: true, passive: true });
  document.addEventListener('visibilitychange', check);
  const timer = setInterval(check, 15_000);
  return () => {
    for (const gesture of gestures) removeEventListener(gesture, active, { capture: true });
    document.removeEventListener('visibilitychange', check);
    clearInterval(timer);
  };
}
