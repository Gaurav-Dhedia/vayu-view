import { useState, useEffect, useCallback } from "react";
import { GitBranch, Plus, X } from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const RunwaysPage = () => {
  const { airports, selectedAirportId } = useOperations();
  const [runways, setRunways] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    airportId: "",
    designation: "09R/27L",
    lengthMeters: 4000,
    widthMeters: 45,
    surfaceType: "CONCRETE",
    ilsCapable: true,
    supportedCategories: ["LIGHT", "MEDIUM", "HEAVY", "SUPER"],
    bufferBeforeMinutes: 2,
    bufferAfterMinutes: 2,
  });

  const loadRunways = useCallback(async () => {
    setError("");
    try {
      const query = selectedAirportId ? `?airportId=${selectedAirportId}` : "";
      const res = await api.get(`/infrastructure/runways${query}`);
      setRunways(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load runways.");
    }
  }, [selectedAirportId]);

  useEffect(() => {
    loadRunways();
  }, [loadRunways]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    const targetAirportId =
      form.airportId || selectedAirportId || airports[0]?._id;
    const payload = {
      airportId: targetAirportId,
      designation: form.designation.toUpperCase().trim(),
      lengthMeters: Number(form.lengthMeters),
      widthMeters: Number(form.widthMeters),
      surfaceType: form.surfaceType,
      ilsCapable: Boolean(form.ilsCapable),
      supportedCategories: form.supportedCategories,
      bufferBeforeMinutes: Number(form.bufferBeforeMinutes),
      bufferAfterMinutes: Number(form.bufferAfterMinutes),
    };

    try {
      await api.post("/infrastructure/runways", payload);
      setModalOpen(false);
      await loadRunways();
    } catch (err) {
      if (err.response?.status === 404 && targetAirportId) {
        try {
          await api.post(
            `/infrastructure/airports/${targetAirportId}/runways`,
            payload,
          );
          setModalOpen(false);
          await loadRunways();
          return;
        } catch (nestedErr) {
          err = nestedErr;
        }
      }
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message || "Failed to create runway.";
      setError(msg);
    }
  };

  const handleStatusChange = async (id, status) => {
    setError("");
    try {
      await api.patch(`/infrastructure/runways/${id}`, { status });
      await loadRunways();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message || "Failed to update runway status.";
      setError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-sky-400" />
            <span>Runways & Movement Surfaces</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            CONFIGURE RUNWAY DIMENSIONS, ILS CAPABILITIES & SURFACE AVAILABILITY
          </p>
        </div>
        <button
          onClick={() => {
            setError("");
            setModalOpen(true);
          }}
          className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Runway</span>
        </button>
      </div>

      {error && !modalOpen && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono">
          {error}
        </div>
      )}

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2D4A] text-[10px] font-mono text-slate-400 bg-[#0B1221]">
              <th className="py-3 px-4">DESIGNATION</th>
              <th className="py-3 px-4">AIRPORT</th>
              <th className="py-3 px-4">DIMENSIONS</th>
              <th className="py-3 px-4">SURFACE / ILS</th>
              <th className="py-3 px-4">SUPPORTED WAKE</th>
              <th className="py-3 px-4">STATUS</th>
              <th className="py-3 px-4">SET STATE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2D4A]/60 text-xs">
            {runways.map((r) => (
              <tr key={r._id} className="hover:bg-[#131F36]/70">
                <td className="py-3 px-4 font-mono font-bold text-white">
                  {r.designation}
                </td>
                <td className="py-3 px-4 font-mono text-sky-400">
                  {r.airportId?.iataCode}
                </td>
                <td className="py-3 px-4 font-mono text-slate-300">
                  {r.lengthMeters}m × {r.widthMeters}m
                </td>
                <td className="py-3 px-4 font-mono text-slate-400">
                  {r.surfaceType} ·{" "}
                  {r.ilsCapable ? "ILS EQUIPPED" : "VISUAL / NON-ILS"}
                </td>
                <td className="py-3 px-4 font-mono text-slate-300">
                  {(r.supportedCategories || []).join(", ")}
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={r.status} />
                </td>
                <td className="py-3 px-4">
                  <select
                    value={r.status}
                    onChange={(e) => handleStatusChange(r._id, e.target.value)}
                    className="bg-[#131F36] border border-[#1E2D4A] rounded px-2 py-1 text-xs font-mono text-slate-200"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="OCCUPIED">OCCUPIED</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2D4A] pb-3">
              <h3 className="font-bold text-white">Add Runway Surface</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  AIRPORT
                </label>
                <select
                  required
                  value={
                    form.airportId ||
                    selectedAirportId ||
                    airports[0]?._id ||
                    ""
                  }
                  onChange={(e) =>
                    setForm({ ...form, airportId: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  {airports.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.iataCode} — {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    DESIGNATION
                  </label>
                  <input
                    required
                    value={form.designation}
                    onChange={(e) =>
                      setForm({ ...form, designation: e.target.value })
                    }
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    ILS CAPABILITY
                  </label>
                  <select
                    value={form.ilsCapable ? "true" : "false"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ilsCapable: e.target.value === "true",
                      })
                    }
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="true">ILS EQUIPPED</option>
                    <option value="false">VISUAL / NON-ILS</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    LENGTH (M)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.lengthMeters}
                    onChange={(e) =>
                      setForm({ ...form, lengthMeters: e.target.value })
                    }
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">
                    WIDTH (M)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.widthMeters}
                    onChange={(e) =>
                      setForm({ ...form, widthMeters: e.target.value })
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
                  className="px-4 py-2 rounded bg-sky-500 text-slate-950 font-semibold"
                >
                  Create Runway
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
