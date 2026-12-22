import './site.css';

/** Le site fonctionne entièrement sans ce fichier. Il ajoute du confort : pas de changement de page, un sujet déjà choisi. */

const form = document.querySelector<HTMLFormElement>('#formulaire');
const status = document.querySelector<HTMLElement>('#formulaire-etat');

if (form && status) {
  const opened = performance.now();
  const button = form.querySelector('button')!;
  const label = button.textContent;

  const say = (message: string, error: boolean) => {
    status.textContent = message;
    status.classList.toggle('error', error);
  };

  const showError = (message: string, field: string | null) => {
    say(message, true);
    const input = field && form.elements.namedItem(field);
    if (input instanceof HTMLElement) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', status.id);
      input.addEventListener(
        'input',
        () => {
          input.removeAttribute('aria-invalid');
          input.removeAttribute('aria-describedby');
        },
        { once: true }
      );
      input.focus();
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    say('', false);
    button.textContent = 'Envoi en cours…';
    button.disabled = true;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(data), consent: data.get('consent') === 'on', elapsedMs: performance.now() - opened }),
      });
      if (response.ok) {
        form.reset();
        say('Merci, votre message est bien arrivé. Je vous réponds sous 24 à 48h.', false);
        status.focus();
      } else {
        const answer = (await response.json().catch(() => null)) as { error?: string; field?: string | null } | null;
        showError(answer?.error ?? 'Le message n’a pas pu partir. Vous pouvez m’appeler directement au cabinet.', answer?.field ?? null);
      }
    } catch {
      showError('Problème de connexion : le message n’est pas parti. Il est toujours dans le formulaire, vous pouvez réessayer ou m’appeler.', null);
    }
    button.textContent = label;
    button.disabled = false;
  });

  // « Me contacter pour en discuter » arrive dans le formulaire avec le bon sujet.
  const subject = form.querySelector<HTMLSelectElement>('[name=subject]')!;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-sujet]')) {
    link.addEventListener('click', () => {
      subject.value = link.dataset.sujet!;
    });
  }
}

// Le menu du téléphone se referme quand on choisit une partie, qu'on touche ailleurs ou qu'on appuie sur Échap.
const menu = document.querySelector<HTMLDetailsElement>('#menu')!;
const menuButton = menu.querySelector('summary')!;
document.addEventListener('click', ({ target }) => {
  if (menu.open && target instanceof Element && (!menu.contains(target) || target.closest('a'))) menu.open = false;
});
menu.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menuButton.focus();
});

// Ce qui est encore sous l'écran apparaît en douceur quand on y arrive.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.remove('waiting');
        observer.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  for (const block of document.querySelectorAll('.reveal')) {
    if (block.getBoundingClientRect().top < innerHeight) continue;
    block.classList.add('waiting');
    observer.observe(block);
  }
}
