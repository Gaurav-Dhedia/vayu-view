import { useState, useEffect } from 'react';
import { Map as MapIcon, Radio } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';

export const NetworkMapPage = () => {
  const { airports } = useOperations();
  const [mapData, setMapData] = useState({ airports: [], flights: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/intelligence/network-map')
      .then((res) => {
        setMapData(res.data.data || { airports: [], flights: [] });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Using local airport coordinates fallback.');
        // Fallback to airports already loaded in OperationsContext
        const fallbackAirports = (airports || []).map((a) => ({
          _id: a._id,
          iataCode: a.iataCode,
          name: a.name,
          operationalStatus: a.operationalStatus,
          latitude: a.location?.coordinates?.[1] ?? 19.0896,
          longitude: a.location?.coordinates?.[0] ?? 72.8656,
        }));
        setMapData({ airports: fallbackAirports, flights: [] });
      });
  }, [airports]);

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
        <div className="text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-2 rounded-lg">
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

          {(mapData.airports || []).map((ap) => (
            <CircleMarker
              key={ap._id}
              center={[ap.latitude, ap.longitude]}
              radius={9}
              pathOptions={{ color: '#38BDF8', fillColor: '#0EA5E9', fillOpacity: 0.85 }}
            >
              <Popup>
                <div className="text-xs font-mono text-slate-900">
                  <strong>{ap.iataCode}</strong> — {ap.name}
                  <br />
                  Status: {ap.operationalStatus}
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {(mapData.flights || []).map((fl) => (
            <div key={fl.flightId}>
              {fl.originCoords && fl.destinationCoords && (
                <Polyline
                  positions={[fl.originCoords, fl.destinationCoords]}
                  pathOptions={{ color: '#38BDF8', weight: 1.5, dashArray: '5, 6', opacity: 0.6 }}
                />
              )}
              {fl.currentPosition && (
                <CircleMarker
                  center={[fl.currentPosition.latitude, fl.currentPosition.longitude]}
                  radius={6}
                  pathOptions={{ color: '#F59E0B', fillColor: '#FBBF24', fillOpacity: 0.95 }}
                >
                  <Popup>
                    <div className="text-xs font-mono text-slate-900">
                      <strong>{fl.flightNumber}</strong> ({fl.originIata} → {fl.destinationIata})
                      <br />
                      Status: {fl.status} · Progress: {fl.progressPercent}%
                    </div>
                  </Popup>
                </CircleMarker>
              )}
            </div>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};