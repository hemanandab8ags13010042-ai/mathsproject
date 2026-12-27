import React, { useState } from 'react';
import { ArrowRight, Calculator, Play, Save, Sigma } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { GlassCard, SectionHeader, EquationBox, ErrorBanner, StatusBadge } from '../components/ui';

export default function EquationFormationPage() {
  const {
    structParams,
    polyEquation,
    setPolyEquation,
    polyCoeffs,
    setPolyCoeffs,
    polyVar,
    setPolyVar,
    polyResult,
    runPolynomialAnalysis,
    runStabilityAnalysis,
    loading,
    settings,
    navigate,
  } = useSim();

  const [mode, setMode] = useState('structural'); // 'structural' | 'equation' | 'coefficients'
  const [m, setM] = useState(structParams.mass);
  const [c, setC] = useState(structParams.damping);
  const [k, setK] = useState(structParams.stiffness);
  const [degree, setDegree] = useState(3);
  const [manualCoeffs, setManualCoeffs] = useState([1, -6, 11, -6, 0, 0]);
  const [eqInput, setEqInput] = useState(polyEquation);
  const [error, setError] = useState('');

  const handleDegreeChange = (deg) => {
    setDegree(deg);
    if (deg === 2) setManualCoeffs([1, -5, 6, 0, 0, 0]);
    if (deg === 3) setManualCoeffs([1, -6, 11, -6, 0, 0]);
    if (deg === 4) setManualCoeffs([1, 0, -5, 0, 4, 0]);
    if (deg === 5) setManualCoeffs([1, -3, -5, 15, 4, -12]);
  };

  const handleGenerate = async (save = false) => {
    setError('');
    try {
      if (mode === 'structural') {
        const mv = Number(m);
        const cv = Number(c);
        const kv = Number(k);
        if (!Number.isFinite(mv) || mv <= 0) {
          setError('Mass (m) must be strictly positive (> 0 kg).');
          return;
        }
        await runPolynomialAnalysis({
          coefficients: [mv, cv, kv],
          variable: 's',
          saveHistory: save,
          module: 'equation',
          title: `Characteristic Eq: ${mv}s² + ${cv}s + ${kv} = 0`,
        });
        await runStabilityAnalysis(
          { ...structParams, mass: mv, damping: cv, stiffness: kv },
          { silent: true }
        );
      } else if (mode === 'equation') {
        await runPolynomialAnalysis({
          equation: eqInput,
          saveHistory: save,
          module: 'equation',
          title: `Equation: ${eqInput}`,
        });
      } else {
        const slice = manualCoeffs.slice(0, degree + 1).map((v) => Number(v));
        if (slice.some((v) => !Number.isFinite(v))) {
          setError('All polynomial coefficients must be valid numbers.');
          return;
        }
        await runPolynomialAnalysis({
          coefficients: slice,
          variable: polyVar || 'x',
          saveHistory: save,
          module: 'equation',
        });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Symbolic Formation • SymPy"
        title="Equation Formation"
        subtitle="Generate characteristic equations from a mass-spring-damper system (ms² + cs + k = 0) or manually define polynomial equations up to degree 5."
        action={
          <div className="flex gap-2">
            <button onClick={() => navigate('roots')} className="btn-secondary text-xs py-2">
              <Calculator className="w-3.5 h-3.5" /> Analyze Roots
            </button>
          </div>
        }
      />

      {/* Mode Switch */}
      <div className="inline-flex rounded-xl border border-slate-700/80 bg-navy-900/80 p-1 gap-1">
        {[
          { id: 'structural', label: 'Structural (ms² + cs + k = 0)' },
          { id: 'equation', label: 'Type Equation String' },
          { id: 'coefficients', label: 'Manual Coefficients (Deg 1–5)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setMode(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition ${
              mode === t.id
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Input Panel */}
        <GlassCard className="lg:col-span-5 space-y-4">
          {mode === 'structural' && (
            <>
              <div>
                <h3 className="font-display font-bold text-white text-base">SDOF Mass-Spring-Damper Model</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Enter physical parameters to form the homogeneous characteristic polynomial:
                  <span className="font-mono text-cyan-300 ml-1">ms² + cs + k = 0</span>
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="eng-label">Mass (m) [kg]</label>
                  <input type="number" step="any" value={m} onChange={(e) => setM(e.target.value)} className="eng-input" />
                </div>
                <div>
                  <label className="eng-label">Damping Coefficient (c) [Ns/m]</label>
                  <input type="number" step="any" value={c} onChange={(e) => setC(e.target.value)} className="eng-input" />
                </div>
                <div>
                  <label className="eng-label">Spring Stiffness (k) [N/m]</label>
                  <input type="number" step="any" value={k} onChange={(e) => setK(e.target.value)} className="eng-input" />
                </div>
              </div>
            </>
          )}

          {mode === 'equation' && (
            <>
              <div>
                <h3 className="font-display font-bold text-white text-base">Symbolic Polynomial Input</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Supports <code className="text-cyan-300">^</code>, Unicode superscripts, implicit multiplication, and degree up to 5.
                </p>
              </div>
              <div>
                <label className="eng-label">Polynomial Equation</label>
                <input
                  type="text"
                  value={eqInput}
                  onChange={(e) => setEqInput(e.target.value)}
                  placeholder="e.g. x^3 - 6x^2 + 11x - 6 = 0"
                  className="eng-input text-base"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {['x^3 - 6x^2 + 11x - 6 = 0', 'x^2 + 1 = 0', 'x^2 - 5 = 0', 'x^5 - 5x^3 + 4x = 0'].map((ex) => (
                  <button
                    key={ex}
                    onClick={() => setEqInput(ex)}
                    className="rounded-lg border border-slate-700 bg-navy-950/70 px-2.5 py-1 font-mono text-[11px] text-cyan-300 hover:border-cyan-400"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </>
          )}

          {mode === 'coefficients' && (
            <>
              <div>
                <h3 className="font-display font-bold text-white text-base">Manual Coefficient Builder</h3>
                <p className="text-xs text-slate-400 mt-1">Choose degree 1–5 and edit descending coefficients.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="eng-label mb-0 mr-2">Degree:</span>
                {[1, 2, 3, 4, 5].map((d) => (
                  <button
                    key={d}
                    onClick={() => handleDegreeChange(d)}
                    className={`w-9 h-9 rounded-lg font-mono text-sm font-bold border transition ${
                      degree === d
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'border-slate-700 bg-navy-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: degree + 1 }).map((_, idx) => {
                  const power = degree - idx;
                  return (
                    <div key={idx}>
                      <label className="eng-label">
                        {power === 0 ? 'Const (aₙ)' : `Coeff ${polyVar || 'x'}${power > 1 ? `^${power}` : ''}`}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={manualCoeffs[idx]}
                        onChange={(e) => {
                          const next = [...manualCoeffs];
                          next[idx] = e.target.value;
                          setManualCoeffs(next);
                        }}
                        className="eng-input"
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => handleGenerate(settings.auto_save_history)}
              disabled={loading.poly}
              className="btn-primary flex-1 text-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {loading.poly ? 'Forming Equation…' : 'Generate Polynomial'}
            </button>
            <button onClick={() => handleGenerate(true)} disabled={loading.poly} className="btn-secondary text-xs px-3" title="Save to DB">
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>
        </GlassCard>

        {/* Output Panel */}
        <div className="lg:col-span-7 space-y-4">
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sigma className="w-4 h-4 text-cyan-400" />
                <h3 className="font-display font-bold text-white text-base">Formed Polynomial Equation</h3>
              </div>
              {polyResult && <StatusBadge status={polyResult.stability_status} />}
            </div>

            <EquationBox
              label={polyResult ? `Degree ${polyResult.degree} • Variable ${polyResult.variable}` : 'Equation'}
              equation={polyResult?.equation || '—'}
              sublabel={polyResult ? `Symbolic method: ${polyResult.method}` : ''}
            />

            {/* Coefficients Grid */}
            {polyResult?.coefficients_exact?.length > 0 && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Descending Coefficients
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {polyResult.coefficients_exact.map((co, i) => {
                    const p = polyResult.degree - i;
                    return (
                      <div key={i} className="rounded-lg border border-slate-800 bg-navy-950/80 p-2.5 text-center">
                        <div className="text-[10px] font-mono text-slate-500">
                          {p === 0 ? 'const' : `${polyResult.variable}${p > 1 ? `^${p}` : ''}`}
                        </div>
                        <div className="font-mono text-sm font-bold text-cyan-300 mt-0.5">{co}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Structural Correspondence Hint */}
            {polyResult?.structural_hint?.applicable && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-100">
                <div className="font-semibold text-blue-300 mb-1">Corresponding Structural Model Detected</div>
                <p>{polyResult.structural_hint.interpretation}</p>
                <p className="font-mono mt-1 text-cyan-200">
                  m = {polyResult.structural_hint.m} kg &nbsp;|&nbsp; c = {polyResult.structural_hint.c} Ns/m &nbsp;|&nbsp; k = {polyResult.structural_hint.k} N/m
                </p>
              </div>
            )}

            {/* Derivation Steps */}
            {polyResult?.steps?.length > 0 && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Mathematical Derivation
                </div>
                <ol className="space-y-2 text-xs text-slate-300">
                  {polyResult.steps.map((st, idx) => (
                    <li key={idx} className="flex gap-2.5 rounded-lg bg-navy-950/60 border border-slate-800/80 px-3 py-2">
                      <span className="font-mono font-bold text-cyan-400 shrink-0">{idx + 1}.</span>
                      <span className="leading-relaxed">{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button onClick={() => navigate('roots')} className="btn-secondary text-xs">
                Inspect Exact Roots <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => navigate('transformations')} className="btn-ghost text-xs">
                Send to Transformation Lab <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
