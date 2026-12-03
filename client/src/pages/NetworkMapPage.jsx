import { useState, useEffect } from 'react';
import { Map as MapIcon, Radio } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/client';

export const NetworkMapPage = () => {
  const [mapData, setMapData] = useState({ airports: [], flights: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/intelligence/network-map')
      .then((res) => {
        setMapData(res.data.data || { airports: [], flights: [] });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to fetch network telemetry');
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MapIcon className="w-5 h-5 text-sky-400" />
            <span>Network Airspace & Simulated Flight Telemetry</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            AERODROME NODES, GREAT-CIRCLE CORRIDORS & INTERPOLATED FLIGHT POSITIONS
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono inline-flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5" />
          <span>SIMULATED TELEMETRY FEED (ADS-B MODEL)</span>
        </span>
      </div>

      {error && (
        <div className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-hidden h-[520px]">
        <MapContainer center={[21.5, 78.5]} zoom={5} className="h-full w-full z-0">
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="brightness-75 invert contrast-125 hue-rotate-180"
          />

          {/* Airport Hub Markers (GeoJSON stores [lng, lat], Leaflet uses [lat, lng]) */}
          {(mapData.airports || []).map((ap) => {
            const coords = ap.location?.coordinates;
            if (!coords || coords.length < 2) return null;
            const [lng, lat] = coords;
            return (
              <CircleMarker
                key={ap._id}
                center={[lat, lng]}
                radius={10}
                pathOptions={{ color: '#38BDF8', fillColor: '#0EA5E9', fillOpacity: 0.9 }}
              >
                <Popup>
                  <div className="text-xs font-mono text-slate-900 space-y-0.5">
                    <div>
                      <strong>{ap.iataCode}</strong> ({ap.icaoCode}) — {ap.name}
                    </div>
                    <div>Status: {ap.operationalStatus}</div>
                    <div>
                      Runways: {ap.metrics?.availableRunways}/{ap.metrics?.totalRunways} · Active Deps:{' '}
                      {ap.metrics?.activeDepartures || 0}
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {/* Active Flight Corridors & Simulated Aircraft Positions */}
          {(mapData.flights || []).map((fl) => {
            const orig = fl.origin?.coordinates;
            const dest = fl.destination?.coordinates;
            const sim = fl.simulatedPosition;
            const hasRoute = orig?.length === 2 && dest?.length === 2;

            return (
              <div key={fl.flightId}>
                {hasRoute && (
                  <Polyline
                    positions={[
                      [orig[1], orig[0]],
                      [dest[1], dest[0]],
                    ]}
                    pathOptions={{ color: '#38BDF8', weight: 2, dashArray: '6, 6', opacity: 0.7 }}
                  />
                )}
                {sim && typeof sim.latitude === 'number' && typeof sim.longitude === 'number' && (
                  <CircleMarker
                    center={[sim.latitude, sim.longitude]}
                    radius={6}
                    pathOptions={{ color: '#F59E0B', fillColor: '#FBBF24', fillOpacity: 0.95 }}
                  >
                    <Popup>
                      <div className="text-xs font-mono text-slate-900 space-y-0.5">
                        <div>
                          <strong>{fl.flightNumber}</strong> ({fl.origin?.iataCode} → {fl.destination?.iataCode})
                        </div>
                        <div>Aircraft: {fl.aircraft} ({fl.aircraftType})</div>
                        <div>
                          Phase: {fl.derivedPhase} · Progress: {fl.progressPct}%
                        </div>
                        <div>
                          Alt: {sim.altitudeFt} ft · GS: {sim.groundSpeedKts} kts
                        </div>
                        <em>Simulated Telemetry</em>
                      </div>
                    </Popup>
                  </CircleMarker>
                )}
              </div>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};