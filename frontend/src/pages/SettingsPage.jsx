import React, { useEffect, useState } from 'react';
import { Database, Save, Trash2 } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { GlassCard, SectionHeader, DisclaimerBanner } from '../components/ui';

export default function SettingsPage() {
  const { settings, saveSettings, clearAllHistory, stats, loading } = useSim();
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    await saveSettings(form);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SectionHeader
        badge="Preferences & Persistence"
        title="Simulator Settings"
        subtitle="Configure numerical precision, animation playback speed, PDF author metadata, and database history persistence."
      />

      <form onSubmit={handleSave} className="space-y-5">
        <GlassCard className="space-y-4">
          <h3 className="font-display font-bold text-white text-base">Computation &amp; Display</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="eng-label">Decimal Precision (2–8 digits)</label>
              <input
                type="number"
                min="2"
                max="8"
                value={form.decimal_precision}
                onChange={(e) => setForm({ ...form, decimal_precision: Number(e.target.value) })}
                className="eng-input"
              />
            </div>
            <div>
              <label className="eng-label">Default Polynomial Variable</label>
              <select
                value={form.default_variable}
                onChange={(e) => setForm({ ...form, default_variable: e.target.value })}
                className="eng-input"
              >
                <option value="x">x (Algebraic)</option>
                <option value="s">s (Laplace / Structural)</option>
                <option value="y">y</option>
              </select>
            </div>
            <div>
              <label className="eng-label">3D Animation Speed ({form.animation_speed}×)</label>
              <input
                type="range"
                min="0.25"
                max="2.5"
                step="0.25"
                value={form.animation_speed}
                onChange={(e) => setForm({ ...form, animation_speed: Number(e.target.value) })}
                className="eng-slider w-full mt-2"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.auto_save_history)}
                  onChange={(e) => setForm({ ...form, auto_save_history: e.target.checked })}
                  className="rounded border-slate-600 bg-navy-950"
                />
                Automatically save runs to simulation history
              </label>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h3 className="font-display font-bold text-white text-base">PDF Report Metadata</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="eng-label">Author / Team Name</label>
              <input
                type="text"
                value={form.author_name || ''}
                onChange={(e) => setForm({ ...form, author_name: e.target.value })}
                className="eng-input"
              />
            </div>
            <div>
              <label className="eng-label">Department / Institution</label>
              <input
                type="text"
                value={form.institution || ''}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className="eng-input"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={loading.settings} className="btn-primary text-xs">
              <Save className="w-3.5 h-3.5" />
              {loading.settings ? 'Saving…' : 'Save Preferences'}
            </button>
          </div>
        </GlassCard>
      </form>

      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" />
          <h3 className="font-display font-bold text-white text-base">Database &amp; History Management</h3>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy-950/75 border border-slate-800 p-4 text-xs">
          <div className="space-y-1">
            <div className="text-slate-300">
              Active Backend: <strong className="font-mono text-cyan-300">{stats.database_backend || 'SQLITE'}</strong>
              <span className="text-slate-500 ml-2">(MySQL-ready via STRUCTURAX_DB_BACKEND=mysql)</span>
            </div>
            <div className="text-slate-400">
              Stored simulation records: <strong className="font-mono text-white">{stats.total_simulations}</strong>
            </div>
          </div>
          <button
            onClick={() => {
              if (window.confirm('Clear all saved simulation history records?')) {
                clearAllHistory();
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All History
          </button>
        </div>
      </GlassCard>

      <DisclaimerBanner />
    </div>
  );
}
