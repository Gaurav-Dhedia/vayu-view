import { useState, useEffect, useCallback } from 'react';
import { CalendarClock, Plus, AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const SchedulerPage = () => {
  const { airports, selectedAirportId, refreshGlobalState } = useOperations();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resourceFilter, setResourceFilter] = useState('');
  const [reservations, setReservations] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  // Form resources
  const [fleet, setFleet] = useState([]);
  const [runways, setRunways] = useState([]);
  const [gates, setGates] = useState([]);
  const [stands, setStands] = useState([]);

  const [conflictAlert, setConflictAlert] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    flightNumber: 'VJ-402',
    originAirportId: '',
    destinationAirportId: '',
    aircraftId: '',
    scheduledDeparture: `${new Date().toISOString().slice(0, 10)}T08:00`,
    scheduledArrival: `${new Date().toISOString().slice(0, 10)}T10:15`,
    departureRunwayId: '',
    arrivalRunwayId: '',
    departureGateId: '',
    arrivalGateId: '',
    parkingStandId: '',
  });

  const loadTimeline = useCallback(async () => {
    const params = new URLSearchParams({ date });
    if (selectedAirportId) params.set('airportId', selectedAirportId);
    if (resourceFilter) params.set('resourceType', resourceFilter);

    const res = await api.get(`/intelligence/timeline?${params.toString()}`);
    setReservations(res.data.data?.reservations || []);
  }, [date, selectedAirportId, resourceFilter]);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline]);

  // Load selectable fleet & infrastructure when opening schedule modal
  const openScheduleModal = async () => {
    setConflictAlert(null);
    setSuccessMsg('');
    const [acRes, rwyRes, gRes, sRes] = await Promise.all([
      api.get('/aircraft'),
      api.get('/infrastructure/runways'),
      api.get('/infrastructure/gates'),
      api.get('/infrastructure/stands'),
    ]);
    const acList = acRes.data.data || [];
    setFleet(acList);
    setRunways(rwyRes.data.data || []);
    setGates(gRes.data.data || []);
    setStands(sRes.data.data || []);

    if (airports.length >= 2 && !form.originAirportId) {
      setForm((prev) => ({
        ...prev,
        originAirportId: airports[0]._id,
        destinationAirportId: airports[1]._id,
        aircraftId: acList[0]?._id || '',
      }));
    }
    setModalOpen(true);
  };

  // Auto-fill conflict-free resources using the Backend Rule-Based Recommender
  const handleAutoRecommend = async () => {
    setConflictAlert(null);
    try {
      const dep = new Date(`${form.scheduledDeparture}:00.000Z`);
      const arr = new Date(`${form.scheduledArrival}:00.000Z`);
      const durationMins = Math.max(30, Math.round((arr - dep) / 60000));
      const selectedAc = fleet.find((ac) => String(ac._id) === String(form.aircraftId));

      const res = await api.post('/intelligence/recommend', {
        originAirportId: form.originAirportId,
        destinationAirportId: form.destinationAirportId,
        scheduledDeparture: dep.toISOString(),
        plannedDurationMinutes: durationMins,
        airlineId: selectedAc?.airlineId?._id || selectedAc?.airlineId || null,
      });

      const pkg = res.data.data?.recommendedPackage;
      if (pkg) {
        setForm((prev) => ({
          ...prev,
          aircraftId: pkg.aircraftId || prev.aircraftId,
          departureRunwayId: pkg.departureRunwayId || '',
          arrivalRunwayId: pkg.arrivalRunwayId || '',
          departureGateId: pkg.departureGateId || '',
          arrivalGateId: pkg.arrivalGateId || '',
          parkingStandId: pkg.parkingStandId || '',
        }));
      }
    } catch (err) {
      setConflictAlert({
        message: err.response?.data?.message || 'Could not compute recommendations.',
        conflicts: err.response?.data?.errors || [],
      });
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setConflictAlert(null);
    setSuccessMsg('');

    try {
      const dep = new Date(`${form.scheduledDeparture}:00.000Z`);
      const arr = new Date(`${form.scheduledArrival}:00.000Z`);
      const plannedDurationMinutes = Math.round((arr - dep) / 60000);

      if (plannedDurationMinutes < 15) {
        setConflictAlert({
          message: 'STA (UTC) must be at least 15 minutes after STD (UTC).',
          conflicts: [],
        });
        setSubmitting(false);
        return;
      }

      const selectedAc = fleet.find((ac) => String(ac._id) === String(form.aircraftId));
      const airlineId =
        selectedAc?.airlineId?._id ||
        selectedAc?.airlineId ||
        fleet.find((ac) => ac.airlineId?._id)?.airlineId?._id;

      await api.post('/flights', {
        flightNumber: form.flightNumber.toUpperCase().trim(),
        airlineId,
        originAirportId: form.originAirportId,
        destinationAirportId: form.destinationAirportId,
        aircraftId: form.aircraftId,
        scheduledDeparture: dep.toISOString(),
        plannedDurationMinutes,
        assignedResources: {
          departureRunwayId: form.departureRunwayId || null,
          arrivalRunwayId: form.arrivalRunwayId || null,
          departureGateId: form.departureGateId || null,
          arrivalGateId: form.arrivalGateId || null,
          parkingStandId: form.parkingStandId || null,
        },
      });

      setSuccessMsg(`Flight ${form.flightNumber.toUpperCase()} scheduled & all resources locked atomically.`);
      await loadTimeline();
      await refreshGlobalState();
      setTimeout(() => setModalOpen(false), 1200);
    } catch (err) {
      const apiErr = err.response?.data;
      setConflictAlert({
        message: apiErr?.message || 'Scheduling blocked due to resource conflict.',
        conflicts: apiErr?.errors || [],
      });
      await refreshGlobalState();
    } finally {
      setSubmitting(false);
    }
  };

  // Compute percentage left & width on 24-hour UTC Gantt bar
  const computeBarStyle = (startIso, endIso) => {
    const dayStart = new Date(`${date}T00:00:00.000Z`).getTime();
    const dayMs = 24 * 3600 * 1000;
    const start = Math.max(dayStart, new Date(startIso).getTime());
    const end = Math.min(dayStart + dayMs, new Date(endIso).getTime());
    const leftPct = ((start - dayStart) / dayMs) * 100;
    const widthPct = Math.max(2, ((end - start) / dayMs) * 100);
    return { left: `${leftPct}%`, width: `${widthPct}%` };
  };

  const originRunways = runways.filter((r) => String(r.airportId?._id) === String(form.originAirportId));
  const destRunways = runways.filter((r) => String(r.airportId?._id) === String(form.destinationAirportId));
  const originGates = gates.filter((g) => String(g.airportId?._id) === String(form.originAirportId));
  const destGates = gates.filter((g) => String(g.airportId?._id) === String(form.destinationAirportId));
  const destStands = stands.filter((s) => String(s.airportId?._id) === String(form.destinationAirportId));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-sky-400" />
            <span>Flight Scheduling & 24-Hour Resource Gantt</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            ATOMIC INTERVAL RESERVATIONS · WAKE SEPARATION & TURNAROUND BUFFER ENFORCEMENT
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          />
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          >
            <option value="">ALL RESOURCES</option>
            <option value="AIRCRAFT">AIRCRAFT</option>
            <option value="RUNWAY">RUNWAYS</option>
            <option value="GATE">GATES</option>
            <option value="PARKING_STAND">PARKING STANDS</option>
          </select>
          <button
            onClick={openScheduleModal}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>New Flight Allocation</span>
          </button>
        </div>
      </div>

      {/* 24-Hour UTC Timeline Gantt Visualization */}
      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1E2D4A] bg-[#0B1221] flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>RESOURCE ALLOCATION TIMELINE ({date} UTC)</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/80 inline-block" /> CONFIRMED FLIGHT
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/80 inline-block" /> MAINTENANCE / CLOSURE
            </span>
          </div>
        </div>

        {/* Hour Axis */}
        <div className="grid grid-cols-12 border-b border-[#1E2D4A] bg-[#070D19] text-[10px] font-mono text-slate-500">
          {['00Z', '02Z', '04Z', '06Z', '08Z', '10Z', '12Z', '14Z', '16Z', '18Z', '20Z', '22Z'].map((h) => (
            <div key={h} className="py-1.5 px-2 border-r border-[#1E2D4A]/40">
              {h}
            </div>
          ))}
        </div>

        <div className="divide-y divide-[#1E2D4A]/50">
          {reservations.length === 0 ? (
            <div className="py-12 text-center text-xs font-mono text-slate-500">
              No resource reservations on {date} UTC. Click "New Flight Allocation" to schedule a flight.
            </div>
          ) : (
            reservations.map((r) => {
              const barStyle = computeBarStyle(r.effectiveStartTime, r.effectiveEndTime);
              const isMaint = !!r.maintenanceId;
              return (
                <div key={r._id} className="p-3 hover:bg-[#131F36]/40 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-mono">
                      <span className="text-sky-400 font-semibold">{r.resourceType}</span>
                      <span className="text-slate-400 ml-2">· {r.purpose.replace(/_/g, ' ')}</span>
                      {r.flightId && (
                        <span className="ml-2 text-white font-bold">[{r.flightId.flightNumber}]</span>
                      )}
                      {r.maintenanceId && (
                        <span className="ml-2 text-amber-300 font-bold">[{r.maintenanceId.title}]</span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {new Date(r.effectiveStartTime).toISOString().slice(11, 16)}Z –{' '}
                      {new Date(r.effectiveEndTime).toISOString().slice(11, 16)}Z
                    </span>
                  </div>
                  <div className="relative h-5 bg-[#070D19] rounded border border-[#1E2D4A]/70 overflow-hidden">
                    <div
                      style={barStyle}
                      className={`absolute top-0.5 bottom-0.5 rounded px-2 flex items-center text-[10px] font-mono font-bold truncate ${
                        isMaint
                          ? 'bg-amber-500/30 border border-amber-400 text-amber-200'
                          : 'bg-sky-500/30 border border-sky-400 text-sky-100'
                      }`}
                    >
                      {r.flightId?.flightNumber || r.maintenanceId?.title || r.purpose}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Flight Scheduling & Conflict Detection Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-2xl w-full max-w-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-[#1E2D4A] pb-3">
              <div>
                <h3 className="font-bold text-white">Schedule Flight & Lock Resources</h3>
                <p className="text-[11px] font-mono text-slate-400">
                  Evaluates Aircraft, Runways, Gates & Parking Stands atomically
                </p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Detailed Conflict Engine & Validation Rejection Alert */}
            {conflictAlert && (
              <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 space-y-2">
                <div className="flex items-center gap-2 text-rose-300 font-semibold text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{conflictAlert.message}</span>
                </div>
                {conflictAlert.conflicts.map((c, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-[#070D19]/80 border border-rose-500/30 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-rose-300">
                        {c.conflictType || c.field || c.path || 'VALIDATION_ERROR'}
                      </span>
                      {c.severity && <StatusBadge status={c.severity} />}
                    </div>
                    <p className="text-slate-300">{c.description || c.message}</p>
                    {c.alternatives?.length > 0 && (
                      <div className="text-[11px] font-mono text-sky-300 pt-1">
                        Suggested Alternatives:{' '}
                        {c.alternatives.map((a) => `${a.label} (${a.reason})`).join(' | ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleScheduleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">FLIGHT NUMBER</label>
                  <input
                    required
                    value={form.flightNumber}
                    onChange={(e) => setForm({ ...form, flightNumber: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">ORIGIN AIRPORT</label>
                  <select
                    required
                    value={form.originAirportId}
                    onChange={(e) => setForm({ ...form, originAirportId: e.target.value })}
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
                  <label className="text-slate-400 font-mono block mb-1">DESTINATION AIRPORT</label>
                  <select
                    required
                    value={form.destinationAirportId}
                    onChange={(e) => setForm({ ...form, destinationAirportId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    {airports.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.iataCode} — {a.city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">STD (UTC)</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.scheduledDeparture}
                    onChange={(e) => setForm({ ...form, scheduledDeparture: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">STA (UTC)</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.scheduledArrival}
                    onChange={(e) => setForm({ ...form, scheduledArrival: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              {/* Smart Auto-Recommend Trigger */}
              <div className="flex items-center justify-between pt-2 border-t border-[#1E2D4A]">
                <span className="font-mono text-slate-400">RESOURCE ASSIGNMENT</span>
                <button
                  type="button"
                  onClick={handleAutoRecommend}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-mono text-[11px] flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-Assign Conflict-Free Package</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-mono block mb-1">AIRCRAFT TAIL</label>
                  <select
                    required
                    value={form.aircraftId}
                    onChange={(e) => setForm({ ...form, aircraftId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">Select Aircraft...</option>
                    {fleet.map((ac) => (
                      <option key={ac._id} value={ac._id}>
                        {ac.registrationNumber} ({ac.aircraftType} · {ac.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">DEPARTURE RUNWAY</label>
                  <select
                    value={form.departureRunwayId}
                    onChange={(e) => setForm({ ...form, departureRunwayId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">None / Unassigned</option>
                    {originRunways.map((r) => (
                      <option key={r._id} value={r._id}>
                        RWY {r.designation} ({r.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">ARRIVAL RUNWAY</label>
                  <select
                    value={form.arrivalRunwayId}
                    onChange={(e) => setForm({ ...form, arrivalRunwayId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">None / Unassigned</option>
                    {destRunways.map((r) => (
                      <option key={r._id} value={r._id}>
                        RWY {r.designation} ({r.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">DEPARTURE GATE</label>
                  <select
                    value={form.departureGateId}
                    onChange={(e) => setForm({ ...form, departureGateId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">None / Unassigned</option>
                    {originGates.map((g) => (
                      <option key={g._id} value={g._id}>
                        Gate {g.gateNumber} ({g.terminal})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">ARRIVAL GATE</label>
                  <select
                    value={form.arrivalGateId}
                    onChange={(e) => setForm({ ...form, arrivalGateId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">None / Unassigned</option>
                    {destGates.map((g) => (
                      <option key={g._id} value={g._id}>
                        Gate {g.gateNumber} ({g.terminal})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-mono block mb-1">ARRIVAL PARKING STAND</label>
                  <select
                    value={form.parkingStandId}
                    onChange={(e) => setForm({ ...form, parkingStandId: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="">None / Unassigned</option>
                    {destStands.map((s) => (
                      <option key={s._id} value={s._id}>
                        Stand {s.standNumber} ({s.standType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#1E2D4A]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#131F36] text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold"
                >
                  {submitting ? 'Validating & Locking...' : 'Confirm & Lock Flight'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};