import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, CheckSquare } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const TurnaroundsPage = () => {
  const { selectedAirportId } = useOperations();
  const [turnarounds, setTurnarounds] = useState([]);

  const loadTurnarounds = useCallback(async () => {
    const query = selectedAirportId ? `?airportId=${selectedAirportId}` : '';
    const res = await api.get(`/turnarounds${query}`);
    setTurnarounds(res.data.data || []);
  }, [selectedAirportId]);

  useEffect(() => {
    loadTurnarounds();
  }, [loadTurnarounds]);

  const toggleMilestone = async (turnaroundId, code, currentStatus) => {
    const nextStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    await api.patch(`/turnarounds/${turnaroundId}/milestones`, {
      code,
      status: nextStatus,
    });
    loadTurnarounds();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-sky-400" />
          <span>Ground Turnaround Operations</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          12-MILESTONE RAMP WORKFLOW · REFUELLING, BAGGAGE, CATERING & OUTBOUND DELAY RISK
        </p>
      </div>

      {turnarounds.length === 0 ? (
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-10 text-center text-xs font-mono text-slate-400">
          No active turnaround records yet. Turnarounds are automatically generated when flights are scheduled.
        </div>
      ) : (
        <div className="space-y-4">
          {turnarounds.map((t) => {
            const completed = (t.milestones || []).filter((m) => m.status === 'COMPLETED').length;
            const total = (t.milestones || []).length || 12;
            const pct = Math.round((completed / total) * 100);

            return (
              <div key={t._id} className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-sky-300 text-sm">
                        Inbound: {t.inboundFlightId?.flightNumber || 'N/A'}
                      </span>
                      <span className="text-slate-500">→</span>
                      <span className="font-mono font-bold text-white text-sm">
                        Outbound: {t.outboundFlightId?.flightNumber || 'Unlinked'}
                      </span>
                      <StatusBadge status={t.status} />
                      {(t.departureAtRisk || t.delayRisk) && <StatusBadge status="CRITICAL" />}
                    </div>
                    <p className="text-xs font-mono text-slate-400 mt-1">
                      Airport: {t.airportId?.iataCode} · Aircraft: {t.aircraftId?.registrationNumber} · Progress:{' '}
                      {completed}/{total} ({pct}%)
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 bg-[#070D19] rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
                </div>

                {/* Milestone Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {(t.milestones || []).map((m) => {
                    const done = m.status === 'COMPLETED';
                    return (
                      <button
                        key={m.code}
                        onClick={() => toggleMilestone(t._id, m.code, m.status)}
                        className={`p-2 rounded-lg border text-left text-[11px] font-mono transition-colors ${
                          done
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                            : 'bg-[#131F36] border-[#1E2D4A] text-slate-400 hover:border-sky-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate font-semibold">{m.code.replace(/_/g, ' ')}</span>
                          <CheckSquare className={`w-3.5 h-3.5 shrink-0 ${done ? 'text-emerald-400' : 'text-slate-600'}`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};