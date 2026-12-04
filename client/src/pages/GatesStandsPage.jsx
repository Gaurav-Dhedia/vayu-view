import { useState, useEffect, useCallback } from 'react';
import { DoorOpen, Plus, X } from 'lucide-react';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';
import { StatusBadge } from '../components/StatusBadge';

export const GatesStandsPage = () => {
  const { airports, selectedAirportId } = useOperations();
  const [activeTab, setActiveTab] = useState('GATES');
  const [gates, setGates] = useState([]);
  const [stands, setStands] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    airportId: '',
    code: 'T2-A12',
    terminal: 'T2',
    standType: 'CONTACT',
    hasJetBridge: true,
  });

  const loadData = useCallback(async () => {
    setError('');
    try {
      const query = selectedAirportId ? `?airportId=${selectedAirportId}` : '';
      const [gRes, sRes] = await Promise.all([
        api.get(`/infrastructure/gates${query}`),
        api.get(`/infrastructure/stands${query}`),
      ]);
      setGates(gRes.data.data || []);
      setStands(sRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load gates and parking stands.');
    }
  }, [selectedAirportId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const postWithFallback = async (flatPath, nestedPath, payload) => {
    try {
      return await api.post(flatPath, payload);
    } catch (err) {
      if (err.response?.status === 404) {
        return await api.post(nestedPath, payload);
      }
      throw err;
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const airportId = form.airportId || selectedAirportId || airports[0]?._id;

    try {
      if (activeTab === 'GATES') {
        await postWithFallback(
          '/infrastructure/gates',
          `/infrastructure/airports/${airportId}/gates`,
          {
            airportId,
            gateNumber: form.code.toUpperCase().trim(),
            terminal: form.terminal.trim(),
            hasJetBridge: Boolean(form.hasJetBridge),
            supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY'],
          }
        );
      } else {
        await postWithFallback(
          '/infrastructure/stands',
          `/infrastructure/airports/${airportId}/stands`,
          {
            airportId,
            standNumber: form.code.toUpperCase().trim(),
            standType: form.standType,
            supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER'],
          }
        );
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(' | ')
        : err.response?.data?.message || 'Failed to save resource.';
      setError(msg);
    }
  };

  const updateStatus = async (type, id, status) => {
    setError('');
    try {
      await api.patch(`/infrastructure/${type}/${id}`, { status });
      await loadData();
    } catch (err) {
      const details = err.response?.data?.errors;
      const msg = Array.isArray(details)
        ? details.map((d) => `${d.field || d.path}: ${d.message}`).join(' | ')
        : err.response?.data?.message || 'Failed to update status.';
      setError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <DoorOpen className="w-5 h-5 text-sky-400" />
            <span>Terminal Gates & Apron Parking Stands</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            MANAGE BOARDING GATES, JET BRIDGES & REMOTE APRON STANDS
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg p-1 flex text-xs font-mono">
            <button
              onClick={() => setActiveTab('GATES')}
              className={`px-3 py-1 rounded ${
                activeTab === 'GATES' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              GATES ({gates.length})
            </button>
            <button
              onClick={() => setActiveTab('STANDS')}
              className={`px-3 py-1 rounded ${
                activeTab === 'STANDS' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              STANDS ({stands.length})
            </button>
          </div>
          <button
            onClick={() => {
              setError('');
              setForm((prev) => ({
                ...prev,
                code: activeTab === 'GATES' ? 'T2-A12' : 'V18',
              }));
              setModalOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add {activeTab === 'GATES' ? 'Gate' : 'Stand'}</span>
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-mono">
          {error}
        </div>
      )}

      {activeTab === 'GATES' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {gates.map((g) => (
            <div key={g._id} className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-base text-white">{g.gateNumber}</span>
                  <span className="ml-2 text-xs font-mono text-sky-400">
                    {g.airportId?.iataCode} · {g.terminal}
                  </span>
                </div>
                <StatusBadge status={g.status} />
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {g.hasJetBridge ? 'Aerobridge Equipped' : 'Bus Boarding'}
              </div>
              <select
                value={g.status}
                onChange={(e) => updateStatus('gates', g._id, e.target.value)}
                className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-2.5 py-1.5 text-xs font-mono text-slate-200"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stands.map((s) => (
            <div key={s._id} className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-base text-white">{s.standNumber}</span>
                  <span className="ml-2 text-xs font-mono text-sky-400">{s.airportId?.iataCode}</span>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {s.standType} STAND
              </div>
              <select
                value={s.status}
                onChange={(e) => updateStatus('stands', s._id, e.target.value)}
                className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-2.5 py-1.5 text-xs font-mono text-slate-200"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2D4A] pb-3">
              <h3 className="font-bold text-white">
                Add {activeTab === 'GATES' ? 'Terminal Gate' : 'Parking Stand'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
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
                <label className="text-slate-400 font-mono block mb-1">AIRPORT</label>
                <select
                  value={form.airportId || selectedAirportId || airports[0]?._id || ''}
                  onChange={(e) => setForm({ ...form, airportId: e.target.value })}
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                >
                  {airports.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.iataCode} — {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-400 font-mono block mb-1">
                  {activeTab === 'GATES' ? 'GATE NUMBER' : 'STAND NUMBER'}
                </label>
                <input
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono uppercase"
                />
              </div>
              {activeTab === 'GATES' ? (
                <>
                  <div>
                    <label className="text-slate-400 font-mono block mb-1">TERMINAL</label>
                    <input
                      required
                      value={form.terminal}
                      onChange={(e) => setForm({ ...form, terminal: e.target.value })}
                      className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-mono block mb-1">BOARDING TYPE</label>
                    <select
                      value={form.hasJetBridge ? 'true' : 'false'}
                      onChange={(e) => setForm({ ...form, hasJetBridge: e.target.value === 'true' })}
                      className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                    >
                      <option value="true">AEROBRIDGE EQUIPPED</option>
                      <option value="false">REMOTE BUS BOARDING</option>
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <label className="text-slate-400 font-mono block mb-1">STAND TYPE</label>
                  <select
                    value={form.standType}
                    onChange={(e) => setForm({ ...form, standType: e.target.value })}
                    className="w-full bg-[#131F36] border border-[#1E2D4A] rounded px-3 py-2 text-white font-mono"
                  >
                    <option value="CONTACT">CONTACT</option>
                    <option value="REMOTE">REMOTE</option>
                    <option value="CARGO">CARGO</option>
                    <option value="HANGAR">HANGAR</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded bg-[#131F36]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded bg-sky-500 text-slate-950 font-semibold">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};