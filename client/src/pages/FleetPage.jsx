import { useState, useEffect, useCallback } from "react";
import { Plane, Plus, X } from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const FleetPage = () => {
  const { airports, selectedAirportId } = useOperations();
  const [fleet, setFleet] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    registrationNumber: "VT-VYH",
    manufacturer: "Airbus",
    model: "A321neo",
    aircraftType: "A21N",
    category: "MEDIUM",
    airlineId: "",
    seatingCapacity: 222,
    maxRangeKm: 7400,
    minTurnaroundMinutes: 45,
    currentAirportId: "",
  });

  // Extract unique airlines from loaded fleet records so user can pick a valid Organization ObjectId
  const airlines = Array.from(
    new Map(
      fleet
        .filter((ac) => ac.airlineId?._id)
        .map((ac) => [ac.airlineId._id, ac.airlineId]),
    ).values(),
  );

  const loadFleet = useCallback(async () => {
    setError("");
    try {
      const query = selectedAirportId ? `?airportId=${selectedAirportId}` : "";
      const res = await api.get(`/aircraft${query}`);
      const list = res.data.data || [];
      setFleet(list);
      const firstAirlineId =
        list.find((a) => a.airlineId?._id)?.airlineId?._id || "";
      setForm((prev) => ({
        ...prev,
        airlineId: prev.airlineId || firstAirlineId,
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load aircraft fleet.");
    }
  }, [selectedAirportId]);

  useEffect(() => {
    loadFleet();
  }, [loadFleet]);

  const handleOpenModal = () => {
    setError("");
    const existingRegs = new Set(fleet.map((ac) => ac.registrationNumber));
    let nextReg = "VT-VYH";
    for (let i = 0; i < 26; i++) {
      const candidate = `VT-VY${String.fromCharCode(65 + i)}`;
      if (!existingRegs.has(candidate)) {
        nextReg = candidate;
        break;
      }
    }

    setForm((prev) => ({
      ...prev,
      registrationNumber: nextReg,
      airlineId: prev.airlineId || airlines[0]?._id || "",
      currentAirportId: selectedAirportId || airports[0]?._id || "",
    }));
    setModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const fallbackAirlineId =
        form.airlineId || fleet.find((a) => a.airlineId?._id)?.airlineId?._id;

      await api.post("/aircraft", {
        registrationNumber: form.registrationNumber.toUpperCase().trim(),
        manufacturer: form.manufacturer.trim(),
        model: form.model.trim(),
        aircraftType: form.aircraftType.toUpperCase().trim(),
        category: form.category,
        airlineId: fallbackAirlineId,
        seatingCapacity: Number(form.seatingCapacity),
        maxRangeKm: Number(form.maxRangeKm),
        minTurnaroundMinutes: Number(form.minTurnaroundMinutes),
        currentAirportId:
          form.currentAirportId || selectedAirportId || airports[0]?._id,
        operationalStatus: "AVAILABLE",
      });
      setModalOpen(false);
      await loadFleet();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message || "Failed to register aircraft.";
      setError(msg);
    }
  };

  const handleStatusChange = async (id, operationalStatus) => {
    setError("");
    try {
      await api.patch(`/aircraft/${id}`, { operationalStatus });
      await loadFleet();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(" | ")
        : err.response?.data?.message || "Failed to update aircraft status.";
      setError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Plane className="w-5 h-5 text-sky-400" />
            <span>Aircraft Fleet Registry</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            TAIL NUMBERS, WAKE TURBULENCE CATEGORIES, RANGE & DISPATCH READINESS
          </p>
        </div>
        <button
          onClick={handleOpenModal}
          className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Register Aircraft</span>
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
              <th className="py-3 px-4">TAIL REG</th>
              <th className="py-3 px-4">AIRCRAFT MODEL</th>
              <th className="py-3 px-4">WAKE CAT</th>
              <th className="py-3 px-4">BASE / CURRENT</th>
              <th className="py-3 px-4">RANGE / TURNAROUND</th>
              <th className="py-3 px-4">AIRWORTHINESS</th>
              <th className="py-3 px-4">OPERATIONAL STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2D4A]/60 text-xs">
            {fleet.map((ac) => (
              <tr key={ac._id} className="hover:bg-[#131F36]/70">
                <td className="py-3 px-4 font-mono font-bold text-sky-300">
                  {ac.registrationNumber}
                </td>
                <td className="py-3 px-4 text-slate-200">
                  {ac.manufacturer} {ac.model}{" "}
                  <span className="font-mono text-slate-500">
                    ({ac.aircraftType})
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-slate-300">
                  {ac.category}
                </td>
                <td className="py-3 px-4 font-mono text-slate-300">
                  {ac.currentAirportId?.iataCode || "—"}
                </td>
                <td className="py-3 px-4 font-mono text-slate-400">
                  {ac.maxRangeKm} km · {ac.minTurnaroundMinutes}m
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={ac.maintenanceStatus} />
                </td>
                <td className="py-3 px-4">
                  <select
                    value={ac.operationalStatus}
                    onChange={(e) => handleStatusChange(ac._id, e.target.value)}
                    className="bg-[#131F36] border border-[#1E2D4A] rounded px-2.5 py-1 text-xs font-mono text-slate-200"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="IN_FLIGHT">IN_FLIGHT</option>
                    <option value="ON_GROUND">ON_GROUND</option>
                    <option value="UNDER_MAINTENANCE">UNDER_MAINTENANCE</option>
                    <option value="GROUNDED">GROUNDED (AOG)</option>
                    <option value="RETIRED">RETIRED</option>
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
              <h3 className="font-bold text-white">Register Fleet Aircraft</h3>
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
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-2 gap-3 text-xs"
            >
              <div className="col-span-2">
                <label className="text-slate-400 font-mono block mb-1">
                  AIRLINE / OPERATOR
                </label>
                <select
                  required
                  value={form.airlineId || airlines[0]?._id || ""}
                  onChange={(e) =>
                    setForm({ ...form, airlineId: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  {airlines.map((al) => (
                    <option key={al._id} value={al._id}>
                      {al.code} — {al.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 font-mono block mb-1">
                  BASE / CURRENT AIRPORT
                </label>
                <select
                  required
                  value={
                    form.currentAirportId ||
                    selectedAirportId ||
                    airports[0]?._id ||
                    ""
                  }
                  onChange={(e) =>
                    setForm({ ...form, currentAirportId: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  {airports.map((ap) => (
                    <option key={ap._id} value={ap._id}>
                      {ap.iataCode} — {ap.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  REGISTRATION
                </label>
                <input
                  required
                  value={form.registrationNumber}
                  onChange={(e) =>
                    setForm({ ...form, registrationNumber: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  ICAO TYPE CODE
                </label>
                <input
                  required
                  value={form.aircraftType}
                  onChange={(e) =>
                    setForm({ ...form, aircraftType: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  MANUFACTURER
                </label>
                <input
                  required
                  value={form.manufacturer}
                  onChange={(e) =>
                    setForm({ ...form, manufacturer: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  MODEL
                </label>
                <input
                  required
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  WAKE CATEGORY
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  <option value="LIGHT">LIGHT</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HEAVY">HEAVY</option>
                  <option value="SUPER">SUPER</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  SEATING CAPACITY
                </label>
                <input
                  type="number"
                  required
                  value={form.seatingCapacity}
                  onChange={(e) =>
                    setForm({ ...form, seatingCapacity: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  MAX RANGE (KM)
                </label>
                <input
                  type="number"
                  required
                  value={form.maxRangeKm}
                  onChange={(e) =>
                    setForm({ ...form, maxRangeKm: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  MIN TURNAROUND (MIN)
                </label>
                <input
                  type="number"
                  required
                  value={form.minTurnaroundMinutes}
                  onChange={(e) =>
                    setForm({ ...form, minTurnaroundMinutes: e.target.value })
                  }
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-3">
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
                  Register Tail
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};