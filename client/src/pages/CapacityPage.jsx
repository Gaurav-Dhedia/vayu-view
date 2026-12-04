import { useState, useEffect, useCallback } from 'react';
import { Gauge } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';

export const CapacityPage = () => {
  const { airports, selectedAirportId } = useOperations();
  const [airportId, setAirportId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [capacityData, setCapacityData] = useState(null);

  const activeAirportId = airportId || selectedAirportId || airports[0]?._id || '';

  const loadCapacity = useCallback(async () => {
    if (!activeAirportId) return;
    const res = await api.get(`/operations/capacity/${activeAirportId}?date=${date}`);
    setCapacityData(res.data.data);
  }, [activeAirportId, date]);

  useEffect(() => {
    loadCapacity();
  }, [loadCapacity]);

  const slots = capacityData?.hourlyBreakdown || [];
  const declaredLimit = slots[0]?.maxRunwayMovements || 40;
  const totalDailyMovements = slots.reduce((sum, s) => sum + (s.runwayMovements || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Gauge className="w-5 h-5 text-sky-400" />
            <span>Airport Slot Capacity & Congestion Monitor</span>
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            HOURLY ARRIVAL/DEPARTURE MOVEMENTS VS. AERODROME DECLARED CAPACITY
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={activeAirportId}
            onChange={(e) => setAirportId(e.target.value)}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          >
            {airports.map((a) => (
              <option key={a._id} value={a._id}>
                {a.iataCode} — {a.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-[#0E1729] border border-[#1E2D4A] rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          />
        </div>
      </div>

      {capacityData && (
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300">
              DECLARED LIMIT: <strong className="text-sky-400">{declaredLimit} movements/hr</strong>
            </span>
            <span className="text-slate-400">
              TOTAL DAILY MOVEMENTS: <strong className="text-white">{totalDailyMovements}</strong>
            </span>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={slots}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2D4A" />
                <XAxis dataKey="hourUtc" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E1729',
                    borderColor: '#1E2D4A',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={declaredLimit}
                  stroke="#F43F5E"
                  strokeDasharray="4 4"
                />
                <Bar dataKey="runwayMovements" name="Runway Movements" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};