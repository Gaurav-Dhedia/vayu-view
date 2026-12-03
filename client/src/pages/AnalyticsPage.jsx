import { useState, useEffect } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../api/client';
import { useOperations } from '../context/OperationsContext';

export const AnalyticsPage = () => {
  const { selectedAirportId } = useOperations();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    const query = selectedAirportId ? `?airportId=${selectedAirportId}` : '';
    api
      .get(`/intelligence/analytics${query}`)
      .then((res) => {
        setSummary(res.data.data || {});
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Could not load analytics from /api/v1/intelligence/analytics');
        setSummary({
          onTimePerformancePercent: 100,
          totalFlights: 0,
          averageDelayMinutes: 0,
          totalConflicts: 0,
          byStatus: { SCHEDULED: 0, IN_FLIGHT: 0, ARRIVED: 0, DELAYED: 0 },
        });
      });
  }, [selectedAirportId]);

  if (!summary) {
    return <div className="text-xs font-mono text-slate-400">Loading operational analytics...</div>;
  }

  const statusChartData = Object.entries(summary.byStatus || {}).map(([status, count]) => ({
    status,
    count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-sky-400" />
          <span>Operational Performance Reports & Analytics</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          ON-TIME PERFORMANCE (OTP), DELAY METRICS & FLIGHT DISTRIBUTION
        </p>
      </div>

      {error && (
        <div className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-2 rounded-lg">
          API Warning: {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">ON-TIME PERFORMANCE (OTP)</span>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {summary.onTimePerformancePercent ?? 100}%
          </div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">TOTAL FLIGHTS ANALYZED</span>
          <div className="text-2xl font-mono font-bold text-sky-400 mt-1">{summary.totalFlights || 0}</div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">AVERAGE DELAY</span>
          <div className="text-2xl font-mono font-bold text-amber-400 mt-1">
            {summary.averageDelayMinutes || 0} min
          </div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">CONFLICTS PREVENTED / LOGGED</span>
          <div className="text-2xl font-mono font-bold text-rose-400 mt-1">{summary.totalConflicts || 0}</div>
        </div>
      </div>

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6">
        <h2 className="font-semibold text-sm text-white mb-4">Flights by Operational Status</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2D4A" />
              <XAxis dataKey="status" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E1729',
                  borderColor: '#1E2D4A',
                  color: '#F1F5F9',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Flights" fill="#38BDF8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};