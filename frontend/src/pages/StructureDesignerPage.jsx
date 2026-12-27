import React, { useState } from 'react';
import { ArrowRight, Box, Building2, Layers, Play, Save, SlidersHorizontal } from 'lucide-react';
import { useSim } from '../context/SimContext';
import { STRUCTURE_PRESETS } from '../data/samples';
import StructureCanvas from '../components/three/StructureCanvas';
import { GlassCard, SectionHeader, EquationBox, StatusBadge, DisclaimerBanner, ErrorBanner } from '../components/ui';

const ICONS = {
  beam: Layers,
  bridge: Box,
  building: Building2,
  msd: SlidersHorizontal,
};

export default function StructureDesignerPage() {
  const {
    structureType,
    setStructureType,
    structParams,
    setStructParams,
    stabilityResult,
    runStabilityAnalysis,
    setPolyEquation,
    setPolyCoeffs,
    setPolyVar,
    runPolynomialAnalysis,
    loading,
    settings,
    navigate,
  } = useSim();

  const [error, setError] = useState('');
  const [selectedMode, setSelectedMode] = useState(0);

  const handleSelectModel = async (id) => {
    setStructureType(id);
    setSelectedMode(0);
    const defaults = STRUCTURE_PRESETS[id].defaults;
    setStructParams(defaults);
    setError('');
    try {
      await runStabilityAnalysis(defaults, { targetStructure: id, silent: true });
    } catch (err) {
      setError(err.message);
    }
  };

  const updateParam = (key, rawVal) => {
    const val = rawVal === '' ? '' : Number(rawVal);
    setStructParams((prev) => ({ ...prev, [key]: val }));
  };

  const handleSimulate = async (save = false) => {
    setError('');
    const m = Number(structParams.mass);
    const c = Number(structParams.damping);
    const k = Number(structParams.stiffness);
    const f = Number(structParams.force);
    const fl = Number(structParams.floors);
    if (!Number.isFinite(m) || m <= 0) {
      setError('Mass (m) must be a positive number greater than 0 kg.');
      return;
    }
    if (!Number.isFinite(c) || !Number.isFinite(k) || !Number.isFinite(f)) {
      setError('Stiffness, damping, and applied force must be valid finite numbers.');
      return;
    }
    try {
      const res = await runStabilityAnalysis(
        { ...structParams, mass: m, damping: c, stiffness: k, force: f, floors: fl || 1 },
        {
          targetStructure: structureType,
          saveHistory: save,
          title: `${STRUCTURE_PRESETS[structureType].name} (m=${m}, c=${c}, k=${k})`,
          module: 'stability',
        }
      );
      setPolyEquation(`${m}s^2 + ${c}s + ${k} = 0`);
      setPolyCoeffs([m, c, k]);
      setPolyVar('s');
      await runPolynomialAnalysis({ coefficients: [m, c, k], variable: 's', silent: true });
      return res;
    } catch (err) {
      setError(err.message);
    }
  };

  const preset = STRUCTURE_PRESETS[structureType] || STRUCTURE_PRESETS.msd;

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="3D CAD Modeling"
        title="Structure Designer"
        subtitle="Select a simplified civil engineering structure, edit mass, stiffness, damping, floors, and load, and inspect live Three.js structural vibration."
        action={
          <button onClick={() => navigate('stability')} className="btn-secondary text-xs py-2">
            Open Stability Analyzer <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      {/* Model Selector Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Object.values(STRUCTURE_PRESETS).map((p) => {
          const Icon = ICONS[p.id] || Box;
          const active = structureType === p.id;
          return (
            <button
              key={p.id}
              onClick={() => handleSelectModel(p.id)}
              className={`rounded-2xl p-4 text-left border transition-all ${
                active
                  ? 'border-cyan-400 bg-gradient-to-br from-blue-600/20 to-cyan-500/10 shadow-cyanGlow'
                  : 'border-slate-800 bg-navy-900/70 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${active ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                {active && <span className="text-[10px] font-mono uppercase text-cyan-300">Active</span>}
              </div>
              <div className="font-display font-bold text-white text-sm">{p.name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{p.subtitle}</div>
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Parameter Controls */}
        <GlassCard className="lg:col-span-4 space-y-4">
          <div>
            <h3 className="font-display font-bold text-white text-base">Structural Parameters</h3>
            <p className="text-xs text-slate-400 mt-0.5">{preset.note}</p>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between">
                <label className="eng-label">Mass (m) [kg]</label>
                <span className="text-xs font-mono text-cyan-300">{structParams.mass} kg</span>
              </div>
              <input
                type="number"
                min="0.1"
                step="any"
                value={structParams.mass}
                onChange={(e) => updateParam('mass', e.target.value)}
                className="eng-input"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label className="eng-label">Spring Stiffness (k) [N/m]</label>
                <span className="text-xs font-mono text-blue-300">{structParams.stiffness} N/m</span>
              </div>
              <input
                type="number"
                step="any"
                value={structParams.stiffness}
                onChange={(e) => updateParam('stiffness', e.target.value)}
                className="eng-input"
              />
              <input
                type="range"
                min="10"
                max="6000"
                step="10"
                value={Math.max(10, Math.min(6000, Number(structParams.stiffness) || 100))}
                onChange={(e) => updateParam('stiffness', e.target.value)}
                className="eng-slider w-full mt-2"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label className="eng-label">Damping Coefficient (c) [Ns/m]</label>
                <span className="text-xs font-mono text-amber-300">{structParams.damping} Ns/m</span>
              </div>
              <input
                type="number"
                step="any"
                value={structParams.damping}
                onChange={(e) => updateParam('damping', e.target.value)}
                className="eng-input"
              />
              <input
                type="range"
                min="-50"
                max="1200"
                step="5"
                value={Math.max(-50, Math.min(1200, Number(structParams.damping) || 0))}
                onChange={(e) => updateParam('damping', e.target.value)}
                className="eng-slider w-full mt-2"
              />
            </div>

            {structureType === 'building' && (
              <div>
                <div className="flex justify-between">
                  <label className="eng-label">Number of Floors (1–5)</label>
                  <span className="text-xs font-mono text-violet-300">{structParams.floors} storeys</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={structParams.floors || 3}
                  onChange={(e) => updateParam('floors', e.target.value)}
                  className="eng-slider w-full"
                />
              </div>
            )}

            <div>
              <label className="eng-label">Applied Force (F) [N]</label>
              <input
                type="number"
                step="any"
                value={structParams.force}
                onChange={(e) => updateParam('force', e.target.value)}
                className="eng-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="eng-label">Initial Disp. x₀ [m]</label>
                <input
                  type="number"
                  step="0.1"
                  value={structParams.x0}
                  onChange={(e) => updateParam('x0', e.target.value)}
                  className="eng-input"
                />
              </div>
              <div>
                <label className="eng-label">Duration [s]</label>
                <input
                  type="number"
                  min="0.5"
                  max="60"
                  step="0.5"
                  value={structParams.duration}
                  onChange={(e) => updateParam('duration', e.target.value)}
                  className="eng-input"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              onClick={() => handleSimulate(settings.auto_save_history)}
              disabled={loading.stability}
              className="btn-primary flex-1 text-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {loading.stability ? 'Simulating…' : 'Simulate & Update 3D'}
            </button>
            <button
              onClick={() => handleSimulate(true)}
              disabled={loading.stability}
              className="btn-secondary text-xs px-3"
              title="Save run to database"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>
        </GlassCard>

        {/* Live 3D Viewport + Computed Summary */}
        <div className="lg:col-span-8 space-y-4">
          <StructureCanvas
            structureType={structureType}
            params={structParams}
            stability={stabilityResult}
            height={440}
            animationSpeed={settings.animation_speed || 1.0}
            selectedMode={structureType === 'building' ? selectedMode : 0}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <EquationBox
              label="Characteristic Equation"
              equation={stabilityResult?.characteristic_equation || `${structParams.mass}s² + ${structParams.damping}s + ${structParams.stiffness} = 0`}
              sublabel="Derived from ms² + cs + k = 0"
            />
            <GlassCard className="p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Live Dynamic Summary
                </span>
                <StatusBadge status={stabilityResult?.stability_status} />
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                <div className="rounded-lg bg-navy-950/80 border border-slate-800 p-2">
                  <div className="text-[10px] text-slate-400">ωₙ (rad/s)</div>
                  <div className="font-mono text-sm font-bold text-cyan-300">
                    {stabilityResult?.natural_frequency_rad_s?.toFixed(3) ?? '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-navy-950/80 border border-slate-800 p-2">
                  <div className="text-[10px] text-slate-400">Damping ζ</div>
                  <div className="font-mono text-sm font-bold text-amber-300">
                    {stabilityResult?.damping_ratio?.toFixed(3) ?? '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-navy-950/80 border border-slate-800 p-2">
                  <div className="text-[10px] text-slate-400">Regime</div>
                  <div className="font-mono text-[11px] font-semibold text-emerald-300 truncate">
                    {stabilityResult?.damping_regime || '—'}
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>

      {/* Multi-floor modal analysis card */}
      {structureType === 'building' && stabilityResult?.modal_analysis && (
        <GlassCard>
          <h3 className="font-display font-bold text-white text-base mb-1">
            Multi-Storey Building Modal Characteristic Polynomial
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Computed from det(K − λM) = 0 where λ = ω² for {stabilityResult.modal_analysis.floors} lumped floors.
          </p>
          <EquationBox label="Modal Eigenvalue Equation" equation={stabilityResult.modal_analysis.characteristic_equation} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
            {stabilityResult.modal_analysis.modes.map((mode) => (
              <button
                key={mode.mode}
                onClick={() => setSelectedMode((prev) => (prev === mode.mode ? 0 : mode.mode))}
                className={`rounded-xl border p-3 text-left transition ${
                  selectedMode === mode.mode
                    ? 'border-cyan-400 bg-cyan-500/15 shadow-cyanGlow'
                    : 'border-slate-800 bg-navy-950/75 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-cyan-400">Mode {mode.mode}</span>
                  <span className="text-[9px] font-mono text-slate-400">
                    {selectedMode === mode.mode ? 'ANIMATING' : 'PREVIEW'}
                  </span>
                </div>
                <div className="font-mono text-sm font-bold text-white mt-1">ω = {mode.omega_rad_s} rad/s</div>
                <div className="text-[11px] font-mono text-slate-400">f = {mode.freq_hz} Hz</div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">λ = {mode.lambda_omega_sq}</div>
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      <DisclaimerBanner />
    </div>
  );
}
