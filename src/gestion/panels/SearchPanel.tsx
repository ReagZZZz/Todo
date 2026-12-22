import { type KeyboardEvent, useId, useState } from 'react';
import { PAGES } from '../model/pages.ts';
import { search } from '../model/search.ts';
import { go, type Panel, useDesk, useRecords } from '../app/desk.tsx';
import { Dialog } from '../ui/pieces.tsx';

const GESTURES: [string, Panel][] = [
  ['Nouveau rendez-vous', { kind: 'rendez-vous' }],
  ['Nouveau dossier', { kind: 'patient' }],
  ['Nouvelle note d’honoraires', { kind: 'honoraires' }],
  ['Rédiger un compte rendu', { kind: 'redaction' }],
];

export function SearchPanel({ onClose }: { onClose: () => void }) {
  const state = useRecords();
  const { open } = useDesk();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const id = useId();

  const lines: { key: string; title: string; detail: string; run: () => void }[] = query.trim()
    ? search(state, query).map((found) => ({ ...found, run: () => (go(found.href), onClose()) }))
    : [
        ...GESTURES.map(([title, panel]) => ({ key: title, title, detail: '', run: () => open(panel) })),
        ...PAGES.map((page) => ({ key: page.id, title: page.label, detail: 'Page', run: () => (go(page.id), onClose()) })),
      ];

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') setIndex((index + 1) % lines.length);
    else if (event.key === 'ArrowUp') setIndex((index - 1 + lines.length) % lines.length);
    else if (event.key === 'Enter') lines[index]?.run();
    else if (event.key === 'Escape') onClose(); // sinon la première pression ne ferait que vider le champ
    else return;
    event.preventDefault();
  };

  return (
    <Dialog title="Rechercher" onClose={onClose}>
      <div className="champ">
        <label className="lecteur" htmlFor={id}>
          Un nom, un téléphone, un motif, un numéro de note
        </label>
        <input
          id={id}
          type="search"
          role="combobox"
          aria-expanded={lines.length > 0}
          aria-controls={`${id}-liste`}
          aria-activedescendant={lines[index] && `${id}-${index}`}
          placeholder="Un nom, un téléphone, un motif, un numéro de note"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul className="trouvailles" id={`${id}-liste`} role="listbox" aria-label="Résultats">
        {lines.map((line, i) => (
          <li key={line.key} id={`${id}-${i}`} role="option" aria-selected={i === index} onPointerMove={() => setIndex(i)} onClick={line.run}>
            <strong>{line.title}</strong>
            <span>{line.detail}</span>
          </li>
        ))}
      </ul>
      {!lines.length && <p role="status">Aucun résultat.</p>}
    </Dialog>
  );
}
