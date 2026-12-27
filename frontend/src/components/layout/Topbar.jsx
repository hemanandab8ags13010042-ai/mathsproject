import React from 'react';
import { Menu, RotateCcw, FileDown, Sparkles } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { useSim } from '../../context/SimContext';
import { StatusBadge } from '../ui';

export default function Topbar({ onOpenMenu }) {
  const { activePage, navigate, stabilityResult, polyResult, resetSimulation } = useSim();
  const current = NAV_ITEMS.find((i) => i.id === activePage) || NAV_ITEMS[0];
  const stabStatus = stabilityResult?.stability_status || polyResult?.stability_status || 'N/A';

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-cyan-500/15 bg-navy-950/85 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMenu}
          className="lg:hidden p-2 rounded-lg border border-slate-700/80 text-slate-300 hover:text-white"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg font-bold text-white truncate">{current.label}</h1>
            <StatusBadge status={stabStatus} />
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 font-mono truncate">
            Theory of Equations II • Smart Structural Analysis &amp; Polynomial Simulation
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={resetSimulation}
          className="btn-ghost py-1.5 px-2.5 text-xs"
          title="Reset simulator to default parameters"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>
        <button
          onClick={() => navigate('transformations')}
          className="hidden sm:inline-flex btn-secondary py-1.5 px-3 text-xs"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Lab</span>
        </button>
        <button
          onClick={() => navigate('reports')}
          className="btn-primary py-1.5 px-3 text-xs"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Report</span>
        </button>
      </div>
    </header>
  );
}
