import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Plane,
  CalendarClock,
  Building2,
  GitBranch,
  DoorOpen,
  RefreshCw,
  Wrench,
  AlertTriangle,
  Gauge,
  Sparkles,
  FlaskConical,
  Map,
  BarChart3,
  Bell,
  LogOut,
  Radar,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useOperations } from '../context/OperationsContext';

const NAV_SECTIONS = [
  {
    title: 'COMMAND & CONTROL',
    items: [
      { to: '/', label: 'AOCC Dashboard', icon: LayoutDashboard },
      { to: '/scheduler', label: 'Flight Scheduler', icon: CalendarClock },
      { to: '/flights', label: 'Flight Operations', icon: Plane },
      { to: '/conflicts', label: 'Conflict Center', icon: AlertTriangle, badgeKey: 'conflicts' },
    ],
  },
  {
    title: 'INFRASTRUCTURE & FLEET',
    items: [
      { to: '/airports', label: 'Airports', icon: Building2 },
      { to: '/runways', label: 'Runways', icon: GitBranch },
      { to: '/gates-stands', label: 'Gates & Stands', icon: DoorOpen },
      { to: '/fleet', label: 'Aircraft Fleet', icon: Plane },
    ],
  },
  {
    title: 'GROUND & MAINTENANCE',
    items: [
      { to: '/turnarounds', label: 'Turnaround Ops', icon: RefreshCw },
      { to: '/maintenance', label: 'Maintenance & Closures', icon: Wrench },
      { to: '/capacity', label: 'Capacity Monitor', icon: Gauge },
    ],
  },
  {
    title: 'INTELLIGENCE & NETWORK',
    items: [
      { to: '/recommender', label: 'Resource Advisor', icon: Sparkles },
      { to: '/simulator', label: 'Disruption Simulator', icon: FlaskConical },
      { to: '/network-map', label: 'Network & Telemetry', icon: Map },
      { to: '/analytics', label: 'Reports & Analytics', icon: BarChart3 },
    ],
  },
];

export const OperationsLayout = () => {
  const { user, logout } = useAuth();
  const {
    airports,
    selectedAirportId,
    setSelectedAirportId,
    notifications,
    openConflictsCount,
    liveBanner,
    setLiveBanner,
  } = useOperations();

  const [now, setNow] = useState(new Date());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const utcTime = now.toISOString().slice(11, 19) + ' UTC';
  const istTime =
    now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' IST';

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#070D19] text-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left AOCC Navigation Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0E1729] border-r border-[#1E2D4A] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E2D4A]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
              <Radar className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="font-bold tracking-wide text-white leading-none">VayuView</div>
              <div className="text-[10px] font-mono text-sky-400 tracking-widest mt-1">AOCC PLATFORM</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="px-3 mb-2 text-[10px] font-mono font-semibold tracking-widest text-slate-500">
                {section.title}
              </div>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-[#131F36]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badgeKey === 'conflicts' && openConflictsCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          {openConflictsCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#1E2D4A] bg-[#0B1221]">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-200 truncate">{user?.fullName}</div>
              <div className="text-[10px] font-mono text-sky-400 truncate">{user?.role}</div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#0E1729]/90 backdrop-blur border-b border-[#1E2D4A] px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-[#131F36]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-mono text-slate-400">SECTOR:</span>
              <select
                value={selectedAirportId}
                onChange={(e) => setSelectedAirportId(e.target.value)}
                className="bg-[#131F36] border border-[#1E2D4A] rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-500"
              >
                <option value="">ALL AIRPORTS (NETWORK)</option>
                {airports.map((ap) => (
                  <option key={ap._id} value={ap._id}>
                    {ap.iataCode} / {ap.icaoCode} — {ap.city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#070D19] border border-[#1E2D4A] font-mono text-xs tabular-nums">
              <span className="text-sky-400 font-semibold">{utcTime}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-300">{istTime}</span>
            </div>

            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="relative p-2 rounded-lg bg-[#131F36] border border-[#1E2D4A] text-slate-300 hover:text-white"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-mono font-bold flex items-center justify-center text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {liveBanner && (
          <div className="bg-sky-500/15 border-b border-sky-500/30 px-6 py-2 flex items-center justify-between text-xs text-sky-200">
            <span className="font-mono">LIVE TELEMETRY EVENT: {liveBanner.message}</span>
            <button onClick={() => setLiveBanner(null)} className="text-sky-300 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Right Slide-Over Notification Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setDrawerOpen(false)}>
          <div
            className="w-full max-w-md bg-[#0E1729] border-l border-[#1E2D4A] h-full flex flex-col p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
              <h2 className="font-semibold text-white">Operational Alerts ({notifications.length})</h2>
              <button onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No active operational alerts.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n._id} className="p-3 rounded-lg bg-[#131F36] border border-[#1E2D4A] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-sky-400">{n.category}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(n.createdAt).toISOString().slice(11, 16)} UTC
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-100">{n.title}</div>
                    <p className="text-xs text-slate-400">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};