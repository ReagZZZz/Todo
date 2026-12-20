import { useEffect, useState } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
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
        <Pin background="#354A3A" borderColor="#253629" glyphColor="#FAF7F2" scale={1.1} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div style={{ padding: '4px 2px', color: '#22201D' }}>
            <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: 3 }}>
              {PRACTICE.fullName}
            </strong>
            <span style={{ display: 'block', fontSize: '0.84rem', color: '#54514B' }}>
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
        'La carte Google Maps n’a pas pu se charger. Vérifiez votre clé API Client et les restrictions associées.'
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
          <span className="map-alert-badge">Plan du cabinet · {PRACTICE.district}</span>
          <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-soft)' }}>
            {authError ??
              'La carte interactive Google Maps s’affichera ici dès que votre clé Client sera renseignée dans VITE_GOOGLE_MAPS_API_KEY.'}
          </p>
          <p style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.18rem', color: 'var(--ink)' }}>
            {PRACTICE.streetAddress}, {PRACTICE.postalCode} {PRACTICE.city}
          </p>
          <div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
            >
              Ouvrir l’itinéraire sur Google Maps ↗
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
