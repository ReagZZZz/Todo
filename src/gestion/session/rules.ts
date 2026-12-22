/** Quand prolonger la session, prévenir, ou fermer. Le serveur applique la même limite de trente minutes. */

const MINUTE = 60_000;
export const IDLE_MS = 30 * MINUTE;
export const WARNING_MS = 2 * MINUTE;
const PRESENCE_MS = 4 * MINUTE;

export type Step = 'rien' | 'prolonger' | 'prévenir' | 'fermer';

export function nextStep({ lastActivity, lastPresence }: { lastActivity: number; lastPresence: number }, now: number): Step {
  const idle = now - lastActivity;
  if (idle >= IDLE_MS) return 'fermer';
  if (idle >= IDLE_MS - WARNING_MS) return 'prévenir';
  return now - lastPresence >= PRESENCE_MS && lastActivity > lastPresence ? 'prolonger' : 'rien';
}
