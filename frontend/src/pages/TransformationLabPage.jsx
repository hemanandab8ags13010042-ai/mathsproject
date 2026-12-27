import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, FlaskConical, Play, Repeat, Save } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { GlassCard, SectionHeader, ErrorBanner, LoadingState, StatusBadge } from '../components/ui';
import TransformPlot from '../components/charts/TransformPlot';
import KatexMath from '../components/ui/KatexMath';

const TRANSFORMS = [
  { id: 'reciprocal', label: 'Reciprocal', math: 'α → 1/α', desc: 'Substitutes x → 1/y and reverses coefficients (handles zero roots explicitly).' },
  { id: 'negative', label: 'Negative', math: 'α → −α', desc: 'Substitutes x → −y to reflect all roots across the imaginary axis.' },
  { id: 'shift', label: 'Shifting', math: 'α → α + a', desc: 'Computes P(y − a) = 0 so every root translates horizontally by a.' },
  { id: 'scale', label: 'Scaling', math: 'α → kα', desc: 'Computes kⁿ·P(y/k) = 0 so every root scales by factor k (k ≠ 0).' },
];

export default function TransformationLabPage() {
  const {
    polyEquation,
    transformResult,
    runTransformation,
    loading,
    settings,
    navigate,
  } = useSim();

  const [eqInput, setEqInput] = useState(polyEquation || 'x^3 - 6x^2 + 11x - 6 = 0');
  const [selected, setSelected] = useState('shift');
  const [shiftA, setShiftA] = useState('2');
  const [scaleK, setScaleK] = useState('2');
  const [chain, setChain] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (polyEquation) setEqInput(polyEquation);
  }, [polyEquation]);

  const handleChainTransformed = () => {
    if (!transformResult?.transformed?.equation) return;
    const asciiEq = transformResult.transformed.equation
      .replace(/−/g, '-')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/⁴/g, '^4')
      .replace(/⁵/g, '^5');
    setChain((prev) => [
      ...prev.slice(-4),
      `${transformResult.rule_label}`,
    ]);
    setEqInput(asciiEq);
  };

  const handleApply = async (overrideType = null, eqOverride = null, save = false) => {
    const tType = overrideType || selected;
    const eq = (eqOverride ?? eqInput).trim();
    if (!eq) {
      setError('Enter a polynomial equation before applying a transformation.');
      return;
    }
    let param;
    if (tType === 'shift') {
      if (shiftA === '' || !Number.isFinite(Number(shiftA))) {
        setError('Enter a valid real shift value a.');
        return;
      }
      param = Number(shiftA);
    } else if (tType === 'scale') {
      if (scaleK === '' || !Number.isFinite(Number(scaleK)) || Number(scaleK) === 0) {
        setError('Scale factor k must be a non-zero real number.');
        return;
      }
      param = Number(scaleK);
    }
    setError('');
    try {
      await runTransformation({
        transformation: tType,
        parameter: param,
        equation: eq,
        saveHistory: save,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Theory of Equations II • Flagship Lab"
        title="Polynomial Transformation Lab"
        subtitle="Apply true symbolic algebraic substitutions — never superficial display edits — to inspect how coefficients, polynomial degree, and root positions transform together."
        action={
          <button onClick={() => navigate('reports')} className="btn-secondary text-xs py-2">
            Export to PDF <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      {/* Transformation Selector Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {TRANSFORMS.map((t) => {
          const active = selected === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSelected(t.id)}
              className={`rounded-2xl p-4 text-left border transition-all ${
                active
                  ? 'border-cyan-400 bg-gradient-to-br from-blue-600/20 to-cyan-500/12 shadow-cyanGlow'
                  : 'border-slate-800 bg-navy-900/75 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-white text-sm">{t.label}</span>
                <span className={`font-mono text-xs px-2 py-0.5 rounded-md ${active ? 'bg-cyan-500/25 text-cyan-200' : 'bg-slate-800 text-slate-300'}`}>
                  {t.math}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">{t.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <GlassCard className="space-y-4">
        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label className="eng-label">Original Polynomial Equation P(x) = 0</label>
            <input
              type="text"
              value={eqInput}
              onChange={(e) => setEqInput(e.target.value)}
              className="eng-input text-base"
              placeholder="x^3 - 6x^2 + 11x - 6 = 0"
            />
          </div>

          {selected === 'shift' && (
            <div className="md:col-span-3">
              <label className="eng-label">Shift Value (<span className="normal-case">a</span>) for <span className="normal-case font-mono">α → α + a</span></label>
              <input
                type="number"
                step="any"
                value={shiftA}
                onChange={(e) => setShiftA(e.target.value)}
                className="eng-input text-base"
              />
            </div>
          )}

          {selected === 'scale' && (
            <div className="md:col-span-3">
              <label className="eng-label">Scale Factor (<span className="normal-case">k ≠ 0</span>) for <span className="normal-case font-mono">α → kα</span></label>
              <input
                type="number"
                step="any"
                value={scaleK}
                onChange={(e) => setScaleK(e.target.value)}
                className="eng-input text-base"
              />
            </div>
          )}

          <div className={`${selected === 'shift' || selected === 'scale' ? 'md:col-span-3' : 'md:col-span-6'} flex gap-2`}>
            <button
              onClick={() => handleApply(null, null, settings.auto_save_history)}
              disabled={loading.transform}
              className="btn-primary flex-1 text-xs py-2.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {loading.transform ? 'Transforming…' : 'Apply Transformation'}
            </button>
            <button
              onClick={() => handleApply(null, null, true)}
              disabled={loading.transform}
              className="btn-secondary text-xs py-2.5 px-3"
              title="Save transformation to history"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Helpful zero-root & example chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
          <span className="text-slate-400">Test Cases:</span>
          <button
            onClick={() => {
              const ex = 'x^3 - 6x^2 + 11x - 6 = 0';
              setEqInput(ex);
              handleApply(selected, ex, false);
            }}
            className="rounded-lg border border-slate-700 bg-navy-950/75 px-2.5 py-1 font-mono text-cyan-300 hover:border-cyan-400"
          >
            x³ − 6x² + 11x − 6 = 0
          </button>
          <button
            onClick={() => {
              const ex = 'x^3 - 3x^2 + 2x = 0';
              setEqInput(ex);
              setSelected('reciprocal');
              handleApply('reciprocal', ex, false);
            }}
            className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-amber-200 hover:border-amber-400"
          >
            x³ − 3x² + 2x = 0 (Reciprocal w/ Zero Root!)
          </button>
          <button
            onClick={() => {
              const ex = '10s^2 + 20s + 100 = 0';
              setEqInput(ex);
              handleApply(selected, ex, false);
            }}
            className="rounded-lg border border-slate-700 bg-navy-950/75 px-2.5 py-1 font-mono text-violet-300 hover:border-violet-400"
          >
            10s² + 20s + 100 = 0
          </button>
        </div>
      </GlassCard>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading.transform && !transformResult ? (
        <GlassCard><LoadingState label="Computing algebraic transformation via SymPy…" /></GlassCard>
      ) : transformResult ? (
        <>
          {/* Chain breadcrumb & Palindromic indicator */}
          {(chain.length > 0 || transformResult.reciprocal_info?.is_self_reciprocal) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {chain.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-navy-900/80 px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                  <span className="text-slate-400">Chain:</span>
                  {chain.map((step, i) => (
                    <span key={i} className="inline-flex items-center gap-1">
                      <span>{step}</span>
                      {i < chain.length - 1 && <span className="text-slate-500">→</span>}
                    </span>
                  ))}
                  <button onClick={() => setChain([])} className="ml-2 text-slate-400 hover:text-white">×</button>
                </div>
              )}
              {transformResult.reciprocal_info?.is_self_reciprocal && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                  <strong>{transformResult.reciprocal_info.type}:</strong> {transformResult.reciprocal_info.note}
                </div>
              )}
            </div>
          )}

          {/* Zero root note if triggered */}
          {transformResult.zero_root_note && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100 leading-relaxed">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-300 mb-1">Zero-Root Handling &amp; Degree Reduction</div>
                <p>{transformResult.zero_root_note}</p>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison Panel */}
          <div className="rounded-2xl overflow-hidden border border-cyan-500/25 shadow-panel grid md:grid-cols-2">
            {/* Original */}
            <div className="bg-navy-900/90 p-5 border-b md:border-b-0 md:border-r border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
                  Original Polynomial
                </span>
                <StatusBadge status={transformResult.original.stability_status} />
              </div>
              <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 font-mono text-xl font-bold text-white break-words overflow-x-auto">
                <KatexMath latex={transformResult.original.latex} fallback={transformResult.original.equation} />
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400 font-mono">
                <span>Degree: <strong className="text-slate-200">{transformResult.original.degree}</strong></span>
                <span>Real: <strong className="text-slate-200">{transformResult.original.real_root_count}</strong></span>
                <span>Complex: <strong className="text-slate-200">{transformResult.original.complex_root_count}</strong></span>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">Original Roots (α)</div>
                <div className="flex flex-wrap gap-2">
                  {transformResult.original.roots.map((r, i) => (
                    <span key={i} className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-sm font-semibold text-cyan-200">
                      {r.exact}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Transformed */}
            <div className="bg-gradient-to-br from-navy-900/95 to-blue-950/50 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-widest text-amber-300 font-bold">
                  Transformed Polynomial
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleChainTransformed}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-200 hover:bg-amber-500/20 transition"
                    title="Use this transformed polynomial as the input for another chained transformation"
                  >
                    <Repeat className="w-3 h-3" /> Chain Next
                  </button>
                  <StatusBadge status={transformResult.transformed.stability_status} />
                </div>
              </div>
              <div className="rounded-xl bg-navy-950 border border-amber-500/35 p-4 font-mono text-xl font-bold text-amber-200 break-words overflow-x-auto">
                <KatexMath latex={transformResult.transformed.latex} fallback={transformResult.transformed.equation} />
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-400 font-mono">
                <span>
                  Degree: <strong className={transformResult.degree_changed ? 'text-amber-300' : 'text-slate-200'}>
                    {transformResult.transformed.degree}
                  </strong>
                  {transformResult.degree_changed && ' (reduced)'}
                </span>
                <span>Real: <strong className="text-slate-200">{transformResult.transformed.real_root_count}</strong></span>
                <span>Complex: <strong className="text-slate-200">{transformResult.transformed.complex_root_count}</strong></span>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">Transformed Roots (β)</div>
                <div className="flex flex-wrap gap-2">
                  {transformResult.transformed.roots.map((r, i) => (
                    <span key={i} className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-sm font-semibold text-amber-200">
                      {r.exact}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Before-and-After Plot */}
          <GlassCard>
            <TransformPlot result={transformResult} height={350} />
          </GlassCard>

          {/* Coefficient Comparison + Step-by-step Derivation */}
          <div className="grid lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-5">
              <div className="flex items-center gap-2 mb-3">
                <FlaskConical className="w-4 h-4 text-cyan-400" />
                <h3 className="font-display font-bold text-white text-base">Coefficient Transformation Table</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                      <th className="py-2 pr-3">Term</th>
                      <th className="py-2 px-3">Original Coeff.</th>
                      <th className="py-2 pl-3">Transformed Coeff.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono">
                    {transformResult.coefficient_comparison.map((row) => (
                      <tr key={row.power}>
                        <td className="py-2.5 pr-3 text-slate-400">{row.term}</td>
                        <td className="py-2.5 px-3 text-cyan-300">{row.original}</td>
                        <td className="py-2.5 pl-3 text-amber-300 font-semibold">{row.transformed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-7 space-y-3">
              <h3 className="font-display font-bold text-white text-base">Step-by-Step Algebraic Derivation</h3>
              <p className="text-xs font-mono text-cyan-300">{transformResult.substitution}</p>
              <ol className="space-y-2 text-xs text-slate-300">
                {transformResult.steps.map((st, idx) => (
                  <li key={idx} className="flex gap-2.5 rounded-lg bg-navy-950/65 border border-slate-800 px-3 py-2">
                    <span className="font-mono font-bold text-cyan-400 shrink-0">{idx + 1}.</span>
                    <span className="leading-relaxed">{st}</span>
                  </li>
                ))}
              </ol>
            </GlassCard>
          </div>
        </>
      ) : null}
    </div>
  );
}
