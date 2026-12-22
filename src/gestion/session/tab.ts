let held = false;

/**
 * Un seul onglet à la fois : deux Diétia ouvertes s'écraseraient l'une l'autre. Rend faux si un
 * autre onglet tient déjà la place, sauf si l'on demande à la lui prendre.
 */
export function takeTab(onTaken: () => void, steal = false): Promise<boolean> {
  if (held) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks
      .request('dietia', steal ? { steal: true } : { ifAvailable: true }, (lock) => {
        held = lock !== null;
        resolve(held);
        return lock && new Promise<never>(() => {});
      })
      .catch(() => {
        held = false;
        onTaken();
      });
  });
}
