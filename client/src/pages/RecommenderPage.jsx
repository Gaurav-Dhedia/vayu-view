import { useState } from 'react';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';

export const RecommenderPage = () => {
  const { airports } = useOperations();
  const [originAirportId, setOriginAirportId] = useState('');
  const [destinationAirportId, setDestinationAirportId] = useState('');
  const [scheduledDeparture, setScheduledDeparture] = useState(
    () => `${new Date().toISOString().slice(0, 10)}T11:00`
  );
  const [durationMinutes, setDurationMinutes] = useState(125);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRecommend = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/intelligence/recommend', {
        originAirportId: originAirportId || airports[0]?._id,
        destinationAirportId: destinationAirportId || airports[1]?._id,
        scheduledDeparture: new Date(`${scheduledDeparture}:00.000Z`).toISOString(),
        plannedDurationMinutes: Number(durationMinutes),
      });
      setResult(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <span>Intelligent Resource Allocation Advisor</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          RULE-BASED ENGINE EVALUATING AIRCRAFT RANGE, WAKE CATEGORY & CONFLICT-FREE SLOTS
        </p>
      </div>

      <form
        onSubmit={handleRecommend}
        className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-4 text-xs"
      >
        <div>
          <label className="text-slate-400 font-mono block mb-1">ORIGIN</label>
          <select
            value={originAirportId || airports[0]?._id || ''}
            onChange={(e) => setOriginAirportId(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            {airports.map((a) => (
              <option key={a._id} value={a._id}>
                {a.iataCode} — {a.city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">DESTINATION</label>
          <select
            value={destinationAirportId || airports[1]?._id || ''}
            onChange={(e) => setDestinationAirportId(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            {airports.map((a) => (
              <option key={a._id} value={a._id}>
                {a.iataCode} — {a.city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">DEPARTURE (UTC)</label>
          <input
            type="datetime-local"
            value={scheduledDeparture}
            onChange={(e) => setScheduledDeparture(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          />
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">BLOCK TIME (MIN)</label>
          <input
            type="number"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold"
          >
            {loading ? 'Analyzing...' : 'Find Optimal Package'}
          </button>
        </div>
      </form>

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 space-y-2">
            <h3 className="text-xs font-mono font-bold text-sky-400">ELIGIBLE AIRCRAFT ({result.candidateAircraft?.length || 0})</h3>
            {(result.candidateAircraft || []).map((a) => (
              <div key={a._id} className="p-2.5 rounded bg-[#131F36] text-xs font-mono flex items-center justify-between">
                <span className="text-white font-bold">{a.registrationNumber}</span>
                <span className="text-slate-400">{a.aircraftType} · {a.category}</span>
              </div>
            ))}
          </div>
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 space-y-2">
            <h3 className="text-xs font-mono font-bold text-emerald-400">
              CLEAR RUNWAYS ({(result.departureRunways?.length || 0) + (result.arrivalRunways?.length || 0)})
            </h3>
            {[...(result.departureRunways || []), ...(result.arrivalRunways || [])].map((r, i) => (
              <div key={i} className="p-2.5 rounded bg-[#131F36] text-xs font-mono flex items-center justify-between">
                <span className="text-white font-bold">RWY {r.designation}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
            ))}
          </div>
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 space-y-2">
            <h3 className="text-xs font-mono font-bold text-cyan-400">
              CLEAR GATES & STANDS ({(result.departureGates?.length || 0) + (result.arrivalGates?.length || 0)})
            </h3>
            {[...(result.departureGates || []), ...(result.arrivalGates || [])].map((g, i) => (
              <div key={i} className="p-2.5 rounded bg-[#131F36] text-xs font-mono flex items-center justify-between">
                <span className="text-white font-bold">Gate {g.gateNumber}</span>
                <span className="text-slate-400">{g.terminal}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};