import { useState, useEffect } from "react";
import { Building2, Plus, X } from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const AirportsPage = () => {
  const { refreshGlobalState } = useOperations();
  const [airports, setAirports] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    iataCode: "",
    icaoCode: "",
    name: "",
    city: "",
    country: "India",
    timezone: "Asia/Kolkata",
    elevationFeet: 100,
    longitude: 72.8656,
    latitude: 19.0896,
    maxMovementsPerHour: 45,
    minRunwaySeparationSeconds: 120,
  });

  const fetchAirports = async () => {
    const res = await api.get("/airports");
    setAirports(res.data.data || []);
  };

  useEffect(() => {
    fetchAirports();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/airports", {
        iataCode: form.iataCode.toUpperCase().trim(),
        icaoCode: form.icaoCode.toUpperCase().trim(),
        name: form.name.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        timezone: form.timezone.trim(),
        longitude: Number(form.longitude),
        latitude: Number(form.latitude),
        capacityConfig: {
          maxMovementsPerHour: Number(form.maxMovementsPerHour),
          defaultTurnaroundMinutes: 45,
          defaultRunwayBufferMinutes: 2,
        },
      });
      setModalOpen(false);
      await fetchAirports();
      await refreshGlobalState();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message || "Failed to create airport";
      setError(msg);
    }
  };

  const handleStatusChange = async (id, operationalStatus) => {
    await api.patch(`/airports/${id}`, { operationalStatus });
    fetchAirports();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-sky-400" />
            <span>Network Airports & Capacity Configuration</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            MANAGE AERODROME COORDINATES, TIMEZONES & RUNWAY SEPARATION
            THRESHOLDS
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Register Airport</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {airports.map((ap) => (
          <div
            key={ap._id}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-mono font-bold text-sky-400">
                    {ap.iataCode}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    / {ap.icaoCode}
                  </span>
                </div>
                <h2 className="font-semibold text-white text-sm mt-0.5">
                  {ap.name}
                </h2>
                <p className="text-xs text-slate-400">
                  {ap.city}, {ap.country} · {ap.timezone}
                </p>
              </div>
              <StatusBadge status={ap.operationalStatus} />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#1E2D4A] text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">
                  MAX MOVEMENTS/HR
                </span>
                <span className="text-slate-200 font-semibold">
                  {ap.capacityConfig?.maxMovementsPerHour || 40} ops/hr
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">
                  RWY SEPARATION
                </span>
                <span className="text-slate-200 font-semibold">
                  {ap.capacityConfig?.minRunwaySeparationSeconds || 120} sec
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">
                  COORDINATES
                </span>
                <span className="text-slate-300">
                  {ap.location?.coordinates?.[1]?.toFixed(2)}°N,{" "}
                  {ap.location?.coordinates?.[0]?.toFixed(2)}°E
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">
                  ELEVATION
                </span>
                <span className="text-slate-300">{ap.elevationFeet} ft</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-500">
                OPERATIONAL STATE:
              </span>
              <select
                value={ap.operationalStatus}
                onChange={(e) => handleStatusChange(ap._id, e.target.value)}
                className="bg-[#131F36] border border-[#1E2D4A] rounded px-2.5 py-1 text-xs font-mono text-slate-200"
              >
                <option value="OPERATIONAL">OPERATIONAL</option>
                <option value="RESTRICTED">RESTRICTED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2D4A] pb-3">
              <h3 className="font-bold text-white">Register New Airport</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="text-xs text-rose-400 bg-rose-500/10 p-2.5 rounded">
                {error}
              </div>
            )}
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  IATA CODE (3 LETTERS)
                </label>
                <input
                  required
                  maxLength={3}
                  value={form.iataCode}
                  onChange={(e) =>
                    setForm({ ...form, iataCode: e.target.value })
                  }
                  placeholder="HYD"
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  ICAO CODE (4 LETTERS)
                </label>
                <input
                  required
                  maxLength={4}
                  value={form.icaoCode}
                  onChange={(e) =>
                    setForm({ ...form, icaoCode: e.target.value })
                  }
                  placeholder="VOHS"
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                />
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 font-mono block mb-1">
                  AIRPORT NAME
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Rajiv Gandhi International Airport"
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  CITY
                </label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Hyderabad"
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  TIMEZONE
                </label>
                <input
                  required
                  value={form.timezone}
                  onChange={(e) =>
                    setForm({ ...form, timezone: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  LATITUDE
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.latitude}
                  onChange={(e) =>
                    setForm({ ...form, latitude: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  LONGITUDE
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.longitude}
                  onChange={(e) =>
                    setForm({ ...form, longitude: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#131F36] text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 font-semibold"
                >
                  Save Airport
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
