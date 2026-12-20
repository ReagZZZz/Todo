import { useEffect, useState } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { AlertCircle, ExternalLink, MapPin } from 'lucide-react';
import { PRACTICE } from '../data/practice';

function CabinetMarkerWithInfo() {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={PRACTICE.coordinates}
        title={`Cabinet de ${PRACTICE.fullName} — ${PRACTICE.district}`}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#334E3F" borderColor="#1F2B24" glyphColor="#F8F5F0" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={250}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div style={{ padding: '4px 2px', color: '#1F2421' }}>
            <strong style={{ display: 'block', fontSize: '0.95rem', marginBottom: 4 }}>
              Cabinet {PRACTICE.fullName}
            </strong>
            <span style={{ display: 'block', fontSize: '0.84rem', color: '#4E5852' }}>
              {PRACTICE.streetAddress}
              <br />
              {PRACTICE.postalCode} {PRACTICE.city}
            </span>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function CabinetMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const win = window as unknown as { gm_authFailure?: () => void };
    win.gm_authFailure = () => {
      setAuthError(
        'La carte interactive n’a pas pu s’authentifier auprès de Google Maps Platform. Vérifiez la restriction de votre clé API Client et l’activation de Maps JavaScript API.'
      );
    };
    return () => {
      delete win.gm_authFailure;
    };
  }, []);

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${PRACTICE.streetAddress}, ${PRACTICE.postalCode} ${PRACTICE.city}, France`
  )}`;

  if (!apiKey || authError) {
    return (
      <div className="map-container-box">
        <div className="map-alert-banner" role="alert">
          <span className="map-alert-badge">
            <AlertCircle size={18} aria-hidden="true" />
            Carte interactive Google Maps en attente de clé API
          </span>
          <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
            {authError ??
              'Pour afficher la carte interactive du cabinet, renseignez une clé Client restreinte dans VITE_GOOGLE_MAPS_API_KEY (fichier .env). Aucune donnée de localisation n’est simulée.'}
          </p>
          <div
            style={{
              padding: '14px 16px',
              background: '#ffffff',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.9rem',
            }}
          >
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--sage-deep)' }}>
              <MapPin size={16} aria-hidden="true" />
              {PRACTICE.streetAddress}, {PRACTICE.postalCode} {PRACTICE.city}
            </strong>
            <span style={{ display: 'block', marginTop: 4, color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
              Quartier Foch · Accès PMR de plain-pied · Métro A Foch (2 min)
            </span>
          </div>
          <div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              Ouvrir l’itinéraire sur Google Maps
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="map-container-box" aria-label={`Plan d'accès au cabinet de ${PRACTICE.fullName} à ${PRACTICE.district}`}>
      <div className="map-canvas-wrap">
        <APIProvider apiKey={apiKey} language="fr" region="FR">
          <Map
            defaultCenter={PRACTICE.coordinates}
            defaultZoom={15}
            mapId={mapId}
            internalUsageAttributionIds={['gmp_git_agentskills_v1']}
            gestureHandling="cooperative"
            style={{ width: '100%', height: '100%' }}
          >
            <CabinetMarkerWithInfo />
          </Map>
        </APIProvider>
      </div>
    </div>
  );
}
