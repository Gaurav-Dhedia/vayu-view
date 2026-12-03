import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plane, Clock, XCircle, Plus } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const FlightsPage = () => {
  const { selectedAirportId } = useOperations();
  const [flights, setFlights] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');

  const loadFlights = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedAirportId) params.set('airportId', selectedAirportId);
    if (statusFilter) params.set('status', statusFilter);
    const res = await api.get(`/flights?${params.toString()}`);
    setFlights(res.data.data || []);
  }, [selectedAirportId, statusFilter]);

  useEffect(() => {
    loadFlights();
  }, [loadFlights]);

  const handleStatusTransition = async (id, status) => {
    await api.patch(`/flights/${id}/status`, { status });
    loadFlights();
  };

  const handleDelay = async (id) => {
    const mins = prompt('Enter delay duration in minutes:', '30');
    if (!mins) return;
    await api.post(`/flights/${id}/delay`, {
      delayMinutes: Number(mins),
      delayReason: 'ATC Flow Control / Late Inbound Aircraft',
    });
    loadFlights();
  };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this flight and release all reserved runways, gates, and aircraft?')) return;
    await api.delete(`/flights/${id}`, { data: { reason: 'Operational Cancellation' } });
    loadFlights();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Plane className="w-5 h-5 text-sky-400" />
            <span>Flight Operations Control</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            REAL-TIME FLIGHT LIFECYCLE, DELAY PROPAGATION & RESOURCE RELEASE
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          >
            <option value="">ALL STATUSES</option>
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="BOARDING">BOARDING</option>
            <option value="DEPARTED">DEPARTED</option>
            <option value="IN_FLIGHT">IN_FLIGHT</option>
            <option value="DELAYED">DELAYED</option>
            <option value="ARRIVED">ARRIVED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <Link
            to="/scheduler"
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Flight</span>
          </Link>
        </div>
      </div>

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2D4A] text-[10px] font-mono text-slate-400 bg-[#0B1221]">
              <th className="py-3 px-4">FLIGHT</th>
              <th className="py-3 px-4">ROUTE</th>
              <th className="py-3 px-4">AIRCRAFT</th>
              <th className="py-3 px-4">STD / ETD (UTC)</th>
              <th className="py-3 px-4">STA / ETA (UTC)</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">CONTROLS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2D4A]/60 text-xs">
            {flights.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 font-mono">
                  No flights match the current filter.
                </td>
              </tr>
            ) : (
              flights.map((f) => (
                <tr key={f._id} className="hover:bg-[#131F36]/70">
                  <td className="py-3 px-4">
                    <div className="font-mono font-bold text-sky-300">{f.flightNumber}</div>
                    <div className="text-[10px] text-slate-500">{f.airlineId?.name}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-white">
                    {f.originAirportId?.iataCode} → {f.destinationAirportId?.iataCode}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {f.aircraftId?.registrationNumber}{' '}
                    <span className="text-slate-500">({f.aircraftId?.aircraftType})</span>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums">
                    <div className="text-slate-200">
                      {new Date(f.schedule.scheduledDeparture).toISOString().slice(11, 16)}Z
                    </div>
                    {f.delayMinutes > 0 && (
                      <div className="text-[10px] text-amber-400">
                        ETD {new Date(f.schedule.estimatedDeparture).toISOString().slice(11, 16)}Z (+{f.delayMinutes}m)
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-200">
                    {new Date(f.schedule.estimatedArrival).toISOString().slice(11, 16)}Z
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={f.status} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      {!['ARRIVED', 'CANCELLED'].includes(f.status) && (
                        <>
                          <select
                            value={f.status}
                            onChange={(e) => handleStatusTransition(f._id, e.target.value)}
                            className="bg-[#131F36] border border-[#1E2D4A] rounded px-2 py-1 text-[11px] font-mono text-slate-200"
                          >
                            <option value="SCHEDULED">SCHEDULED</option>
                            <option value="BOARDING">BOARDING</option>
                            <option value="READY_FOR_DEPARTURE">READY</option>
                            <option value="DEPARTED">DEPARTED</option>
                            <option value="IN_FLIGHT">IN_FLIGHT</option>
                            <option value="ARRIVED">ARRIVED</option>
                          </select>
                          <button
                            onClick={() => handleDelay(f._id)}
                            title="Record Delay"
                            className="p-1.5 rounded bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
                          >
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleCancel(f._id)}
                            title="Cancel Flight"
                            className="p-1.5 rounded bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};