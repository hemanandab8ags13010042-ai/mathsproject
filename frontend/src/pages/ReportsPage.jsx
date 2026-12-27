import React, { useState } from 'react';
import { Download, FileText, History, Printer } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { api } from '../api/client';
import { GlassCard, SectionHeader, StatusBadge, DisclaimerBanner, ErrorBanner } from '../components/ui';
import { STRUCTURE_PRESETS } from '../data/samples';

export default function ReportsPage() {
  const {
    structureType,
    structParams,
    polyResult,
    transformResult,
    stabilityResult,
    history,
    settings,
    addToast,
  } = useSim();

  const [reportTitle, setReportTitle] = useState('STRUCTURAX Engineering Simulation Report');
  const [includePoly, setIncludePoly] = useState(true);
  const [includeTransform, setIncludeTransform] = useState(true);
  const [includeStability, setIncludeStability] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const handleDownloadPdf = async () => {
    setError('');
    setExporting(true);
    try {
      const payload = {
        title: reportTitle,
        date: new Date().toLocaleString(),
        structure_type: structureType,
        parameters: structParams,
        polynomial: includePoly ? polyResult : null,
        transformation: includeTransform ? transformResult : null,
        stability: includeStability ? stabilityResult : null,
        author_name: settings.author_name,
        institution: settings.institution,
      };
      if (!payload.polynomial && !payload.transformation && !payload.stability) {
        throw new Error('Select at least one active calculation section to include in the PDF report.');
      }
      await api.downloadPdfReport(payload, `STRUCTURAX_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
      addToast('PDF report generated and downloaded!', 'success');
    } catch (err) {
      setError(err.message);
      addToast(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleHistoryPdf = async (id) => {
    try {
      await api.downloadHistoryPdf(id);
      addToast(`Exported simulation #${id} PDF`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const activePoly = includePoly ? polyResult : stabilityResult?.polynomial;

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Real-Data ReportLab PDF Export"
        title="Report Generator"
        subtitle="Generate printable and downloadable PDF reports containing actual calculated equations, exact roots, transformations, stability metrics, derivations, and high-DPI plots."
        action={
          <div className="flex gap-2 no-print">
            <button onClick={handlePrint} className="btn-secondary text-xs py-2">
              <Printer className="w-3.5 h-3.5" />
              PRINT REPORT
            </button>
            <button onClick={handleDownloadPdf} disabled={exporting} className="btn-primary text-xs py-2">
              <Download className="w-3.5 h-3.5" />
              {exporting ? 'Generating PDF…' : 'DOWNLOAD PDF'}
            </button>
          </div>
        }
      />

      {/* Config Panel */}
      <GlassCard className="no-print space-y-4">
        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label className="eng-label">Report Title</label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="eng-input"
            />
          </div>
          <div className="md:col-span-6 flex flex-wrap gap-4 text-xs text-slate-300 pb-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includePoly} onChange={(e) => setIncludePoly(e.target.checked)} className="rounded" />
              Polynomial &amp; Roots
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includeTransform} onChange={(e) => setIncludeTransform(e.target.checked)} className="rounded" />
              Transformation Lab
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includeStability} onChange={(e) => setIncludeStability(e.target.checked)} className="rounded" />
              Stability Analysis
            </label>
          </div>
        </div>
      </GlassCard>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Live Preview Document */}
      <div className="print-only-panel rounded-2xl border border-cyan-500/25 bg-navy-900/95 p-6 sm:p-8 shadow-panel space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-500/30 pb-5">
          <div>
            <div className="font-display text-2xl font-bold text-white tracking-wide">STRUCTURAX</div>
            <div className="text-xs font-mono text-cyan-400 tracking-widest mt-0.5">
              SMART STRUCTURAL ANALYSIS &amp; POLYNOMIAL SIMULATION
            </div>
            <div className="text-sm text-slate-300 mt-2 font-medium">{reportTitle}</div>
          </div>
          <div className="text-xs text-slate-400 font-mono sm:text-right space-y-1">
            <div>Date: {new Date().toLocaleDateString()}</div>
            <div>Model: {STRUCTURE_PRESETS[structureType]?.name || structureType}</div>
            <div>{settings.author_name}</div>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Structure</div>
            <div className="font-bold text-white mt-1">{STRUCTURE_PRESETS[structureType]?.name || structureType}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Degree</div>
            <div className="font-mono font-bold text-cyan-300 mt-1">{activePoly?.degree ?? '—'}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Real / Complex</div>
            <div className="font-mono font-bold text-white mt-1">
              {activePoly ? `${activePoly.real_root_count} / ${activePoly.complex_root_count}` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-3">
            <div className="text-[10px] font-mono uppercase text-slate-400">Stability</div>
            <div className="mt-1"><StatusBadge status={stabilityResult?.stability_status || activePoly?.stability_status} /></div>
          </div>
        </div>

        {includePoly && polyResult && (
          <div className="space-y-2">
            <h3 className="font-display font-bold text-cyan-300 text-sm uppercase tracking-wider">
              Polynomial Equation &amp; Roots
            </h3>
            <div className="font-mono text-base text-white bg-navy-950/80 border border-slate-800 rounded-xl px-4 py-3">
              {polyResult.equation}
            </div>
            <div className="flex flex-wrap gap-2">
              {polyResult.roots.map((r, i) => (
                <span key={i} className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-mono text-cyan-200">
                  {r.exact} ({r.classification}, m={r.multiplicity})
                </span>
              ))}
            </div>
          </div>
        )}

        {includeTransform && transformResult && (
          <div className="space-y-2">
            <h3 className="font-display font-bold text-amber-300 text-sm tracking-wider">
              <span className="uppercase">Applied Transformation</span> — {transformResult.rule_label}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="rounded-xl border border-slate-800 bg-navy-950/80 p-3">
                <div className="text-[10px] text-slate-400 mb-1">ORIGINAL</div>
                <div className="text-white font-semibold">{transformResult.original.equation}</div>
                <div className="text-cyan-300 mt-1">
                  Roots: {transformResult.original.roots.map((r) => r.exact).join(', ')}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-navy-950/80 p-3">
                <div className="text-[10px] text-slate-400 mb-1">TRANSFORMED</div>
                <div className="text-amber-200 font-semibold">{transformResult.transformed.equation}</div>
                <div className="text-amber-300 mt-1">
                  Roots: {transformResult.transformed.roots.map((r) => r.exact).join(', ')}
                </div>
              </div>
            </div>
          </div>
        )}

        {includeStability && stabilityResult && (
          <div className="space-y-2">
            <h3 className="font-display font-bold text-emerald-300 text-sm uppercase tracking-wider">
              Structural Stability Analysis
            </h3>
            <div className="text-xs text-slate-300 leading-relaxed bg-navy-950/75 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="font-mono text-white">Governing ODE: {stabilityResult.differential_equation}</div>
              <div className="font-mono text-cyan-300">Characteristic Eq.: {stabilityResult.characteristic_equation}</div>
              <div className="grid sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
                <span>ωₙ = {stabilityResult.natural_frequency_rad_s?.toFixed(4) ?? 'N/A'} rad/s</span>
                <span>ζ = {stabilityResult.damping_ratio?.toFixed(4) ?? 'N/A'}</span>
                <span>Regime: {stabilityResult.damping_regime}</span>
              </div>
              <p className="pt-1 text-slate-400">{stabilityResult.interpretation}</p>
            </div>
          </div>
        )}

        <DisclaimerBanner />
      </div>

      {/* Export Past Saved Runs */}
      <GlassCard className="no-print space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <h3 className="font-display font-bold text-white text-base">Export Saved History Records</h3>
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400">No saved simulations in history yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 9).map((h) => (
              <div key={h.id} className="rounded-xl border border-slate-800 bg-navy-950/75 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200 truncate">{h.title}</div>
                  <div className="text-[11px] font-mono text-cyan-300 truncate mt-0.5">{h.polynomial_display}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">{(h.created_at || '').slice(0, 10)} • {h.module}</div>
                </div>
                <button
                  onClick={() => handleHistoryPdf(h.id)}
                  className="btn-ghost py-1.5 px-2.5 text-xs shrink-0"
                  title="Download PDF"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-300" />
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
