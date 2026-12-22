import { type KeyboardEvent, useId, useState } from 'react';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { PAGES } from '../model/pages.ts';
import { plain } from '../model/plans.ts';
import { type Found, search, suggestions } from '../model/search.ts';
import { go, type Panel, useClock, useDesk, useRecords } from '../app/desk.tsx';
import { Dialog } from '../ui/pieces.tsx';

type Group = Found['group'] | 'Actions rapides';
interface Line {
  key: string;
  group: Group;
  title: string;
  detail: string;
  icon: IconName;
  run: () => void;
}

const GESTURES: [string, string, IconName, Panel][] = [
  ['Rédiger un compte rendu de consultation', 'Une trame tirée du dossier, à compléter et à relire', 'rediger', { kind: 'redaction' }],
  ['Rédiger une fiche conseil', 'À remettre à un patient, ou à tous', 'bilan', { kind: 'redaction', mode: 'fiche' }],
  ['Nouveau rendez-vous', 'Au cabinet ou en visio', 'agenda', { kind: 'rendez-vous' }],
  ['Nouveau dossier patient', 'Identité, motif, allergies et consentements', 'nouveau', { kind: 'patient' }],
  ['Nouvelle note d’honoraires', 'Numérotée à la suite, sans TVA (art. 261-4-1° du CGI)', 'facture', { kind: 'honoraires' }],
];
const ICONS: Record<Found['group'], IconName> = { Patients: 'patient', Navigation: 'droite', 'Plans et fiches': 'couverts', Facturation: 'facture' };

export function SearchPanel({ onClose }: { onClose: () => void }) {
  const state = useRecords();
  const { open } = useDesk();
  const { day } = useClock();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const id = useId();

  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = (item: Found): Line => ({ ...item, icon: PAGES.find((page) => page.id === item.key)?.icon ?? ICONS[item.group], run: () => (go(item.href), onClose()) });
  const gestures = GESTURES.filter(([title, detail]) => words.every((word) => plain(`${title} ${detail}`).includes(word))).map(
    ([title, detail, icon, panel]): Line => ({ key: title, group: 'Actions rapides', title, detail, icon, run: () => open(panel) })
  );
  const pages = PAGES.map(({ id: page, label, about }) => found({ key: page, group: 'Navigation', title: label, detail: about, href: `#${page}` }));
  const mixed = words.length ? [...search(state, query).map(found), ...gestures] : [...suggestions(state, day).map(found), ...gestures, ...pages];
  // Les flèches suivent l'ordre affiché : groupe par groupe, le groupe du meilleur résultat d'abord.
  const groups = [...new Set(mixed.map(({ group }) => group))];
  const lines = groups.flatMap((group) => mixed.filter((line) => line.group === group));

  const move = (to: number) => {
    setIndex(to);
    document.getElementById(`${id}-${to}`)?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') move((index + 1) % lines.length);
    else if (event.key === 'ArrowUp') move((index - 1 + lines.length) % lines.length);
    else if (event.key === 'Enter') lines[index]?.run();
    else if (event.key === 'Escape') onClose(); // sinon la première pression ne ferait que vider le champ
    else return;
    event.preventDefault();
  };

  const field = (
    <>
      <Icon name="loupe" />
      <input
        type="search"
        role="combobox"
        aria-label="Rechercher"
        aria-expanded={lines.length > 0}
        aria-controls={`${id}-liste`}
        aria-activedescendant={lines[index] && `${id}-${index}`}
        placeholder="Rechercher un dossier patient, un écran ou une action rapide…"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
    </>
  );
  return (
    <Dialog title="Rechercher" search={field} onClose={onClose} size="palette">
      <div className="trouvailles" id={`${id}-liste`} role="listbox" aria-label="Résultats">
        {groups.map((group) => (
          <div key={group} role="group" aria-label={group}>
            <p aria-hidden="true">{group}</p>
            {lines.map(
              (line, i) =>
                line.group === group && (
                  <div key={line.key} className="trouvaille" id={`${id}-${i}`} role="option" aria-selected={i === index} onPointerMove={() => setIndex(i)} onClick={line.run}>
                    <span className="carre-icone" data-geste={group === 'Actions rapides' || undefined}>
                      <Icon name={line.icon} />
                    </span>
                    <span>
                      <strong>{line.title}</strong>
                      <small>{line.detail}</small>
                    </span>
                    <Icon name="droite" />
                  </div>
                )
            )}
          </div>
        ))}
      </div>
      {!lines.length && (
        <p className="vide" role="status">
          Aucun résultat pour « {query} ». Essayez un nom, un téléphone, un motif ou un numéro de note.
        </p>
      )}
      <footer aria-hidden="true">
        <span>↑↓ Naviguer</span>
        <span>↵ Ouvrir</span>
        <span>Échap Fermer</span>
      </footer>
    </Dialog>
  );
}
