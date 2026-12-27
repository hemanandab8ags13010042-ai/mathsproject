import React, { useState } from 'react';
import { Activity, ArrowRight, Download, GitCompare, Play, Save } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { api } from '../api/client';
import {
  GlassCard,
  SectionHeader,
  StatCard,
  EquationBox,
  StatusBadge,
  DisclaimerBanner,
  ErrorBanner,
  LoadingState,
} from '../components/ui';
import ResponsePlot from '../components/charts/ResponsePlot';
import { ComplexPlanePlot } from '../components/charts/RootPlots';
import {
  ComparisonPlot,
  PhasePortraitPlot,
  ResonanceCurvePlot,
  RootLocusPlot,
} from '../components/charts/AdvancedStabilityPlots';

const REGIME_PRESETS = [
  { label: 'Underdamped (Ex. 4)', mass: 10, damping: 20, stiffness: 100, force: 0, x0: 1, v0: 0, duration: 6 },
  { label: 'Undamped (ζ = 0)', mass: 10, damping: 0, stiffness: 100, force: 0, x0: 1, v0: 0, duration: 6 },
  { label: 'Critically Damped (ζ = 1)', mass: 10, damping: 63.2456, stiffness: 100, force: 0, x0: 1, v0: 0, duration: 6 },
  { label: 'Overdamped (ζ > 1)', mass: 10, damping: 120, stiffness: 100, force: 0, x0: 1, v0: 0, duration: 6 },
  { label: 'Unstable (Neg. Damping)', mass: 10, damping: -6, stiffness: 100, force: 0, x0: 0.4, v0: 0, duration: 6 },
];

export default function StabilityAnalyzerPage() {
  const {
    structureType,
    structParams,
    setStructParams,
    stabilityResult,
    runStabilityAnalysis,
    loading,
    settings,
    navigate,
  } = useSim();

  const [showVelocity, setShowVelocity] = useState(false);
  const [chartTab, setChartTab] = useState('response'); // 'response' | 'phase' | 'resonance' | 'locus' | 'compare'
  const [comparison, setComparison] = useState(null);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState('');

  const handleLoadComparison = async () => {
    setChartTab('compare');
    setLoadingCompare(true);
    setError('');
    try {
      const res = await api.compareDamping({
        mass: Number(structParams.mass),
        stiffness: Number(structParams.stiffness),
        x0: Number(structParams.x0 ?? 1),
        v0: Number(structParams.v0 ?? 0),
        duration: Number(structParams.duration ?? 6),
      });
      setComparison(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCompare(false);
    }
  };

  const handleExportCsv = () => {
    const tr = stabilityResult?.time_response;
    if (!tr?.t?.length) return;
    const rows = ['time_s,displacement_m,velocity_m_s,acceleration_m_s2'];
    for (let i = 0; i < tr.t.length; i++) {
      rows.push(`${tr.t[i]},${tr.displacement[i]},${tr.velocity[i]},${tr.acceleration[i]}`);
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `STRUCTURAX_Response_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleAnalyze = async (override = null, save = false) => {
    const p = override || structParams;
    const m = Number(p.mass);
    const c = Number(p.damping);
    const k = Number(p.stiffness);
    if (!Number.isFinite(m) || m <= 0) {
      setError('Mass (m) must be strictly greater than 0 kg.');
      return;
    }
    if (!Number.isFinite(c) || !Number.isFinite(k)) {
      setError('Damping and stiffness must be valid numbers.');
      return;
    }
    setError('');
    try {
      await runStabilityAnalysis(
        { ...p, mass: m, damping: c, stiffness: k },
        { saveHistory: save, module: 'stability', title: `Stability: m=${m}, c=${c}, k=${k}` }
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const applyPreset = (pr) => {
    const next = { ...structParams, ...pr };
    delete next.label;
    setStructParams(next);
    handleAnalyze(next, false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Dynamic Vibration & Stability • SciPy + SymPy"
        title="Stability Analyzer"
        subtitle="Solve m(d²x/dt²) + c(dx/dt) + kx = F via characteristic roots ms² + cs + k = 0, determine stability from Re(s), and inspect damping response."
        action={
          <button onClick={() => navigate('reports')} className="btn-secondary text-xs py-2">
            Export PDF Report <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      {/* Preset Regimes */}
      <div className="flex flex-wrap gap-2">
        {REGIME_PRESETS.map((pr) => (
          <button
            key={pr.label}
            onClick={() => applyPreset(pr)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              pr.damping < 0
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-200 hover:border-rose-400'
                : pr.damping === 0
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:border-amber-400'
                : 'border-cyan-500/25 bg-navy-900/80 text-cyan-200 hover:border-cyan-400'
            }`}
          >
            {pr.label}
          </button>
        ))}
      </div>

      {/* Input Controls */}
      <GlassCard className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div>
            <label className="eng-label">Mass m (kg)</label>
            <input
              type="number"
              step="any"
              value={structParams.mass}
              onChange={(e) => setStructParams((p) => ({ ...p, mass: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
          <div>
            <label className="eng-label">Damping c (Ns/m)</label>
            <input
              type="number"
              step="any"
              value={structParams.damping}
              onChange={(e) => setStructParams((p) => ({ ...p, damping: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
          <div>
            <label className="eng-label">Stiffness k (N/m)</label>
            <input
              type="number"
              step="any"
              value={structParams.stiffness}
              onChange={(e) => setStructParams((p) => ({ ...p, stiffness: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
          <div>
            <label className="eng-label">Force F₀ (N)</label>
            <input
              type="number"
              step="any"
              value={structParams.force}
              onChange={(e) => setStructParams((p) => ({ ...p, force: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
          <div>
            <label className="eng-label">Harmonic ω (rad/s)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={structParams.force_freq ?? 0}
              onChange={(e) => setStructParams((p) => ({ ...p, force_freq: Number(e.target.value) }))}
              className="eng-input"
              title="0 = constant force; >0 = harmonic excitation F₀·sin(ωt)"
            />
          </div>
          <div>
            <label className="eng-label">Initial x₀ (m)</label>
            <input
              type="number"
              step="0.1"
              value={structParams.x0}
              onChange={(e) => setStructParams((p) => ({ ...p, x0: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
          <div>
            <label className="eng-label">Duration t (s)</label>
            <input
              type="number"
              min="0.5"
              max="60"
              step="0.5"
              value={structParams.duration}
              onChange={(e) => setStructParams((p) => ({ ...p, duration: Number(e.target.value) }))}
              className="eng-input"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showVelocity}
              onChange={(e) => setShowVelocity(e.target.checked)}
              className="rounded border-slate-600 bg-navy-950 text-cyan-500"
            />
            Overlay Velocity v(t) on Response Plot
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportCsv}
              disabled={!stabilityResult?.time_response?.t?.length}
              className="btn-ghost text-xs py-2 px-3"
              title="Export time-response data as CSV for Excel/MATLAB"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              onClick={() => handleAnalyze(null, settings.auto_save_history)}
              disabled={loading.stability}
              className="btn-primary text-xs py-2 px-5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {loading.stability ? 'Analyzing…' : 'Analyze Stability'}
            </button>
            <button
              onClick={() => handleAnalyze(null, true)}
              disabled={loading.stability}
              className="btn-secondary text-xs py-2 px-3"
              title="Save run to database"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </GlassCard>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading.stability && !stabilityResult ? (
        <GlassCard><LoadingState label="Solving differential equation & eigenvalues…" /></GlassCard>
      ) : stabilityResult ? (
        <>
          {/* Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Stability Status"
              value={stabilityResult.stability_status}
              sublabel={`max Re(s) = ${stabilityResult.polynomial?.max_real_part}`}
              icon={Activity}
              accent={
                stabilityResult.stability_status === 'Stable'
                  ? 'emerald'
                  : stabilityResult.stability_status.includes('Marginal')
                  ? 'amber'
                  : 'rose'
              }
            />
            <StatCard
              label="Damping Regime"
              value={stabilityResult.damping_regime}
              sublabel={stabilityResult.critical_damping ? `c_c = ${stabilityResult.critical_damping.toFixed(2)} Ns/m` : 'Non-oscillatory'}
              accent="blue"
            />
            <StatCard
              label="Natural Freq. (ωₙ)"
              value={stabilityResult.natural_frequency_rad_s != null ? `${stabilityResult.natural_frequency_rad_s.toFixed(3)}` : 'N/A'}
              sublabel={stabilityResult.natural_frequency_hz != null ? `rad/s (${stabilityResult.natural_frequency_hz.toFixed(3)} Hz)` : 'Requires k > 0'}
              accent="cyan"
            />
            <StatCard
              label="Damping Ratio (ζ)"
              value={stabilityResult.damping_ratio != null ? stabilityResult.damping_ratio.toFixed(4) : 'N/A'}
              sublabel="ζ = c / (2√mk)"
              accent="amber"
            />
            <StatCard
              label="Peak Displacement"
              value={`${stabilityResult.peak_displacement_m.toFixed(3)} m`}
              sublabel={`Static: ${stabilityResult.static_deflection_m.toFixed(3)} m`}
              accent="violet"
            />
          </div>

          {/* Equations & Roots */}
          <div className="grid lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-6 space-y-3">
              <EquationBox
                label="Governing Equation of Motion"
                equation={stabilityResult.differential_equation}
              />
              <EquationBox
                label="Characteristic Polynomial"
                equation={stabilityResult.characteristic_equation}
              />
              <div className="text-xs text-slate-300 leading-relaxed rounded-xl bg-navy-950/60 border border-slate-800 p-3.5">
                <strong className="text-cyan-300">Physical Meaning:</strong> {stabilityResult.regime_explanation}
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-white text-base">Characteristic Roots (s-Plane)</h3>
                <StatusBadge status={stabilityResult.stability_status} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {stabilityResult.roots.map((r, i) => (
                  <div key={i} className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase text-slate-400">Root s{i + 1}</span>
                      <StatusBadge status={r.classification} />
                    </div>
                    <div className="font-mono text-lg font-bold text-cyan-300">{r.exact}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      ≈ {r.decimal} • Mult: {r.multiplicity}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-2.5 leading-relaxed">
                <strong>Stability Rule:</strong>{' '}
                <span className="text-emerald-300">Stable</span> if all Re(s) &lt; 0 •{' '}
                <span className="text-amber-300">Marginally Stable</span> if simple roots lie on Re(s) = 0 with none in Re(s) &gt; 0 •{' '}
                <span className="text-rose-300">Unstable</span> if any Re(s) &gt; 0.
              </div>
            </GlassCard>
          </div>

          {/* Interactive Dynamic Analysis Studio Tabs */}
          <GlassCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-700/80 bg-navy-950/75 p-1 gap-1">
                {[
                  { id: 'response', label: 'Time Response' },
                  { id: 'phase', label: 'Phase Portrait' },
                  { id: 'resonance', label: 'Resonance (DAF)' },
                  { id: 'locus', label: 'Root Locus (c Sweep)' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setChartTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      chartTab === t.id
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
                <button
                  onClick={handleLoadComparison}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    chartTab === 'compare'
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  Compare Regimes
                </button>
              </div>
              {stabilityResult.frequency_response?.peak_daf != null && chartTab === 'resonance' && (
                <span className="text-xs font-mono text-amber-300">
                  Peak DAF = {stabilityResult.frequency_response.peak_daf.toFixed(2)}×
                </span>
              )}
            </div>

            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7">
                {chartTab === 'response' && (
                  <ResponsePlot stability={stabilityResult} showVelocity={showVelocity} height={335} />
                )}
                {chartTab === 'phase' && (
                  <PhasePortraitPlot stability={stabilityResult} height={335} />
                )}
                {chartTab === 'resonance' && (
                  stabilityResult.frequency_response ? (
                    <ResonanceCurvePlot freqResponse={stabilityResult.frequency_response} height={335} />
                  ) : (
                    <div className="h-[335px] flex items-center justify-center text-xs text-slate-400">
                      Resonance plot requires k &gt; 0 and ζ ≥ 0.
                    </div>
                  )
                )}
                {chartTab === 'locus' && (
                  stabilityResult.root_locus ? (
                    <RootLocusPlot rootLocus={stabilityResult.root_locus} height={335} />
                  ) : (
                    <div className="h-[335px] flex items-center justify-center text-xs text-slate-400">
                      Root locus damping sweep requires k &gt; 0.
                    </div>
                  )
                )}
                {chartTab === 'compare' && (
                  loadingCompare ? (
                    <LoadingState label="Computing 3 damping regimes…" />
                  ) : comparison ? (
                    <ComparisonPlot comparison={comparison} height={335} />
                  ) : (
                    <div className="h-[335px] flex items-center justify-center text-xs text-slate-400">
                      Click Compare Regimes (requires m &gt; 0 and k &gt; 0).
                    </div>
                  )
                )}
              </div>
              <div className="lg:col-span-5">
                <ComplexPlanePlot roots={stabilityResult.roots} title="s-Plane Pole Locations" height={335} />
              </div>
            </div>
          </GlassCard>

          {/* Step-by-Step Derivation */}
          <GlassCard className="space-y-2.5">
            <h3 className="font-display font-bold text-white text-base">Analytical Derivation Steps</h3>
            <ol className="grid md:grid-cols-2 gap-2.5 text-xs text-slate-300">
              {stabilityResult.steps.map((s, idx) => (
                <li key={idx} className="flex gap-2.5 rounded-lg bg-navy-950/65 border border-slate-800 px-3 py-2.5">
                  <span className="font-mono font-bold text-cyan-400 shrink-0">{idx + 1}.</span>
                  <span className="leading-relaxed">{s}</span>
                </li>
              ))}
            </ol>
          </GlassCard>

          <DisclaimerBanner />
        </>
      ) : null}
    </div>
  );
}
