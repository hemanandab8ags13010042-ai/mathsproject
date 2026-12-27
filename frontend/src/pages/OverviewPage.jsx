import React from 'react';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  Database,
  History,
  Layers,
  Sigma,
  Trash2,
} from 'lucide-react';
import { useSim } from '../context/SimContext';
import { GlassCard, SectionHeader, StatCard, StatusBadge, EmptyState, DisclaimerBanner } from '../components/ui';
import { ComplexPlanePlot } from '../components/charts/RootPlots';
import ResponsePlot from '../components/charts/ResponsePlot';
import { SAMPLE_SIMULATIONS, STRUCTURE_PRESETS } from '../data/samples';

export default function OverviewPage() {
  const {
    stats,
    history,
    structureType,
    polyResult,
    stabilityResult,
    navigate,
    loadSample,
    deleteHistory,
  } = useSim();

  const activePreset = STRUCTURE_PRESETS[structureType] || STRUCTURE_PRESETS.msd;
  const activePoly = polyResult || stabilityResult?.polynomial;
  const activeStab = stabilityResult?.stability_status || activePoly?.stability_status || 'N/A';

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Dashboard Telemetry"
        title="Simulation Overview"
        subtitle="Live summary of your active polynomial equation, structural model, root distribution, stability classification, and persisted SQLite simulation history."
        action={
          <button onClick={() => navigate('designer')} className="btn-primary text-xs py-2">
            <Box className="w-3.5 h-3.5" />
            Design Structure
          </button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Simulations"
          value={stats.total_simulations ?? history.length}
          sublabel={`Stored in ${stats.database_backend || 'SQLITE'}`}
          icon={Database}
          accent="blue"
        />
        <StatCard
          label="Structural Model"
          value={activePreset.name}
          sublabel={activePreset.subtitle}
          icon={Box}
          accent="cyan"
        />
        <StatCard
          label="Polynomial Degree"
          value={activePoly ? `Deg ${activePoly.degree}` : '—'}
          sublabel={activePoly?.equation || 'No equation yet'}
          icon={Sigma}
          accent="violet"
        />
        <StatCard
          label="Real Roots"
          value={activePoly ? activePoly.real_root_count : '—'}
          sublabel="With multiplicity"
          icon={Calculator}
          accent="cyan"
        />
        <StatCard
          label="Complex Roots"
          value={activePoly ? activePoly.complex_root_count : '—'}
          sublabel={`${activePoly?.conjugate_pair_count ?? 0} conjugate pair(s)`}
          icon={Layers}
          accent="violet"
        />
        <StatCard
          label="Stability Status"
          value={activeStab}
          sublabel={stabilityResult?.damping_regime || 'From Re(s)'}
          icon={Activity}
          accent={activeStab === 'Stable' ? 'emerald' : activeStab.includes('Marginal') ? 'amber' : 'rose'}
        />
      </div>

      {/* Live Analytical Snapshot Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <GlassCard>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-display font-bold text-white text-base">Active Complex Plane</h3>
              <p className="text-xs text-slate-400 font-mono">{activePoly?.equation || '—'}</p>
            </div>
            <button onClick={() => navigate('roots')} className="btn-ghost text-xs py-1 px-2.5">
              Root Analyzer <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {activePoly?.roots?.length ? (
            <ComplexPlanePlot roots={activePoly.roots} height={280} />
          ) : (
            <EmptyState title="No active polynomial" description="Run a polynomial calculation or load a sample simulation below." />
          )}
        </GlassCard>

        <GlassCard>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-display font-bold text-white text-base">Dynamic Displacement Preview</h3>
              <p className="text-xs text-slate-400 font-mono">{stabilityResult?.characteristic_equation || '—'}</p>
            </div>
            <button onClick={() => navigate('stability')} className="btn-ghost text-xs py-1 px-2.5">
              Stability Lab <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {stabilityResult?.time_response?.t?.length ? (
            <ResponsePlot stability={stabilityResult} height={280} />
          ) : (
            <EmptyState title="No vibration data" description="Simulate a structural model to view time-domain response." />
          )}
        </GlassCard>
      </div>

      {/* Sample Library */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-white text-base">One-Click Sample Simulation Library</h3>
            <p className="text-xs text-slate-400">Load curated Theory of Equations II examples directly into the simulator.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {SAMPLE_SIMULATIONS.map((sample) => (
            <div
              key={sample.id}
              className="rounded-xl border border-slate-700/75 bg-navy-950/75 p-4 flex flex-col justify-between gap-3 hover:border-cyan-500/40 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                    {sample.category}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{sample.badge}</span>
                </div>
                <div className="font-mono text-sm font-semibold text-white mt-1.5">
                  {sample.displayEquation}
                </div>
                <div className="text-[11px] text-emerald-300 font-mono mt-1">
                  Roots: {sample.expectedRoots}
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{sample.description}</p>
              </div>
              <button
                onClick={() => loadSample(sample, true)}
                className="btn-secondary w-full py-1.5 text-xs"
              >
                Load Example
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Recent Simulation History Table */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <h3 className="font-display font-bold text-white text-base">Recent Simulation History</h3>
          </div>
          <span className="text-xs font-mono text-slate-400">{history.length} record(s)</span>
        </div>

        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No saved simulations yet"
            description="Run any polynomial, transformation, or stability simulation with history saving enabled."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 px-3">Module</th>
                  <th className="py-2.5 px-3">Polynomial</th>
                  <th className="py-2.5 px-3 text-center">Deg</th>
                  <th className="py-2.5 px-3 text-center">Roots (R/C)</th>
                  <th className="py-2.5 px-3">Stability</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {history.slice(0, 12).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 pr-4 font-medium text-slate-200 max-w-[200px] truncate">{row.title}</td>
                    <td className="py-2.5 px-3 font-mono uppercase text-[10px] text-cyan-300">{row.module}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">{row.polynomial_display}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-300">{row.degree}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-300">
                      {row.real_root_count} / {row.complex_root_count}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={row.stability_status} />
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 font-mono whitespace-nowrap">
                      {(row.created_at || '').slice(0, 10)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        onClick={() => deleteHistory(row.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <DisclaimerBanner />
    </div>
  );
}
