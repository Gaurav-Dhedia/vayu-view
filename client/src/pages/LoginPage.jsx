import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radar, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ROLES = [
  { label: 'Super Admin', email: 'admin@vayuops.in' },
  { label: 'BOM Airport Admin', email: 'bom.admin@vayuops.in' },
  { label: 'Flight Ops Manager', email: 'ops@vayuops.in' },
  { label: 'Maintenance Chief', email: 'maint@vayuops.in' },
  { label: 'Airline Dispatch', email: 'dispatch@vayujet.in' },
  { label: 'Ops Analyst', email: 'analyst@vayuops.in' },
];

export const LoginPage = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@vayuops.in');
  const [password, setPassword] = useState('VayuOps@2026');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Check credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-[#070D19] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0E1729] border border-[#1E2D4A] rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
            <Radar className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">VayuView AOCC</h1>
            <p className="text-xs font-mono text-sky-400">AVIATION RESOURCE & FLIGHT CONTROL</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1.5">OPERATOR EMAIL</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#131F36] border border-[#1E2D4A] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1.5">ACCESS PASSWORD</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#131F36] border border-[#1E2D4A] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Enter Operations Center'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#1E2D4A]">
          <div className="text-[10px] font-mono text-slate-500 mb-2.5">QUICK ROLE PRESETS (PASSWORD: VayuOps@2026)</div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ROLES.map((preset) => (
              <button
                key={preset.email}
                type="button"
                onClick={() => {
                  setEmail(preset.email);
                  setPassword('VayuOps@2026');
                }}
                className="text-left px-2.5 py-1.5 rounded bg-[#131F36] hover:bg-[#192846] border border-[#1E2D4A] text-xs text-slate-300 truncate"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};