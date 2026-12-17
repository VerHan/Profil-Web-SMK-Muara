/* ============================================================
   SchoolLocationMap.jsx — Peta Lokasi Resmi SMK Muhammadiyah 04 Bangsri
   Menggunakan @vis.gl/react-google-maps dengan AdvancedMarker + Pin
   sesuai titik lokasi resmi https://maps.app.goo.gl/1Kak9qdZYDCnPBG68
   ============================================================ */

import { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { SCHOOL_INFO } from '../../config/constants';

export const SCHOOL_GMAPS_URL = 'https://maps.app.goo.gl/1Kak9qdZYDCnPBG68';

const SCHOOL_LOCATION = {
  lat: -6.5191942,
  lng: 110.7782422,
};

function CampusMarker() {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={SCHOOL_LOCATION}
        title={SCHOOL_INFO.name}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin
          background="#1D4ED8"
          borderColor="#1E3A8A"
          glyphColor="#FFFFFF"
          scale={1.15}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div style={{ padding: '2px 4px', maxWidth: '230px', color: '#0F172A' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '4px' }}>
              {SCHOOL_INFO.name}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45, marginBottom: '8px' }}>
              {SCHOOL_INFO.address}
            </div>
            <a
              href={SCHOOL_GMAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-block',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#1D4ED8',
                textDecoration: 'underline',
              }}
            >
              Petunjuk Arah di Google Maps
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function SchoolLocationMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div
        style={{
          height: '400px',
          width: '100%',
          background: '#EFF6FF',
          border: '1px solid #DBEAFE',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          textAlign: 'center',
          gap: '12px',
        }}
      >
        <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0F172A' }}>
          {SCHOOL_INFO.name}
        </div>
        <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', maxWidth: '380px', lineHeight: 1.6 }}>
          {SCHOOL_INFO.address}
        </p>
        <a
          href={SCHOOL_GMAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hero-cta-primary"
          style={{ textDecoration: 'none', minHeight: '44px' }}
        >
          Buka Lokasi di Google Maps
        </a>
      </div>
    );
  }

  return (
    <div
      style={{
        height: '420px',
        width: '100%',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '1px solid #DBEAFE',
        background: '#EFF6FF',
      }}
    >
      <APIProvider apiKey={apiKey} libraries={['marker']} language="id" region="ID">
        <GoogleMap
          style={{ width: '100%', height: '100%' }}
          mapId="DEMO_MAP_ID"
          defaultCenter={SCHOOL_LOCATION}
          defaultZoom={16}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        >
          <CampusMarker />
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
