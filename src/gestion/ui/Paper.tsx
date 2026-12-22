import type { ReactNode } from 'react';
import { PRACTICE } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import { capital } from '../model/dates.ts';

/** L'en-tête de tout ce qui se remet : qui l'a établi, ce que c'est, pour qui et quand. */
export const PaperHead = ({ kind, bill, children }: { kind: string; bill?: boolean; children: ReactNode }) => (
  <header className="papier-tete">
    <span className="marque-feuille">
      <Icon name="feuille" />
    </span>
    <div>
      <strong>{PRACTICE.fullName}</strong>
      <p>{capital(PRACTICE.title)}</p>
      <small>
        {PRACTICE.street}, {PRACTICE.postalCode} {PRACTICE.city}
        <br />
        RPPS {PRACTICE.rpps}
        {bill && (
          <>
            {' '}
            · SIRET {PRACTICE.siret}
            <br />
            {PRACTICE.phone}
            <br />
            {PRACTICE.email}
          </>
        )}
      </small>
    </div>
    <div className="papier-objet">
      <p className="surtitre">{kind}</p>
      {children}
    </div>
  </header>
);
