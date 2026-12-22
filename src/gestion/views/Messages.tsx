import { useState } from 'react';
import { MESSAGE_RETENTION_MONTHS, PLACES, PRACTICE, SUBJECTS } from '../../cabinet/practice.ts';
import { post, type SiteMessage } from '../api.ts';
import { capital, count, moment } from '../model/dates.ts';
import { mailLink } from '../model/letters.ts';
import { plain } from '../model/plans.ts';
import { useDesk, useRecords } from '../app/desk.tsx';
import { Sure } from '../ui/pieces.tsx';

export function MessagesView() {
  const { messages, messagesProblem, refreshMessages } = useDesk();
  const unread = messages?.filter((message) => !message.read).length ?? 0;
  return (
    <>
      <div className="tete">
        <div>
          <h1>Messages</h1>
          <p className="phrase petite">
            {messages === null ? 'Chargement en cours.' : !messages.length ? 'Aucun message reçu par le site.' : unread ? `${capital(count(unread, 'nouveau message', 'nouveaux messages'))}.` : 'Tout est lu.'}
          </p>
        </div>
        <button type="button" className="lien" onClick={() => void refreshMessages()}>
          Actualiser
        </button>
      </div>
      {messagesProblem && <p className="erreur" role="alert">{messagesProblem}</p>}
      <p className="mesure discret">
        Messages reçus par le formulaire du site. Ils sont chiffrés sur le serveur et effacés automatiquement après {MESSAGE_RETENTION_MONTHS} mois. Aucun e-mail ne vous est envoyé : pensez à consulter cette page.
      </p>
      {messages?.map((message) => (
        <Message key={message.id} message={message} />
      ))}
    </>
  );
}

function Message({ message }: { message: SiteMessage }) {
  const { refreshMessages, open } = useDesk();
  const state = useRecords();
  const [problem, setProblem] = useState('');
  const run = async (route: string, body: object) => {
    try {
      await post(route, { id: message.id, ...body });
      await refreshMessages();
    } catch (error) {
      setProblem((error as Error).message);
    }
  };
  const known = state.patients.find((patient) => message.email && plain(patient.email) === plain(message.email));
  const [firstName = '', ...rest] = message.name.split(/\s+/);
  const subject = message.subject && SUBJECTS[message.subject];
  return (
    <article className="message" data-lu={message.read || undefined}>
      <div>
        <h2>{message.name}</h2>
        <p className="discret">
          {moment(message.receivedAt)}
          {!message.read && <span className="non-lu">Non lu</span>}
        </p>
        <p>
          <a href={`mailto:${encodeURIComponent(message.email)}`}>{message.email}</a>
        </p>
        {message.phone && (
          <p>
            <a href={`tel:${message.phone.replace(/[^\d+]/g, '')}`}>{message.phone}</a>
          </p>
        )}
      </div>
      <div>
        <p className="message-sujet">{[subject, PLACES[message.place]].filter(Boolean).join('. ')}</p>
        <p className="message-texte">{message.message}</p>
        <p className="actions">
          <a className="bouton" href={mailLink(message.email, `Votre message au cabinet de ${PRACTICE.fullName}`, `Bonjour ${firstName},\n\n\n\nBien à vous,\n${PRACTICE.fullName}`)} onClick={() => !message.read && void run('messages/lu', { read: true })}>
            Répondre
          </a>
          {known ? (
            <a href={`#patient/${known.id}`}>Ouvrir son dossier</a>
          ) : (
            <button type="button" className="lien" onClick={() => open({ kind: 'patient', prefill: { firstName, lastName: rest.join(' '), email: message.email, phone: message.phone, goal: subject || '' } })}>
              Créer un dossier
            </button>
          )}
          <button type="button" className="lien" onClick={() => void run('messages/lu', { read: !message.read })}>
            {message.read ? 'Marquer comme non lu' : 'Marquer comme lu'}
          </button>
          <Sure label="Supprimer" sure="Oui, supprimer" onSure={() => void run('messages/suppression', {})} />
        </p>
        {problem && <p className="erreur" role="alert">{problem}</p>}
      </div>
    </article>
  );
}
