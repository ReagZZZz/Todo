import './site.css';

/** Le site fonctionne entièrement sans ce fichier. Il évite seulement des changements de page. */

const reasons = document.querySelectorAll<HTMLInputElement>('input[name="motif"]');

/** Un lien comme /#grossesse ouvre directement la semaine correspondante. */
function openReasonFromAddress(): void {
  const wanted = [...reasons].find((input) => `#${input.value}` === location.hash);
  if (!wanted) return;
  wanted.checked = true;
  document.getElementById('semaine')?.scrollIntoView();
}
openReasonFromAddress();
addEventListener('hashchange', openReasonFromAddress);

for (const input of reasons) {
  input.addEventListener('change', () => history.replaceState(null, '', `#${input.value}`));
}

const form = document.querySelector<HTMLFormElement>('#formulaire');
const status = document.querySelector<HTMLElement>('#formulaire-etat');

/** Le sujet du formulaire suit le motif d'où l'on vient. */
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-sujet]')) {
  link.addEventListener('click', () => {
    const select = form?.elements.namedItem('subject') as HTMLSelectElement | null;
    if (select) select.value = link.dataset.sujet!;
  });
}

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
        title.textContent = 'Votre message est arrivé.';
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
