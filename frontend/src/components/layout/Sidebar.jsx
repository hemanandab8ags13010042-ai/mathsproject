import React from 'react';
import {
  Activity,
  Box,
  Calculator,
  FileText,
  FlaskConical,
  Home,
  LayoutDashboard,
  Settings,
  Sigma,
  Waves,
  X,
} from 'lucide-react';
import { useSim } from '../../context/SimContext';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'designer', label: 'Structure Designer', icon: Box },
  { id: 'equations', label: 'Equation Formation', icon: Sigma },
  { id: 'roots', label: 'Root Analyzer', icon: Calculator },
  { id: 'transformations', label: 'Transformation Lab', icon: FlaskConical },
  { id: 'stability', label: 'Stability Analyzer', icon: Activity },
  { id: 'visualizer', label: 'Live Visualization', icon: Waves },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { activePage, setActivePage, setView, backendOnline, stats } = useSim();

  const handleSelect = (id) => {
    setActivePage(id);
    if (onClose) onClose();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden no-print"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-navy-950/95 border-r border-cyan-500/15 backdrop-blur-xl flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <button
            onClick={() => setView('landing')}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center shadow-glow">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M3 19h18M4 19L12 5l8 14M8 19l4-7 4 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <div className="font-display font-bold tracking-wider text-white text-base leading-none">
                STRUCTURAX
              </div>
              <div className="text-[10px] font-mono text-cyan-400 tracking-widest mt-1">
                SIMULATOR v2.0
              </div>
            </div>
          </button>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-widest text-slate-500">
            Simulation Modules
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/25 to-cyan-500/15 text-cyan-200 border border-cyan-500/35 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
                {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-cyanGlow" />}
              </button>
            );
          })}
        </nav>

        {/* Bottom Status & Home */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <div className="rounded-xl bg-navy-900/80 border border-slate-800 px-3 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Math Engine</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendOnline === true
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : backendOnline === false
                      ? 'bg-rose-400'
                      : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <span className={backendOnline ? 'text-emerald-300' : backendOnline === false ? 'text-rose-300' : 'text-amber-300'}>
                  {backendOnline ? 'SymPy Live' : backendOnline === false ? 'Offline' : 'Connecting'}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-500 font-mono">
              <span>DB: {stats.database_backend || 'SQLITE'}</span>
              <span>{stats.total_simulations} runs</span>
            </div>
          </div>

          <button
            onClick={() => setView('landing')}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition"
          >
            <Home className="w-3.5 h-3.5" />
            Back to Landing Page
          </button>
        </div>
      </aside>
    </>
  );
}
