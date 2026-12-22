import './access.css';
import { encode } from 'uqr';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

type Answer = { status: number; data: { error?: string; field?: string; secret?: string; uri?: string; recoveryCodes?: string[] } };

async function post(route: string, body: unknown): Promise<Answer> {
  const response = await fetch(`/gestion/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

/**
 * Va chercher Diétia. Le « ? » force une vraie navigation même s'il y a un # dans l'adresse, et
 * surtout une navigation partie d'ici : le cookie de session ne voyage que dans ce cas.
 */
const enter = () => location.replace(`/gestion?${location.hash}`);

/** Branche un formulaire : un seul envoi à la fois, et l'erreur dite à côté du bouton. */
function onSubmit(form: HTMLFormElement, send: (fields: Record<string, string>) => Promise<string | void>): void {
  const button = form.querySelector<HTMLButtonElement>('.bouton')!;
  const error = form.querySelector<HTMLElement>('.porte-erreur')!;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.getAttribute('aria-busy') === 'true') return;
    button.setAttribute('aria-busy', 'true');
    error.textContent = '';
    try {
      const problem = await send(Object.fromEntries(new FormData(form)) as Record<string, string>);
      if (problem) error.textContent = problem;
    } catch {
      error.textContent = 'Le site ne répond pas. Vérifiez votre connexion, puis réessayez.';
    }
    button.removeAttribute('aria-busy');
  });
}

const refusal = (answer: Answer) => answer.data.error ?? 'Une erreur est survenue. Réessayez dans un instant.';

function setUpSignIn(): void {
  // Arrivée par un lien extérieur : la session existe peut-être, mais son cookie n'a pas suivi.
  if (!location.href.includes('?')) {
    post('presence', {}).then((answer) => answer.status === 200 && enter(), () => {});
  }

  const form = byId<HTMLFormElement>('connexion');
  const code = byId<HTMLInputElement>('code');
  onSubmit(form, async ({ password, code: typed }) => {
    const answer = await post('connexion', { password, code: typed });
    if (answer.status === 200) return enter();
    code.value = '';
    code.focus();
    return refusal(answer);
  });

  const label = form.querySelector('label[for=code]')!;
  const help = byId('code-aide');
  const toggle = byId('secours');
  let recovery = false;
  toggle.addEventListener('click', () => {
    recovery = !recovery;
    label.textContent = recovery ? 'Code de secours' : 'Code à six chiffres';
    help.textContent = recovery
      ? 'Un des huit codes notés à l’installation. Chacun ne sert qu’une fois.'
      : 'Affiché par l’application d’authentification de votre téléphone.';
    toggle.textContent = recovery ? 'Utiliser le code du téléphone' : 'Utiliser un code de secours';
    code.inputMode = recovery ? 'text' : 'numeric';
    code.autocomplete = recovery ? 'off' : 'one-time-code';
    code.value = '';
    code.focus();
  });
}

/** Dessine le QR code ici même : la clé n'est jamais envoyée à un service d'images. */
function drawQr(target: HTMLElement, content: string): void {
  const { data, size } = encode(content, { ecc: 'M', border: 3 });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code à scanner avec l’application d’authentification');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
  svg.append(path);
  target.replaceChildren(svg);
}

function setUpInstallation(): void {
  const first = byId<HTMLFormElement>('etape-code');
  const second = byId<HTMLFormElement>('etape-acces');
  const third = byId('etape-secours');
  let setupCode = '';

  onSubmit(first, async (fields) => {
    setupCode = fields.setupCode.trim();
    const answer = await post('installation/preparation', { setupCode });
    if (answer.status === 409) return enter();
    if (answer.status !== 200) return refusal(answer);
    drawQr(byId('qr'), answer.data.uri!);
    byId('cle').textContent = answer.data.secret!.replace(/(.{4})(?=.)/g, '$1 ');
    first.hidden = true;
    second.hidden = false;
    byId('code').focus({ preventScroll: true });
    scrollTo(0, 0);
  });

  const password = byId<HTMLInputElement>('password');
  byId<HTMLInputElement>('voir').addEventListener('change', (event) => {
    password.type = (event.target as HTMLInputElement).checked ? 'text' : 'password';
  });

  onSubmit(second, async (fields) => {
    const answer = await post('installation', { setupCode, password: fields.password, code: fields.code });
    if (answer.status === 409) return enter();
    if (answer.status !== 201) {
      if (answer.data.field) byId(answer.data.field).focus();
      return refusal(answer);
    }
    const codes = answer.data.recoveryCodes!;
    byId('codes').replaceChildren(
      ...codes.map((code) => {
        const item = document.createElement('li');
        item.textContent = code;
        return item;
      })
    );
    second.remove();
    third.hidden = false;
    third.querySelector('h1')!.focus();
    scrollTo(0, 0);

    const copy = byId('copier');
    copy.addEventListener('click', async () => {
      copy.textContent = await navigator.clipboard.writeText(codes.join('\n')).then(
        () => 'Copiés',
        () => 'Copie refusée, notez-les'
      );
    });
  });

  byId('imprimer').addEventListener('click', () => print());
  const enterButton = byId<HTMLButtonElement>('entrer');
  byId<HTMLInputElement>('ranges').addEventListener('change', (event) => {
    enterButton.disabled = !(event.target as HTMLInputElement).checked;
  });
  enterButton.addEventListener('click', enter);
}

const mode = document.body.dataset.mode;
if (mode === 'connexion') setUpSignIn();
if (mode === 'installation') setUpInstallation();
