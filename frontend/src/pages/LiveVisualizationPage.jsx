import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useSim } from '../context/SimContext';
import StructureCanvas from '../components/three/StructureCanvas';
import { GlassCard, SectionHeader, DisclaimerBanner } from '../components/ui';
import { ComplexPlanePlot, PolynomialCurvePlot } from '../components/charts/RootPlots';
import ResponsePlot from '../components/charts/ResponsePlot';
import TransformPlot from '../components/charts/TransformPlot';
import { STRUCTURE_PRESETS } from '../data/samples';

export default function LiveVisualizationPage() {
  const {
    structureType,
    setStructureType,
    structParams,
    setStructParams,
    stabilityResult,
    polyResult,
    transformResult,
    runStabilityAnalysis,
    settings,
  } = useSim();

  const updateAndRun = (patch) => {
    const next = { ...structParams, ...patch };
    setStructParams(next);
    runStabilityAnalysis(next, { silent: true });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Synchronized 3D + Scientific Plotting Studio"
        title="Live Visualization Studio"
        subtitle="Switch between 3D bridge, building frame, beam, and mass-spring-damper models alongside real-time Plotly root, complex-plane, transformation, and displacement graphs."
      />

      {/* Quick Control Strip */}
      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {Object.values(STRUCTURE_PRESETS).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setStructureType(p.id);
                  const d = p.defaults;
                  setStructParams(d);
                  runStabilityAnalysis(d, { targetStructure: p.id, silent: true });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  structureType === p.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-navy-950/70 text-slate-400 hover:text-white'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-mono text-slate-400">c: {structParams.damping}</span>
              <input
                type="range"
                min="-20"
                max="600"
                step="5"
                value={Math.max(-20, Math.min(600, Number(structParams.damping) || 0))}
                onChange={(e) => updateAndRun({ damping: Number(e.target.value) })}
                className="eng-slider w-24"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-slate-400">k: {structParams.stiffness}</span>
              <input
                type="range"
                min="20"
                max="4000"
                step="20"
                value={Math.max(20, Math.min(4000, Number(structParams.stiffness) || 100))}
                onChange={(e) => updateAndRun({ stiffness: Number(e.target.value) })}
                className="eng-slider w-24"
              />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Main 3D Stage */}
      <div className="grid xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7">
          <StructureCanvas
            structureType={structureType}
            params={structParams}
            stability={stabilityResult}
            height={420}
            animationSpeed={settings.animation_speed || 1.0}
          />
        </div>
        <GlassCard className="xl:col-span-5">
          {stabilityResult?.time_response?.t?.length ? (
            <ResponsePlot stability={stabilityResult} showVelocity height={385} title="Live Displacement & Velocity" />
          ) : (
            <div className="h-[385px] flex items-center justify-center text-sm text-slate-400">
              Adjust structural parameters to stream time response.
            </div>
          )}
        </GlassCard>
      </div>

      {/* Mathematical Plots Grid */}
      <div className="grid lg:grid-cols-3 gap-5">
        <GlassCard>
          {polyResult?.curve ? (
            <PolynomialCurvePlot curve={polyResult.curve} roots={polyResult.roots} variable={polyResult.variable} height={290} />
          ) : (
            <div className="h-[290px] flex items-center justify-center text-xs text-slate-400">No polynomial loaded</div>
          )}
        </GlassCard>
        <GlassCard>
          {(polyResult?.roots || stabilityResult?.roots) ? (
            <ComplexPlanePlot roots={polyResult?.roots || stabilityResult?.roots} height={290} />
          ) : (
            <div className="h-[290px] flex items-center justify-center text-xs text-slate-400">No roots loaded</div>
          )}
        </GlassCard>
        <GlassCard>
          {transformResult ? (
            <TransformPlot result={transformResult} height={290} />
          ) : (
            <div className="h-[290px] flex items-center justify-center text-xs text-slate-400">
              Apply a transformation in the Lab to visualize root motion.
            </div>
          )}
        </GlassCard>
      </div>

      <DisclaimerBanner />
    </div>
  );
}
