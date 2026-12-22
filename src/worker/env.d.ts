interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  ASSETS: Fetcher;
  VAULT: DurableObjectNamespace<import('./vault.ts').Vault>;
  LIMIT_ACCESS: RateLimit;
  LIMIT_CONTACT: RateLimit;
  DATA_JURISDICTION: '' | 'eu';
  /** Secrets du Worker, posés par `npm run secrets`. Sans eux, /gestion reste fermée. */
  GESTION_MASTER_KEY?: string;
  GESTION_SETUP_CODE?: string;
}

/** Écrit par scripts/build.mjs. */
declare module '*/build/private.js' {
  export const ACCESS_PAGES: Record<'connexion' | 'installation' | 'indisponible', string>;
  /** Contient %RAISON% là où le Worker écrit pourquoi le message est refusé. */
  export const REFUSAL_PAGE: string;
  export const GESTION_PAGE: string;
  export const PRIVATE_FILES: Record<string, { body: string; encoding: 'text' | 'base64'; etag: string }>;
}
