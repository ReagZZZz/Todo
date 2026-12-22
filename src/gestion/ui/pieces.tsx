import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { reader } from './fields.ts';

export type Tone = 'sauge' | 'ciel' | 'terre' | 'rouge' | 'ambre' | 'sable';

/** Une pastille : un état, un lieu, une allergie. La couleur ne fait que souligner le mot. */
export const Chip = ({ tone = 'sauge', icon, square, children }: { tone?: Tone; icon?: IconName; square?: boolean; children: ReactNode }) => (
  <span className={square ? 'puce carree' : 'puce'} data-ton={tone}>
    {icon && <Icon name={icon} />}
    {children}
  </span>
);

/** Le titre d'une carte, son explication, et ce qu'on peut y faire. */
export const CardHead = ({ title, about, icon, level: Title = 'h2', children }: { title: ReactNode; about?: ReactNode; icon?: IconName; level?: 'h2' | 'h3'; children?: ReactNode }) => (
  <div className="carte-tete">
    <div>
      <Title>
        {icon && <Icon name={icon} />}
        {title}
      </Title>
      {about && <p>{about}</p>}
    </div>
    {children && <div className="carte-gestes">{children}</div>}
  </div>
);

/** Une fenêtre par-dessus la page. Le navigateur gère le focus et la touche Échap. */
export function Dialog({ title, about, icon, search, onClose, children, size = '' }: { title: string; about?: string; icon?: IconName; search?: ReactNode; onClose: () => void; children: ReactNode; size?: '' | 'large' | 'papier' | 'cote' | 'palette' }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // On écrit tout de suite : le navigateur, lui, viserait le bouton « Fermer ».
    dialog.querySelector<HTMLElement>(':is(input, select, textarea), :scope > :not(header) button')?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className={`fenetre ${size}`} aria-labelledby={id} onClose={onClose} onClick={(event) => size === 'palette' && event.target === ref.current && onClose()}>
      <header>
        {icon && (
          <span className="carre-icone plein">
            <Icon name={icon} />
          </span>
        )}
        <div className={search ? 'lecteur' : undefined}>
          <h2 id={id}>{title}</h2>
          {about && <p>{about}</p>}
        </div>
        {search}
        <button type="button" className="fermer" aria-label="Fermer" onClick={onClose}>
          <Icon name="fermer" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

/** Un champ et son étiquette. L'enfant reçoit l'identifiant à poser sur l'élément de saisie. */
export function Field({ label, hint, optional, className = '', children }: { label: string; hint?: string; optional?: boolean; className?: string; children: (id: string, hintId?: string) => ReactNode }) {
  const id = useId();
  const hintId = hint ? `${id}-aide` : undefined;
  return (
    <div className={`champ ${className}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="facultatif"> facultatif</span>}
      </label>
      {children(id, hintId)}
      {hint && (
        <span className="aide" id={hintId}>
          {hint}
        </span>
      )}
    </div>
  );
}

/** Un choix exclusif : une rangée de boutons dans une fenêtre, des pastilles au-dessus d'une liste ou d'une courbe. */
export function Choice<T extends string>({ legend, options, value, onChange, small }: { legend: string; options: readonly (readonly [T, string, IconName?])[]; value: T; onChange: (value: T) => void; small?: boolean }) {
  const name = useId();
  return (
    <fieldset className={small ? 'choix pastilles' : 'choix'}>
      <legend className="lecteur">{legend}</legend>
      {options.map(([option, label, icon]) => (
        <span key={option}>
          <input type="radio" className="lecteur" name={name} id={`${name}-${option}`} checked={value === option} onChange={() => onChange(option)} />
          <label htmlFor={`${name}-${option}`}>
            {icon && <Icon name={icon} />}
            {label}
          </label>
        </span>
      ))}
    </fieldset>
  );
}

/** Pour ce qui ne se rattrape pas : le premier clic demande, le second fait. */
export function Sure({ label, sure, onSure, className = 'lien' }: { label: ReactNode; sure: string; onSure: () => void; className?: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="sur">
      <button
        type="button"
        className="bouton"
        autoFocus
        onClick={() => {
          setAsking(false);
          onSure();
        }}
      >
        {sure}
      </button>
      <button type="button" className="lien" onClick={() => setAsking(false)}>
        Non
      </button>
    </span>
  );
}

/** Envoie un formulaire sans quitter la page. Rendre une phrase l'affiche comme un refus. */
export function useForm(send: (fields: (name: string) => string, form: HTMLFormElement) => string | void | Promise<string | void>) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const field = reader(new FormData(form));
    setBusy(true);
    try {
      setProblem((await send(field, form)) ?? '');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Une erreur est survenue.');
    }
    setBusy(false);
  };
  return { onSubmit, busy, problem: problem && <p className="erreur" role="alert">{problem}</p> };
}

/** Texte relu, mis en page : titres « ## » et « ### », listes « - », gras « ** ». Rien d'autre n'est interprété. */
export function Report({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (!bullets.length) return;
    blocks.push(
      <ul key={blocks.length}>
        {bullets.map((line, i) => (
          <li key={i}>{bold(line)}</li>
        ))}
      </ul>
    );
    bullets = [];
  };
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (line.startsWith('- ')) {
      bullets.push(line.slice(2));
      continue;
    }
    flush();
    if (line.startsWith('### ')) blocks.push(<h4 key={blocks.length}>{line.slice(4)}</h4>);
    else if (line.startsWith('## ')) blocks.push(<h3 key={blocks.length}>{line.slice(3)}</h3>);
    else if (line) blocks.push(<p key={blocks.length}>{bold(line)}</p>);
  }
  flush();
  return <div className="compte-rendu">{blocks}</div>;
}

const bold = (line: string): ReactNode[] => line.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

/** Remet un fichier au navigateur, sans passer par le serveur. */
export function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
