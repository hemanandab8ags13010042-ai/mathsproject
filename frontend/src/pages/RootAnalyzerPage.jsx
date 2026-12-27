import React, { useEffect, useState } from 'react';
import { ArrowRight, Calculator, Play, Save } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { GlassCard, SectionHeader, EquationBox, StatusBadge, ErrorBanner, LoadingState } from '../components/ui';
import { ComplexPlanePlot, PolynomialCurvePlot, RealNumberLinePlot, RootDistributionPlot } from '../components/charts/RootPlots';
import { SAMPLE_SIMULATIONS } from '../data/samples';

export default function RootAnalyzerPage() {
  const {
    polyEquation,
    polyResult,
    runPolynomialAnalysis,
    loading,
    settings,
    navigate,
  } = useSim();

  const [inputEq, setInputEq] = useState(polyEquation || 'x^3 - 6x^2 + 11x - 6 = 0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (polyEquation) setInputEq(polyEquation);
  }, [polyEquation]);

  const handleSolve = async (eqOverride = null, save = false) => {
    const target = (eqOverride ?? inputEq).trim();
    if (!target) {
      setError('Please enter a polynomial equation up to degree 5.');
      return;
    }
    setError('');
    try {
      await runPolynomialAnalysis({
        equation: target,
        saveHistory: save,
        module: 'roots',
        title: `Root Analysis: ${target}`,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Exact Symbolic Engine • SymPy"
        title="Root Analyzer"
        subtitle="Compute exact rational, irrational, repeated, purely imaginary, and complex conjugate roots with multiplicities, Vieta’s formulas, and interactive plots."
        action={
          <button onClick={() => navigate('transformations')} className="btn-secondary text-xs py-2">
            Transform Roots <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      {/* Input Bar */}
      <GlassCard className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="eng-label">Polynomial Equation (Degree 1 to 5)</label>
            <input
              type="text"
              value={inputEq}
              onChange={(e) => setInputEq(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSolve(null, settings.auto_save_history)}
              placeholder="e.g. x^3 - 6x^2 + 11x - 6 = 0"
              className="eng-input text-base"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={() => handleSolve(null, settings.auto_save_history)}
              disabled={loading.poly}
              className="btn-primary text-xs py-2.5 px-5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {loading.poly ? 'Solving…' : 'Calculate Roots'}
            </button>
            <button
              onClick={() => handleSolve(null, true)}
              disabled={loading.poly}
              className="btn-secondary text-xs py-2.5 px-3"
              title="Save to database"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Examples */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-slate-400 mr-1">Examples:</span>
          {SAMPLE_SIMULATIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setInputEq(s.equation);
                handleSolve(s.equation, false);
              }}
              className="rounded-lg border border-slate-700/80 bg-navy-950/80 px-2.5 py-1 text-[11px] font-mono text-cyan-300 hover:border-cyan-400 transition"
            >
              {s.displayEquation}
            </button>
          ))}
          <button
            onClick={() => {
              const ex = 'x^3 - 3x^2 + 4 = 0';
              setInputEq(ex);
              handleSolve(ex, false);
            }}
            className="rounded-lg border border-slate-700/80 bg-navy-950/80 px-2.5 py-1 text-[11px] font-mono text-violet-300 hover:border-violet-400 transition"
          >
            x³ − 3x² + 4 = 0 (Repeated)
          </button>
        </div>
      </GlassCard>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {loading.poly && !polyResult ? (
        <GlassCard><LoadingState label="Solving polynomial symbolically with SymPy…" /></GlassCard>
      ) : polyResult ? (
        <>
          {/* Summary Bar */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <EquationBox
              label={`Degree ${polyResult.degree} Equation`}
              equation={polyResult.equation}
              latex={polyResult.latex}
              sublabel={polyResult.method}
            />
            <GlassCard className="p-4 flex flex-col justify-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Real / Complex</span>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {polyResult.real_root_count} <span className="text-slate-500 text-lg">/</span> {polyResult.complex_root_count}
              </div>
              <span className="text-[11px] text-slate-400">
                {polyResult.distinct_root_count} distinct • {polyResult.repeated_root_count} repeated
              </span>
            </GlassCard>
            <GlassCard className="p-4 flex flex-col justify-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Stability (Re Parts)</span>
              <div className="mt-1.5">
                <StatusBadge status={polyResult.stability_status} />
              </div>
              <span className="text-[11px] font-mono text-slate-400 mt-1.5">
                max Re = {polyResult.max_real_part}
              </span>
            </GlassCard>
            <GlassCard className="p-4 flex flex-col justify-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Conjugate Pairs</span>
              <div className="font-display text-2xl font-bold text-violet-300 mt-1">
                {polyResult.conjugate_pair_count}
              </div>
              <span className="text-[11px] text-slate-400">Non-real complex pairs</span>
            </GlassCard>
          </div>

          {/* Calculated Roots Table */}
          <GlassCard>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-cyan-400" />
                <h3 className="font-display font-bold text-white text-base">Calculated Roots &amp; Classifications</h3>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">Root</th>
                    <th className="py-2.5 px-3">Exact Form</th>
                    <th className="py-2.5 px-3">Decimal Approx.</th>
                    <th className="py-2.5 px-3">Real (Re)</th>
                    <th className="py-2.5 px-3">Imaginary (Im)</th>
                    <th className="py-2.5 px-3 text-center">Multiplicity</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 pl-3">Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {polyResult.roots.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 pr-3 font-mono text-slate-400">α{i + 1}</td>
                      <td className="py-3 px-3 font-mono text-sm font-bold text-cyan-300">{r.exact}</td>
                      <td className="py-3 px-3 font-mono text-slate-200">{r.decimal}</td>
                      <td className="py-3 px-3 font-mono text-slate-300">{r.re_str}</td>
                      <td className="py-3 px-3 font-mono text-slate-300">{r.im_str}</td>
                      <td className="py-3 px-3 text-center font-mono text-white font-semibold">{r.multiplicity}</td>
                      <td className="py-3 px-3"><StatusBadge status={r.classification} /></td>
                      <td className="py-3 pl-3">
                        <div className="flex flex-wrap gap-1">
                          {r.is_repeated && (
                            <span className="rounded border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300 font-mono">
                              Repeated
                            </span>
                          )}
                          {r.is_conjugate_pair && (
                            <span className="rounded border border-violet-500/35 bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-300 font-mono">
                              Conjugate Pair
                            </span>
                          )}
                          {r.has_zero_value && (
                            <span className="rounded border border-cyan-500/35 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-300 font-mono">
                              Zero Root
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {/* Interactive Root Plots */}
          <div className="grid lg:grid-cols-2 gap-5">
            <GlassCard>
              <ComplexPlanePlot roots={polyResult.roots} height={310} />
            </GlassCard>
            <GlassCard>
              <PolynomialCurvePlot curve={polyResult.curve} roots={polyResult.roots} variable={polyResult.variable} height={310} />
            </GlassCard>
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-7">
              <RealNumberLinePlot roots={polyResult.roots} height={210} />
            </GlassCard>
            <GlassCard className="lg:col-span-5">
              <RootDistributionPlot polyResult={polyResult} height={210} />
            </GlassCard>
          </div>

          {/* Vieta & Step-by-Step Explanation */}
          <div className="grid lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-7 space-y-3">
              <h3 className="font-display font-bold text-white text-base">Step-by-Step Explanation</h3>
              <ol className="space-y-2 text-xs text-slate-300">
                {polyResult.steps.map((st, idx) => (
                  <li key={idx} className="flex gap-2.5 rounded-lg bg-navy-950/65 border border-slate-800 px-3 py-2">
                    <span className="font-mono font-bold text-cyan-400 shrink-0">{idx + 1}.</span>
                    <span className="leading-relaxed">{st}</span>
                  </li>
                ))}
              </ol>
            </GlassCard>

            <GlassCard className="lg:col-span-5 space-y-3">
              <h3 className="font-display font-bold text-white text-base">Vieta, Descartes &amp; Routh-Hurwitz</h3>
              <div className="space-y-2">
                {polyResult.vieta?.map((v, idx) => (
                  <div key={idx} className="rounded-lg bg-navy-950/75 border border-slate-800 px-3 py-2">
                    <div className="text-[10px] font-mono uppercase text-slate-400">{v.label}</div>
                    <div className="font-mono text-xs text-cyan-300 mt-0.5">{v.formula}</div>
                  </div>
                ))}
              </div>
              {polyResult.descartes?.applicable && (
                <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3 text-xs">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 mb-1">
                    Descartes’ Rule of Signs
                  </div>
                  <p className="text-slate-200 leading-relaxed">{polyResult.descartes.summary}</p>
                </div>
              )}
              {polyResult.reciprocal_info?.is_self_reciprocal && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 mb-1">
                    Self-Reciprocal ({polyResult.reciprocal_info.type})
                  </div>
                  <p className="text-amber-100 leading-relaxed">{polyResult.reciprocal_info.note}</p>
                </div>
              )}
              {polyResult.routh_hurwitz?.applicable && (
                <div className="rounded-xl border border-slate-700/80 bg-navy-900/70 p-3 text-xs space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Routh-Hurwitz Criterion &amp; Array
                  </div>
                  <p className="text-slate-200 leading-relaxed">{polyResult.routh_hurwitz.summary}</p>
                  {polyResult.routh_hurwitz.routh_rows?.length > 0 && (
                    <div className="overflow-x-auto pt-1">
                      <table className="w-full text-[11px] font-mono border-collapse">
                        <tbody>
                          {polyResult.routh_hurwitz.routh_rows.map((row, rIdx) => (
                            <tr key={rIdx} className="border-t border-slate-800">
                              <td className="py-1 pr-3 font-bold text-cyan-400 w-12">
                                {polyResult.routh_hurwitz.row_labels?.[rIdx]}
                              </td>
                              {row.map((val, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-1 px-2 text-center ${
                                    cIdx === 0
                                      ? val > 0
                                        ? 'text-emerald-300 font-semibold'
                                        : val < 0
                                        ? 'text-rose-300 font-semibold'
                                        : 'text-amber-300 font-semibold'
                                      : 'text-slate-300'
                                  }`}
                                >
                                  {val}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Synthetic Division / Horner's Method Step Tables */}
          {polyResult.synthetic_division?.length > 0 && (
            <GlassCard className="space-y-3">
              <div>
                <h3 className="font-display font-bold text-white text-base">
                  Synthetic Division (Horner’s Method) Verification
                </h3>
                <p className="text-xs text-slate-400">
                  Exact row-by-row synthetic division confirming remainder = 0 for each rational root.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {polyResult.synthetic_division.map((sd, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-800 bg-navy-950/75 p-3.5 text-xs font-mono">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-cyan-300 font-bold">Divide by (x − ({sd.root}))</span>
                      <span className="text-emerald-300 text-[11px]">Rem = {sd.remainder}</span>
                    </div>
                    <table className="w-full text-center border-collapse">
                      <tbody>
                        <tr className="text-slate-300">
                          <td className="py-1 pr-2 text-left text-slate-500">Coeffs</td>
                          {sd.coeffs.map((v, i) => <td key={i} className="py-1 px-1.5">{v}</td>)}
                        </tr>
                        <tr className="text-amber-300">
                          <td className="py-1 pr-2 text-left text-slate-500">×({sd.root})</td>
                          {sd.carry.map((v, i) => <td key={i} className="py-1 px-1.5">{v}</td>)}
                        </tr>
                        <tr className="border-t border-cyan-500/40 text-cyan-200 font-bold">
                          <td className="py-1 pr-2 text-left text-slate-500 font-normal">Sum</td>
                          {sd.result.map((v, i) => (
                            <td key={i} className={`py-1 px-1.5 ${i === sd.result.length - 1 ? 'text-emerald-300' : ''}`}>
                              {v}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                    <div className="text-[11px] text-slate-400 mt-2">
                      Quotient: <span className="text-white">{sd.quotient}</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </>
      ) : null}
    </div>
  );
}
