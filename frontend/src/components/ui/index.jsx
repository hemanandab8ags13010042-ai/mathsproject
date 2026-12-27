import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import KatexMath from './KatexMath';

export function GlassCard({ children, className = '', hover = false }) {
  return (
    <div className={`${hover ? 'glass-panel-hover' : 'glass-panel'} rounded-2xl p-5 ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, sublabel, icon: Icon, accent = 'cyan', trend }) {
  const accentMap = {
    cyan: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/25',
    blue: 'text-blue-300 bg-blue-500/15 border-blue-500/25',
    emerald: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/25',
    amber: 'text-amber-300 bg-amber-500/15 border-amber-500/25',
    rose: 'text-rose-300 bg-rose-500/15 border-rose-500/25',
    violet: 'text-violet-300 bg-violet-500/15 border-violet-500/25',
  };
  return (
    <div className="glass-panel-hover rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {Icon && (
          <div className={`p-2 rounded-lg border ${accentMap[accent] || accentMap.cyan}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div className="font-display text-2xl font-bold text-white tracking-tight truncate">
          {value}
        </div>
        {(sublabel || trend) && (
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            {sublabel && <span className="truncate">{sublabel}</span>}
            {trend && <span className="text-cyan-300 font-mono">{trend}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const norm = String(status || 'N/A').toLowerCase();
  let cls = 'bg-slate-700/60 text-slate-200 border-slate-600/60';
  if (norm === 'stable' || norm === 'underdamped' || norm === 'critically damped' || norm === 'overdamped') {
    cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  } else if (norm.includes('marginal') || norm === 'undamped') {
    cls = 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  } else if (norm === 'unstable' || norm.includes('negative')) {
    cls = 'bg-rose-500/15 text-rose-300 border-rose-500/35';
  } else if (norm.includes('rational')) {
    cls = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
  } else if (norm.includes('irrational')) {
    cls = 'bg-blue-500/15 text-blue-300 border-blue-500/35';
  } else if (norm.includes('imaginary') || norm.includes('complex')) {
    cls = 'bg-violet-500/15 text-violet-300 border-violet-500/35';
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status || 'N/A'}
    </span>
  );
}

export function SectionHeader({ title, subtitle, badge, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
      <div>
        {badge && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-cyan-400 mb-1">
            {badge}
          </div>
        )}
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-slate-400 mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Computing with SymPy & SciPy…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-300">
      <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = Info, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 border border-dashed border-slate-700/80 rounded-xl bg-navy-950/40">
      <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 mb-3">
        <Icon className="w-6 h-6 text-cyan-400" />
      </div>
      <h4 className="font-semibold text-slate-200">{title}</h4>
      <p className="text-xs text-slate-400 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="text-rose-300 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function DisclaimerBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100/90 leading-relaxed">
      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
      <div>
        <strong className="text-amber-300">Educational Simplified Model:</strong> StructuraX demonstrates how linear
        polynomial equations, characteristic roots, and algebraic transformations relate to simplified mass-spring-damper
        vibration models for <em>Theory of Equations II</em>. It is <strong>not</strong> a professional structural
        engineering assessment, building code compliance check, or real-world bridge safety certification.
      </div>
    </div>
  );
}

export function EquationBox({ label, equation, latex, sublabel }) {
  return (
    <div className="rounded-xl border border-cyan-500/25 bg-navy-950/90 px-4 py-3.5 shadow-inner overflow-x-auto">
      {label && <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 mb-1">{label}</div>}
      <div className="font-mono text-lg sm:text-xl font-semibold text-white tracking-wide break-words">
        {latex ? <KatexMath latex={latex} fallback={equation} /> : equation || '—'}
      </div>
      {sublabel && <div className="text-xs text-slate-400 mt-1">{sublabel}</div>}
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts?.length) return null;
  const styles = {
    success: { icon: CheckCircle2, cls: 'border-emerald-500/40 bg-navy-900/95 text-emerald-200', ic: 'text-emerald-400' },
    error: { icon: AlertCircle, cls: 'border-rose-500/40 bg-navy-900/95 text-rose-200', ic: 'text-rose-400' },
    info: { icon: Info, cls: 'border-cyan-500/40 bg-navy-900/95 text-cyan-100', ic: 'text-cyan-400' },
  };
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const cfg = styles[t.type] || styles.info;
        const Icon = cfg.icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-panel backdrop-blur-md ${cfg.cls}`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${cfg.ic}`} />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => onDismiss(t.id)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
