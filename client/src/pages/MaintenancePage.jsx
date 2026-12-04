import { useState, useEffect, useCallback } from "react";
import { Wrench, Plus, X, CheckCircle2 } from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const MaintenancePage = () => {
  const { airports, selectedAirportId, refreshGlobalState } = useOperations();
  const [records, setRecords] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [runways, setRunways] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    targetType: "RUNWAY",
    targetId: "",
    airportId: "",
    maintenanceType: "CLOSURE",
    title: "Runway Rubber Removal & Lighting Check",
    startTime: `${today}T14:00`,
    endTime: `${today}T16:00`,
  });

  const loadData = useCallback(async () => {
    setError("");
    try {
      const query = selectedAirportId ? `?airportId=${selectedAirportId}` : "";
      const [mRes, fRes, rRes] = await Promise.all([
        api.get(`/maintenance${query}`),
        api.get("/aircraft"),
        api.get("/infrastructure/runways"),
      ]);
      const rwyList = rRes.data.data || [];
      const acList = fRes.data.data || [];
      setRecords(mRes.data.data || []);
      setFleet(acList);
      setRunways(rwyList);
      setForm((prev) => ({
        ...prev,
        targetId:
          prev.targetId ||
          (prev.targetType === "RUNWAY" ? rwyList[0]?._id : acList[0]?._id) ||
          "",
      }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load maintenance & closure records.",
      );
    }
  }, [selectedAirportId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTargetTypeChange = (nextType) => {
    const defaultId =
      nextType === "RUNWAY" ? runways[0]?._id || "" : fleet[0]?._id || "";
    setForm({
      ...form,
      targetType: nextType,
      targetId: defaultId,
      maintenanceType: nextType === "RUNWAY" ? "CLOSURE" : "ROUTINE",
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const targetId =
        form.targetId ||
        (form.targetType === "RUNWAY" ? runways[0]?._id : fleet[0]?._id);
      const selectedRunway = runways.find(
        (r) => String(r._id) === String(targetId),
      );
      const airportId =
        (form.targetType === "RUNWAY" && selectedRunway?.airportId?._id) ||
        form.airportId ||
        selectedAirportId ||
        airports[0]?._id;

      await api.post("/maintenance", {
        targetType: form.targetType,
        targetId,
        airportId,
        maintenanceType: form.maintenanceType,
        title: form.title,
        startTime: new Date(`${form.startTime}:00.000Z`).toISOString(),
        endTime: new Date(`${form.endTime}:00.000Z`).toISOString(),
      });
      setModalOpen(false);
      await loadData();
      await refreshGlobalState();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message ||
          "Failed to schedule maintenance block.";
      setError(msg);
    }
  };

  const handleComplete = async (id) => {
    setError("");
    try {
      await api.patch(`/maintenance/${id}/status`, { status: "COMPLETED" });
      await loadData();
      await refreshGlobalState();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to release maintenance block.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" />
            <span>Maintenance & Infrastructure Closures</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            SCHEDULED BLOCKS AUTOMATICALLY LOCK RUNWAYS & AIRCRAFT ON THE GANTT
            TIMELINE
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Block</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono">
          {error}
        </div>
      )}

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2D4A] text-[10px] font-mono text-slate-400 bg-[#0B1221]">
              <th className="py-3 px-4">TITLE</th>
              <th className="py-3 px-4">TARGET</th>
              <th className="py-3 px-4">TYPE</th>
              <th className="py-3 px-4">WINDOW (UTC)</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2D4A]/60 text-xs">
            {records.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-10 text-center text-slate-500 font-mono"
                >
                  No maintenance or closure blocks scheduled.
                </td>
              </tr>
            ) : (
              records.map((m) => (
                <tr key={m._id} className="hover:bg-[#131F36]/70">
                  <td className="py-3 px-4 font-semibold text-white">
                    {m.title}
                  </td>
                  <td className="py-3 px-4 font-mono text-sky-400">
                    {m.targetType}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {m.maintenanceType}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                    {new Date(m.startTime).toISOString().slice(11, 16)}Z –{" "}
                    {new Date(m.endTime).toISOString().slice(11, 16)}Z
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    {m.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleComplete(m._id)}
                        className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[11px] inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Release Block</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2D4A] pb-3">
              <h3 className="font-bold text-white">
                Schedule Maintenance / Closure
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  RESOURCE TYPE
                </label>
                <select
                  value={form.targetType}
                  onChange={(e) => handleTargetTypeChange(e.target.value)}
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  <option value="RUNWAY">RUNWAY</option>
                  <option value="AIRCRAFT">AIRCRAFT</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  SELECT TARGET
                </label>
                <select
                  value={form.targetId}
                  onChange={(e) =>
                    setForm({ ...form, targetId: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  {form.targetType === "RUNWAY"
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
                  TITLE
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    START (UTC)
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    END (UTC)
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded bg-[#131F36]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-amber-500 text-slate-950 font-semibold"
                >
                  Lock Window
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
