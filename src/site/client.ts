import './site.css';

/** Le site fonctionne entièrement sans ce fichier. Il évite seulement des changements de page. */

const form = document.querySelector<HTMLFormElement>('#formulaire');
const status = document.querySelector<HTMLElement>('#formulaire-etat');

if (form && status) {
  const opened = performance.now();
  const button = form.querySelector('button')!;

  const showError = (message: string, field: string | null) => {
    status.textContent = message;
    status.className = 'formulaire-etat erreur';
    const input = field && form.elements.namedItem(field);
    if (input instanceof HTMLElement) {
      input.setAttribute('aria-invalid', 'true');
      input.addEventListener('input', () => input.removeAttribute('aria-invalid'), { once: true });
      input.focus();
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    status.textContent = 'Envoi en cours';
    status.className = 'formulaire-etat';
    button.disabled = true;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(data), consent: data.get('consent') === 'on', elapsedMs: performance.now() - opened }),
      });
      if (response.ok) {
        const done = document.createElement('div');
        done.className = 'formulaire formulaire-fini';
        done.tabIndex = -1;
        const title = document.createElement('h3');
        title.textContent = 'Votre message a bien été envoyé.';
        const text = document.createElement('p');
        text.textContent = 'Je vous réponds sous 24\u00a0à\u00a048\u00a0heures, les jours ouvrés.';
        done.append(title, text);
        form.replaceWith(done);
        done.focus();
        return;
      }
      const answer = (await response.json().catch(() => null)) as { error?: string; field?: string | null } | null;
      showError(answer?.error ?? 'Le message n’est pas parti. Réessayez dans un instant, ou appelez le cabinet.', answer?.field ?? null);
    } catch {
      showError('La connexion a été coupée et le message n’est pas parti. Il est toujours dans le formulaire : réessayez.', null);
    }
    button.disabled = false;
  });
}
