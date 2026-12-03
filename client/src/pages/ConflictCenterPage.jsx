import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Eye } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const ConflictCenterPage = () => {
  const { selectedAirportId, refreshGlobalState } = useOperations();
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [conflicts, setConflicts] = useState([]);

  const loadConflicts = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (selectedAirportId) params.set('airportId', selectedAirportId);
    const res = await api.get(`/operations/conflicts?${params.toString()}`);
    setConflicts(res.data.data || []);
  }, [statusFilter, selectedAirportId]);

  useEffect(() => {
    loadConflicts();
  }, [loadConflicts]);

  const handleAcknowledge = async (id) => {
    await api.patch(`/operations/conflicts/${id}/acknowledge`);
    await loadConflicts();
    await refreshGlobalState();
  };

  const handleResolve = async (id) => {
    const resolutionNotes = prompt('Enter resolution action taken:', 'Reassigned to alternate resource slot');
    if (!resolutionNotes) return;
    await api.patch(`/operations/conflicts/${id}/resolve`, { resolutionNotes });
    await loadConflicts();
    await refreshGlobalState();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            <span>Operational Conflict Center</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            TRIAGE & RESOLVE RUNWAY, GATE, STAND & AIRCRAFT INTERVAL COLLISIONS
          </p>
        </div>

        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg p-1 flex text-xs font-mono">
          {['OPEN', 'ACKNOWLEDGED', 'RESOLVED', ''].map((st) => (
            <button
              key={st || 'ALL'}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded ${
                statusFilter === st ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              {st || 'ALL'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {conflicts.length === 0 ? (
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-10 text-center text-xs font-mono text-slate-400">
            No conflicts found in the {statusFilter || 'ALL'} queue.
          </div>
        ) : (
          conflicts.map((c) => (
            <div
              key={c._id}
              className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-sm text-rose-300">{c.conflictType}</span>
                  <StatusBadge status={c.severity} />
                  <StatusBadge status={c.status} />
                  <span className="text-[11px] font-mono text-slate-500">
                    {new Date(c.createdAt).toISOString().replace('T', ' ').slice(0, 16)} UTC
                  </span>
                </div>
                <p className="text-sm text-slate-200">{c.description}</p>
                {c.resolutionNotes && (
                  <p className="text-xs font-mono text-emerald-400">Resolution: {c.resolutionNotes}</p>
                )}
              </div>

              {c.status !== 'RESOLVED' && (
                <div className="flex items-center gap-2 shrink-0">
                  {c.status === 'OPEN' && (
                    <button
                      onClick={() => handleAcknowledge(c._id)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-mono flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Acknowledge</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleResolve(c._id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Resolved</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};