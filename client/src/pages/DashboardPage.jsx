import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plane,
  AlertTriangle,
  Building2,
  GitBranch,
  Wrench,
  RefreshCw,
  ArrowRight,
  Clock,
} from "lucide-react";
import api from "../api/client";
import { useOperations } from "../context/OperationsContext";
import { StatusBadge } from "../components/StatusBadge";

export const DashboardPage = () => {
  const { selectedAirportId, airports } = useOperations();
  const [data, setData] = useState(null);
  const [runways, setRunways] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const query = selectedAirportId ? `?airportId=${selectedAirportId}` : "";
      const [dashRes, rwyRes] = await Promise.all([
        api.get(`/intelligence/dashboard${query}`),
        api.get(`/infrastructure/runways${query}`),
      ]);
      setData(dashRes.data.data);
      setRunways(rwyRes.data.data || []);
    } catch (err) {
      console.error("Dashboard load error:", err.response?.data || err.message);
      setData({
        kpis: {
          flights: { total: 0, active: 0, delayed: 0 },
          openConflictsCount: 0,
          availableRunways: 0,
          totalRunways: 0,
          availableAircraft: 0,
          totalAircraft: 0,
          activeMaintenanceCount: 0,
          turnaroundsAtRisk: 0,
        },
        upcomingFlights: [],
        recentConflicts: [],
      });
    } finally {
      setLoading(false);
    }
  }, [selectedAirportId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-64 bg-[#0E1729] rounded-lg" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-24 bg-[#0E1729] border border-[#1E2D4A] rounded-xl"
            />
          ))}
        </div>
        <div className="h-72 bg-[#0E1729] border border-[#1E2D4A] rounded-xl" />
      </div>
    );
  }

  const { kpis, upcomingFlights, recentConflicts } = data;
  const activeSector = airports.find((a) => a._id === selectedAirportId);

  const kpiCards = [
    {
      label: "ACTIVE / SCHEDULED FLIGHTS",
      value: kpis.flights.total,
      sub: `${kpis.flights.active} Airborne/Boarding · ${kpis.flights.delayed} Delayed`,
      icon: Plane,
      accent: "text-sky-400",
    },
    {
      label: "OPEN CONFLICTS",
      value: kpis.openConflictsCount,
      sub:
        kpis.openConflictsCount > 0
          ? "Immediate triage required"
          : "Zero active collisions",
      icon: AlertTriangle,
      accent:
        kpis.openConflictsCount > 0 ? "text-rose-400" : "text-emerald-400",
    },
    {
      label: "AVAILABLE RUNWAYS",
      value: `${kpis.availableRunways}/${kpis.totalRunways}`,
      sub: "Operational movement surfaces",
      icon: GitBranch,
      accent: "text-emerald-400",
    },
    {
      label: "FLEET READINESS",
      value: `${kpis.availableAircraft}/${kpis.totalAircraft}`,
      sub: "Airworthy & dispatchable",
      icon: Building2,
      accent: "text-cyan-400",
    },
    {
      label: "ACTIVE MAINTENANCE",
      value: kpis.activeMaintenanceCount,
      sub: "Scheduled / in-progress blocks",
      icon: Wrench,
      accent: "text-amber-400",
    },
    {
      label: "TURNAROUNDS AT RISK",
      value: kpis.turnaroundsAtRisk,
      sub: "Outbound connection slippage",
      icon: RefreshCw,
      accent: kpis.turnaroundsAtRisk > 0 ? "text-amber-400" : "text-slate-300",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            {activeSector
              ? `${activeSector.name} (${activeSector.iataCode})`
              : "Network-Wide AOCC Command"}
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            REAL-TIME FLIGHT MOVEMENTS, RESOURCE UTILIZATION & CONFLICT
            TELEMETRY
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadDashboard}
            className="px-3 py-2 rounded-lg bg-[#131F36] hover:bg-[#1A2947] border border-[#1E2D4A] text-xs font-mono text-slate-300 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>SYNC</span>
          </button>
          <Link
            to="/scheduler"
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
          >
            <span>Schedule Flight</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 6 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-semibold text-slate-400 tracking-wider">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 ${card.accent}`} />
              </div>
              <div
                className={`text-2xl font-mono font-bold mt-2 tabular-nums ${card.accent}`}
              >
                {card.value}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 truncate">
                {card.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Operational Split: Active Flights + Runway & Conflict Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Upcoming / Active Flight Movements Table */}
        <div className="xl:col-span-2 bg-[#0E1729] border border-[#1E2D4A] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1E2D4A] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              <h2 className="font-semibold text-sm text-white">
                Active & Upcoming Flight Movements
              </h2>
            </div>
            <Link
              to="/flights"
              className="text-xs font-mono text-sky-400 hover:underline"
            >
              VIEW ALL FLIGHTS →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E2D4A] text-[10px] font-mono text-slate-400 bg-[#0B1221]">
                  <th className="py-2.5 px-4">FLIGHT</th>
                  <th className="py-2.5 px-4">SECTOR</th>
                  <th className="py-2.5 px-4">AIRCRAFT</th>
                  <th className="py-2.5 px-4">STD (UTC)</th>
                  <th className="py-2.5 px-4">STA (UTC)</th>
                  <th className="py-2.5 px-4">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2D4A]/60 text-xs">
                {upcomingFlights.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-slate-500 font-mono"
                    >
                      No active flights scheduled. Click "Schedule Flight" to
                      create an operational leg.
                    </td>
                  </tr>
                ) : (
                  upcomingFlights.map((f) => (
                    <tr key={f._id} className="hover:bg-[#131F36]/70">
                      <td className="py-3 px-4 font-mono font-bold text-sky-300">
                        {f.flightNumber}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-200">
                        {f.originAirportId?.iataCode} →{" "}
                        {f.destinationAirportId?.iataCode}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {f.aircraftId?.registrationNumber || "—"}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                        {new Date(f.schedule.scheduledDeparture)
                          .toISOString()
                          .slice(11, 16)}
                        Z
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                        {new Date(f.schedule.scheduledArrival)
                          .toISOString()
                          .slice(11, 16)}
                        Z
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={f.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Runway Surface Status + Open Conflict Feed */}
        <div className="space-y-6">
          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-white">
                Runway Surface Status
              </h2>
              <Link
                to="/runways"
                className="text-[11px] font-mono text-sky-400 hover:underline"
              >
                MANAGE
              </Link>
            </div>
            <div className="space-y-2.5">
              {runways.slice(0, 6).map((rwy) => (
                <div
                  key={rwy._id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#131F36] border border-[#1E2D4A]"
                >
                  <div>
                    <span className="font-mono font-bold text-xs text-white">
                      {rwy.designation}
                    </span>
                    <span className="ml-2 text-[11px] font-mono text-slate-400">
                      ({rwy.airportId?.iataCode}) · {rwy.lengthMeters}m
                    </span>
                  </div>
                  <StatusBadge status={rwy.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-white">
                Recent Conflict Alerts
              </h2>
              <Link
                to="/conflicts"
                className="text-[11px] font-mono text-rose-400 hover:underline"
              >
                TRIAGE ({recentConflicts.length})
              </Link>
            </div>
            {recentConflicts.length === 0 ? (
              <p className="text-xs font-mono text-emerald-400/80 py-3">
                All resource intervals clear. Zero open conflicts.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentConflicts.slice(0, 4).map((c) => (
                  <div
                    key={c._id}
                    className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-rose-300">
                        {c.conflictType}
                      </span>
                      <StatusBadge status={c.severity} />
                    </div>
                    <p className="text-xs text-slate-300">{c.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
