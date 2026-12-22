/** Contrôles faits sur chaque requête avant de regarder ce qu'elle demande. */

export class RequestProblem extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Ce que dit le navigateur : la demande vient-elle d'une page du site ? Les anciens ne disent rien. */
export function cameFromHere(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  return site === null || site === 'same-origin';
}

/**
 * Une écriture n'est acceptée que si elle part d'une page du site lui-même. Le cookie
 * SameSite=Strict le garantit déjà ; ce contrôle couvre les navigateurs qui l'ignorent.
 */
export const isSameOrigin = (request: Request): boolean =>
  cameFromHere(request) && request.headers.get('origin') === new URL(request.url).origin;

async function readCapped(request: Request, maxBytes: number): Promise<Uint8Array> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader() as ReadableStreamDefaultReader<Uint8Array>;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new RequestProblem(413, 'Le message est trop long.');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/** Lit un corps JSON (ou un formulaire classique si `allowForm`) sans jamais dépasser `maxBytes`. */
export async function readBody(request: Request, maxBytes: number, options: { allowForm?: boolean } = {}): Promise<unknown> {
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const isForm = type === 'application/x-www-form-urlencoded';
  if (type !== 'application/json' && !(isForm && options.allowForm)) {
    throw new RequestProblem(415, 'Format de requête non pris en charge.');
  }
  const bytes = await readCapped(request, maxBytes);
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
  } catch {
    throw new RequestProblem(400, 'La requête est illisible.');
  }
}

export function readCookie(request: Request, name: string): string | null {
  const values = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((pair) => pair.trim())
    .filter((pair) => pair.startsWith(`${name}=`))
    .map((pair) => pair.slice(name.length + 1));
  return values.length === 1 ? values[0] : null;
}
