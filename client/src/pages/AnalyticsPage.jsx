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

  useEffect(() => {
    const query = selectedAirportId ? `?airportId=${selectedAirportId}` : '';
    api
      .get(`/intelligence/analytics${query}`)
      .then((res) => setSummary(res.data.data))
      .catch(() =>
        setSummary({
          onTimePerformancePct: 100,
          totalFlightsEvaluated: 0,
          averageDelayMinutes: 0,
          cancelledFlights: 0,
          conflictsByType: [],
        })
      );
  }, [selectedAirportId]);

  if (!summary) {
    return <div className="text-xs font-mono text-slate-400">Loading operational analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-sky-400" />
          <span>Operational Performance Reports & Analytics</span>
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-0.5">
          ON-TIME PERFORMANCE (OTP), DELAY METRICS & CONFLICT PREVENTION BREAKDOWN
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">ON-TIME PERFORMANCE (OTP)</span>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {summary.onTimePerformancePct ?? 100}%
          </div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">TOTAL FLIGHTS EVALUATED</span>
          <div className="text-2xl font-mono font-bold text-sky-400 mt-1">
            {summary.totalFlightsEvaluated ?? 0}
          </div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">AVERAGE DELAY</span>
          <div className="text-2xl font-mono font-bold text-amber-400 mt-1">
            {summary.averageDelayMinutes ?? 0} min
          </div>
        </div>
        <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4">
          <span className="text-[10px] font-mono text-slate-400">CANCELLED FLIGHTS</span>
          <div className="text-2xl font-mono font-bold text-rose-400 mt-1">
            {summary.cancelledFlights ?? 0}
          </div>
        </div>
      </div>

      <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6">
        <h2 className="font-semibold text-sm text-white mb-4">Prevented & Logged Conflicts by Category</h2>
        {(summary.conflictsByType || []).length === 0 ? (
          <p className="text-xs font-mono text-slate-400 py-10 text-center">
            No conflict events recorded yet. Trigger an overlapping flight allocation in Flight Scheduler to populate conflict analytics.
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.conflictsByType}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2D4A" />
                <XAxis dataKey="type" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E1729',
                    borderColor: '#1E2D4A',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Conflicts" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};