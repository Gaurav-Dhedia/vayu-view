import { useState, useEffect } from 'react';
import { FlaskConical, AlertTriangle } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const SimulatorPage = () => {
  const { airports } = useOperations();
  const [runways, setRunways] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [scenarioType, setScenarioType] = useState('RUNWAY_CLOSURE');
  const [targetId, setTargetId] = useState('');
  const [delayMinutes, setDelayMinutes] = useState(90);
  const [simResult, setSimResult] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/infrastructure/runways'), api.get('/aircraft')]).then(([rRes, aRes]) => {
      setRunways(rRes.data.data || []);
      setFleet(aRes.data.data || []);
      setTargetId(rRes.data.data?.[0]?._id || '');
    });
  }, []);

  const runSimulation = async (e) => {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + Number(delayMinutes) * 60000);
    const res = await api.post('/intelligence/simulate-disruption', {
      scenarioType,
      airportId: airports[0]?._id,
      targetResourceId: targetId || runways[0]?._id || fleet[0]?._id,
      windowStart: now.toISOString(),
      windowEnd: end.toISOString(),
      delayMinutes: Number(delayMinutes),
    });
    setSimResult(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-amber-400" />
          <span>Non-Destructive "What-If" Disruption Simulator</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          MODEL CASCADING IMPACTS IN MEMORY WITHOUT ALTERING LIVE PRODUCTION RECORDS
        </p>
      </div>

      <form
        onSubmit={runSimulation}
        className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs"
      >
        <div>
          <label className="text-slate-400 font-mono block mb-1">DISRUPTION SCENARIO</label>
          <select
            value={scenarioType}
            onChange={(e) => setScenarioType(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            <option value="RUNWAY_CLOSURE">RUNWAY CLOSURE (WEATHER / FOD)</option>
            <option value="AIRCRAFT_GROUNDED">AIRCRAFT AOG GROUNDING</option>
          </select>
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">AFFECTED ASSET</label>
          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            {scenarioType === 'RUNWAY_CLOSURE'
              ? runways.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.airportId?.iataCode} — RWY {r.designation}
                  </option>
                ))
              : fleet.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.registrationNumber} ({a.aircraftType})
                  </option>
                ))}
          </select>
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">DURATION / IMPACT (MIN)</label>
          <input
            type="number"
            value={delayMinutes}
            onChange={(e) => setDelayMinutes(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold"
          >
            Run Simulation
          </button>
        </div>
      </form>

      {simResult && (
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-white text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Simulation Impact Report ({simResult.affectedFlightsCount || 0} Flights Impacted)</span>
            </h2>
            <span className="text-[11px] font-mono text-emerald-400">READ-ONLY SANDBOX · ZERO DB MUTATIONS</span>
          </div>

          {(simResult.impactedFlights || []).length === 0 ? (
            <p className="text-xs font-mono text-slate-400">
              Zero scheduled flights fall inside this simulated disruption window.
            </p>
          ) : (
            <div className="space-y-2">
              {simResult.impactedFlights.map((f, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#131F36] border border-[#1E2D4A] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-sky-300">{f.flightNumber}</span>
                    <span className="ml-3 text-slate-300">{f.impactReason}</span>
                  </div>
                  <StatusBadge status="DELAYED" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};