import { useState } from 'react';
import { MESSAGE_RETENTION_MONTHS, PLACES, PRACTICE, SUBJECTS } from '../../cabinet/practice.ts';
import { Icon } from '../../ui/Icon.tsx';
import { post, type SiteMessage } from '../api.ts';
import { capital, count, moment } from '../model/dates.ts';
import { mailLink } from '../model/letters.ts';
import { plain } from '../model/plans.ts';
import { useDesk, useRecords } from '../app/desk.tsx';
import { CardHead, Chip, Sure } from '../ui/pieces.tsx';

export function MessagesView() {
  const { messages, messagesProblem, refreshMessages } = useDesk();
  const unread = messages?.filter((message) => !message.read).length ?? 0;
  return (
    <>
      <div className="tete">
        <div>
          <h1>Messages du site</h1>
          <p className="sous-titre">
            {messages === null ? 'Chargement en cours.' : !messages.length ? 'Aucun message reçu par le formulaire du site.' : unread ? `${capital(count(unread, 'nouveau message', 'nouveaux messages'))} à lire.` : 'Tout est lu.'}
          </p>
        </div>
        <button type="button" className="bouton secondaire" onClick={() => void refreshMessages()}>
          <Icon name="actualiser" /> Actualiser
        </button>
      </div>
      {messagesProblem && <p className="erreur" role="alert">{messagesProblem}</p>}
      <p className="note-verte">
        <Icon name="bouclier" />
        <span>
          Les messages sont chiffrés sur le serveur et effacés automatiquement après {MESSAGE_RETENTION_MONTHS} mois. Aucun e-mail ne vous prévient : pensez à consulter cette page.
        </span>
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
    <article className="carte" data-lu={message.read || undefined}>
      <CardHead title={message.name} about={`Reçu le ${moment(message.receivedAt)}`}>
        {!message.read && <Chip icon="message">Non lu</Chip>}
        {subject && <Chip tone="ciel">{subject}</Chip>}
        {message.place && <Chip tone="sable">{PLACES[message.place]}</Chip>}
      </CardHead>
      <p className="contacts">
        <a href={`mailto:${encodeURIComponent(message.email)}`}>
          <Icon name="courriel" /> {message.email}
        </a>
        {message.phone && (
          <a href={`tel:${message.phone.replace(/[^\d+]/g, '')}`}>
            <Icon name="telephone" /> {message.phone}
          </a>
        )}
      </p>
      <p className="encart message-texte">{message.message}</p>
      <p className="actions">
        <a className="bouton petit" href={mailLink(message.email, `Votre message au cabinet de ${PRACTICE.fullName}`, `Bonjour ${firstName},\n\n\n\nBien à vous,\n${PRACTICE.fullName}`)} onClick={() => !message.read && void run('messages/lu', { read: true })}>
          <Icon name="courriel" /> Répondre
        </a>
        {known ? (
          <a className="bouton secondaire petit" href={`#patient/${known.id}`}>
            Ouvrir son dossier
          </a>
        ) : (
          <button type="button" className="bouton secondaire petit" onClick={() => open({ kind: 'patient', prefill: { firstName, lastName: rest.join(' '), email: message.email, phone: message.phone, goal: subject || '' } })}>
            <Icon name="nouveau" /> Créer un dossier
          </button>
        )}
        <button type="button" className="bouton secondaire petit" onClick={() => void run('messages/lu', { read: !message.read })}>
          {message.read ? 'Marquer comme non lu' : 'Marquer comme lu'}
        </button>
        <Sure
          label={
            <>
              <Icon name="corbeille" /> Supprimer
            </>
          }
          sure="Oui, supprimer"
          className="lien effacer"
          onSure={() => void run('messages/suppression', {})}
        />
      </p>
      {problem && <p className="erreur" role="alert">{problem}</p>}
    </article>
  );
}
