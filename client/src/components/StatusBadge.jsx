const STATUS_STYLES = {
  OPERATIONAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  AVAILABLE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  AIRWORTHY: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  SCHEDULED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  ARRIVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  RESOLVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',

  IN_FLIGHT: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  DEPARTED: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  BOARDING: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  OCCUPIED: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  IN_PROGRESS: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  ACKNOWLEDGED: 'bg-amber-500/15 text-amber-300 border-amber-500/30',

  DELAYED: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  RESTRICTED: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  MAINTENANCE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  UNDER_MAINTENANCE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  DUE_SOON: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  HIGH: 'bg-orange-500/15 text-orange-300 border-orange-500/30',

  CRITICAL: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  OPEN: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  CLOSED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  GROUNDED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  AOG: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-700/40 text-slate-300 border-slate-600/40';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold tracking-wider border ${style}`}
    >
      {status?.replace(/_/g, ' ')}
    </span>
  );
};