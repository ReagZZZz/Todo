import { useEffect } from 'react';
import { X } from 'lucide-react';
import { PRACTICE } from '../data/practice';

export type LegalTab = 'mentions' | 'confidentialite' | 'cookies' | null;

interface LegalModalProps {
  activeTab: LegalTab;
  onClose: () => void;
  cookieChoice: 'all' | 'essential' | null;
  onSaveCookieChoice: (choice: 'all' | 'essential') => void;
}

export function LegalModal({
  activeTab,
  onClose,
  cookieChoice,
  onSaveCookieChoice,
}: LegalModalProps) {
  useEffect(() => {
    if (!activeTab) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              Conformité légale française
            </span>
            <h2 id="legal-modal-title" style={{ fontSize: '1.6rem' }}>
              {activeTab === 'mentions' && 'Mentions légales'}
              {activeTab === 'confidentialite' && 'Politique de confidentialité (RGPD)'}
              {activeTab === 'cookies' && 'Gestion des cookies'}
            </h2>
          </div>
          <button type="button" className="modal-close" aria-label="Fermer la fenêtre" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {activeTab === 'mentions' && (
          <div style={{ display: 'grid', gap: 14, fontSize: '0.93rem', color: 'var(--ink-secondary)' }}>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Éditrice du site &amp; Praticienne</strong>
              <p style={{ margin: '4px 0 0' }}>
                {PRACTICE.fullName}, {PRACTICE.title} exerçant en libéral (Entreprise Individuelle).
                <br />
                Numéro RPPS (ex-ADELI) : <strong>{PRACTICE.rpps}</strong> — {PRACTICE.adeliNote}.
                <br />
                SIRET : {PRACTICE.siret} · Adresse du cabinet : {PRACTICE.streetAddress}, {PRACTICE.postalCode}{' '}
                {PRACTICE.city}.
                <br />
                Contact : {PRACTICE.email} · {PRACTICE.phoneDisplay}.
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Titre professionnel &amp; réglementation</strong>
              <p style={{ margin: '4px 0 0' }}>
                Le titre de diététicien est protégé par les articles L.4371-1 et suivants du Code de la santé
                publique. Les consultations de diététique ne se substituent pas à un suivi médical.
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Médiation de la consommation</strong>
              <p style={{ margin: '4px 0 0' }}>
                Conformément à l’article L.612-1 du Code de la consommation, en cas de litige non résolu à
                l’amiable, vous pouvez recourir gratuitement au médiateur de la consommation compétent (ex. CNPM
                Médiation Consommation — à compléter avec votre adhésion).
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Propriété intellectuelle</strong>
              <p style={{ margin: '4px 0 0' }}>
                L’ensemble des textes, fiches conseils, recettes et éléments graphiques présents sur ce site sont la
                propriété exclusive de {PRACTICE.fullName}. Toute reproduction sans autorisation préalable est
                interdite.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'confidentialite' && (
          <div style={{ display: 'grid', gap: 14, fontSize: '0.93rem', color: 'var(--ink-secondary)' }}>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Responsable du traitement</strong>
              <p style={{ margin: '4px 0 0' }}>
                {PRACTICE.fullName} — {PRACTICE.streetAddress}, {PRACTICE.postalCode} {PRACTICE.city} (
                {PRACTICE.email}).
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Finalité et base légale</strong>
              <p style={{ margin: '4px 0 0' }}>
                Les données recueillies via le formulaire de contact (nom, e-mail, téléphone, motif et message) sont
                traitées exclusivement sur la base de votre consentement (article 6.1.a du RGPD) afin de répondre à
                vos questions et d’organiser votre rendez-vous. Elles ne sont jamais cédées ni vendues à des tiers.
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Durée de conservation &amp; droits CNIL</strong>
              <p style={{ margin: '4px 0 0' }}>
                Les demandes de contact sans suite sont conservées au maximum 12 mois. Vous disposez des droits
                d’accès, de rectification, d’effacement, de limitation et de retrait de votre consentement en écrivant
                à {PRACTICE.email}, ainsi que du droit d’introduire une réclamation auprès de la CNIL (www.cnil.fr).
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>Cartographie Google Maps (EEE)</strong>
              <p style={{ margin: '4px 0 0' }}>
                La carte interactive d’accès au cabinet s’appuie sur Google Maps Platform. Son affichage est soumis
                aux{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_git_agentskills_v1"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Conditions d’utilisation supplémentaires de Google Maps
                </a>{' '}
                et à la{' '}
                <a
                  href="https://policies.google.com/privacy?utm_campaign=gmp_git_agentskills_v1"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Politique de confidentialité de Google
                </a>
                . Aucune donnée de santé n’est transmise à ce service.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'cookies' && (
          <div style={{ display: 'grid', gap: 16, fontSize: '0.93rem', color: 'var(--ink-secondary)' }}>
            <p style={{ margin: 0 }}>
              Ce site privilégie la sobriété numérique et le respect de votre vie privée :{' '}
              <strong style={{ color: 'var(--ink-primary)' }}>aucun cookie publicitaire ni traceur marketing</strong>{' '}
              n’est déposé.
            </p>
            <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-linen)', border: '1px solid var(--border-subtle)' }}>
              <strong style={{ color: 'var(--ink-primary)' }}>Cookies strictement nécessaires (toujours actifs)</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
                Mémorisation de votre choix de confidentialité et bon fonctionnement de la navigation.
              </p>
            </div>
            <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-linen)', border: '1px solid var(--border-subtle)' }}>
              <strong style={{ color: 'var(--ink-primary)' }}>Services tiers (carte interactive)</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
                Affichage du plan d’accès Google Maps Platform (soumis aux règles de confidentialité de Google).
              </p>
            </div>
            <p style={{ margin: 0, fontSize: '0.86rem' }}>
              Préférence actuelle :{' '}
              <strong style={{ color: 'var(--sage-deep)' }}>
                {cookieChoice === 'all'
                  ? 'Essentiels + services tiers autorisés'
                  : cookieChoice === 'essential'
                  ? 'Cookies essentiels uniquement'
                  : 'Non définie'}
              </strong>
            </p>
            <div className="cookie-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onSaveCookieChoice('all');
                  onClose();
                }}
              >
                Tout accepter
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onSaveCookieChoice('essential');
                  onClose();
                }}
              >
                Essentiels uniquement
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
