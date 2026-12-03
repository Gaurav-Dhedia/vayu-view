import { useState, useEffect } from "react";
import { FlaskConical, AlertTriangle } from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const SimulatorPage = () => {
  const { airports, selectedAirportId } = useOperations();
  const [runways, setRunways] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [scenarioType, setScenarioType] = useState("RESOURCE_CLOSURE");
  const [resourceId, setResourceId] = useState("");
  const [startTime, setStartTime] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [simResult, setSimResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const [rRes, aRes] = await Promise.all([
          api.get("/infrastructure/runways"),
          api.get("/aircraft"),
        ]);
        const rwyList = rRes.data?.data || rRes.data || [];
        const acList = aRes.data?.data || aRes.data || [];
        setRunways(rwyList);
        setFleet(acList);
        if (rwyList.length > 0) {
          setResourceId(rwyList[0]._id);
        } else if (acList.length > 0) {
          setScenarioType("AIRCRAFT_GROUNDING");
          setResourceId(acList[0]._id);
        }
      } catch (err) {
        setError(
          "Failed to load runways/aircraft: " +
            (err.response?.data?.message || err.message),
        );
      }
    };
    fetchAssets();
  }, []);

  const handleScenarioChange = (nextScenario) => {
    setScenarioType(nextScenario);
    setSimResult(null);
    setError("");
    if (nextScenario === "RESOURCE_CLOSURE") {
      setResourceId(runways[0]?._id || "");
    } else {
      setResourceId(fleet[0]?._id || "");
    }
  };

  const runSimulation = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const start = new Date(`${startTime}:00.000Z`);
      const end = new Date(start.getTime() + Number(durationMinutes) * 60000);

      const selectedRunway = runways.find(
        (r) => String(r._id) === String(resourceId),
      );
      const resolvedAirportId =
        scenarioType === "RESOURCE_CLOSURE" && selectedRunway?.airportId?._id
          ? selectedRunway.airportId._id
          : selectedAirportId || airports[0]?._id;

      const res = await api.post("/intelligence/simulate-disruption", {
        scenarioType,
        airportId: resolvedAirportId,
        resourceType:
          scenarioType === "RESOURCE_CLOSURE" ? "RUNWAY" : "AIRCRAFT",
        resourceId: resourceId || undefined,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        delayMinutes: Number(durationMinutes),
      });
      setSimResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Simulation request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-amber-400" />
          <span>Non-Destructive "What-If" Disruption Simulator</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          MODEL CASCADING IMPACTS IN MEMORY WITHOUT ALTERING LIVE PRODUCTION
          RECORDS
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono">
          {error}
        </div>
      )}

      <form
        onSubmit={runSimulation}
        className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-4 text-xs"
      >
        <div>
          <label className="text-slate-400 font-mono block mb-1">
            DISRUPTION SCENARIO
          </label>
          <select
            value={scenarioType}
            onChange={(e) => handleScenarioChange(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            <option value="RESOURCE_CLOSURE">RUNWAY CLOSURE</option>
            <option value="AIRCRAFT_GROUNDING">AIRCRAFT AOG GROUNDING</option>
          </select>
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">
            AFFECTED ASSET
          </label>
          <select
            value={resourceId}
            onChange={(e) => setResourceId(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          >
            {scenarioType === "RESOURCE_CLOSURE"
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
          <label className="text-slate-400 font-mono block mb-1">
            WINDOW START (UTC)
          </label>
          <input
            type="datetime-local"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          />
        </div>
        <div>
          <label className="text-slate-400 font-mono block mb-1">
            DURATION (MIN)
          </label>
          <input
            type="number"
            min={5}
            max={720}
            required
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold"
          >
            {loading ? "Simulating..." : "Run Simulation"}
          </button>
        </div>
      </form>

      {simResult && (
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-semibold text-white text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>
                Simulation Impact Report (
                {simResult.impactMetrics?.affectedFlightsCount || 0} Flights
                Impacted · Total Delay:{" "}
                {simResult.impactMetrics?.totalProjectedDelayMinutes || 0} min)
              </span>
            </h2>
            <span className="text-[11px] font-mono text-emerald-400">
              {simResult.simulationMode}
            </span>
          </div>

          {simResult.impactMetrics?.availableAlternateResources?.length > 0 && (
            <div className="text-xs font-mono text-sky-300 bg-sky-500/10 border border-sky-500/30 px-3 py-2 rounded-lg">
              Available Alternate Resources:{" "}
              {simResult.impactMetrics.availableAlternateResources
                .map((r) => r.label)
                .join(", ")}
            </div>
          )}

          {(simResult.affectedFlights || []).length === 0 ? (
            <p className="text-xs font-mono text-slate-400">
              Zero scheduled flights fall inside this simulated disruption
              window. Try setting Window Start to match a scheduled flight on
              the Gantt timeline.
            </p>
          ) : (
            <div className="space-y-2">
              {simResult.affectedFlights.map((f, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[#131F36] border border-[#1E2D4A] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-sky-300">
                      {f.flightNumber}
                    </span>
                    <span className="ml-2 font-mono text-slate-400">
                      ({f.route} · {f.aircraft})
                    </span>
                    <div className="text-slate-300 mt-0.5">
                      {f.recommendedAction}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-amber-300">
                      +{f.estimatedDelayMinutes}m
                    </span>
                    <StatusBadge status="DELAYED" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
