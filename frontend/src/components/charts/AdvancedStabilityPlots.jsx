import React from 'react';
import PlotlyChart from './PlotlyChart';

export function PhasePortraitPlot({ stability, height = 310 }) {
  const tr = stability?.time_response;
  if (!tr?.displacement?.length || !tr?.velocity?.length) return null;

  return (
    <PlotlyChart
      height={height}
      data={[
        {
          type: 'scatter',
          mode: 'lines',
          name: 'Trajectory (x, v)',
          x: tr.displacement,
          y: tr.velocity,
          line: { color: '#38bdf8', width: 2.2 },
          hovertemplate: 'x = %{x:.3f} m<br>v = %{y:.3f} m/s<extra></extra>',
        },
        {
          type: 'scatter',
          mode: 'markers',
          name: 'Start (x₀, v₀)',
          x: [tr.displacement[0]],
          y: [tr.velocity[0]],
          marker: { size: 10, color: '#34d399', line: { color: '#050a14', width: 1.5 } },
        },
        {
          type: 'scatter',
          mode: 'markers',
          name: 'End State',
          x: [tr.displacement[tr.displacement.length - 1]],
          y: [tr.velocity[tr.velocity.length - 1]],
          marker: { size: 10, color: '#f59e0b', symbol: 'diamond', line: { color: '#050a14', width: 1.5 } },
        },
      ]}
      layout={{
        title: { text: 'Phase Portrait — Velocity vs. Displacement', font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Displacement x(t) [m]' },
        yaxis: { title: 'Velocity v(t) [m/s]' },
      }}
    />
  );
}

export function ResonanceCurvePlot({ freqResponse, height = 310 }) {
  if (!freqResponse?.r?.length) return null;
  const traces = [
    {
      type: 'scatter',
      mode: 'lines',
      name: 'DAF (Amplitude Ratio)',
      x: freqResponse.r,
      y: freqResponse.daf,
      line: { color: '#22d3ee', width: 2.5 },
      fill: 'tozeroy',
      fillcolor: 'rgba(34,211,238,0.09)',
      hovertemplate: 'ω/ωₙ = %{x:.3f}<br>DAF = %{y:.3f}×<extra></extra>',
    },
  ];
  if (freqResponse.current_r != null) {
    const idx = freqResponse.r.reduce(
      (best, val, i) => (Math.abs(val - freqResponse.current_r) < Math.abs(freqResponse.r[best] - freqResponse.current_r) ? i : best),
      0
    );
    traces.push({
      type: 'scatter',
      mode: 'markers',
      name: 'Active Forcing Freq.',
      x: [freqResponse.current_r],
      y: [freqResponse.daf[idx]],
      marker: { size: 12, color: '#f43f5e', line: { color: '#fff', width: 2 } },
    });
  }
  return (
    <PlotlyChart
      height={height}
      data={traces}
      layout={{
        title: { text: 'Resonance / Frequency Response (DAF vs. ω/ωₙ)', font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Frequency Ratio r = ω / ωₙ' },
        yaxis: { title: 'Dynamic Amplification Factor (DAF)' },
        shapes: [
          {
            type: 'line',
            xref: 'x',
            yref: 'paper',
            x0: 1,
            x1: 1,
            y0: 0,
            y1: 1,
            line: { color: 'rgba(245,158,11,0.65)', width: 1.4, dash: 'dash' },
          },
        ],
        annotations: [
          {
            x: 1.02,
            y: 0.94,
            xref: 'x',
            yref: 'paper',
            text: 'Resonance (ω = ωₙ)',
            showarrow: false,
            xanchor: 'left',
            font: { size: 10, color: '#fbbf24' },
          },
        ],
      }}
    />
  );
}

export function RootLocusPlot({ rootLocus, height = 310 }) {
  if (!rootLocus?.branch1_re?.length) return null;
  const traces = [
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Pole Branch 1 (c: 0 → 2.2c_c)',
      x: rootLocus.branch1_re,
      y: rootLocus.branch1_im,
      line: { color: '#38bdf8', width: 2.3 },
      text: rootLocus.zeta.map((z, i) => `c=${rootLocus.c[i]}, ζ=${z}`),
      hovertemplate: '%{text}<br>s = %{x:.3f} + %{y:.3f}i<extra>Branch 1</extra>',
    },
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Pole Branch 2 (c: 0 → 2.2c_c)',
      x: rootLocus.branch2_re,
      y: rootLocus.branch2_im,
      line: { color: '#a78bfa', width: 2.3 },
      text: rootLocus.zeta.map((z, i) => `c=${rootLocus.c[i]}, ζ=${z}`),
      hovertemplate: '%{text}<br>s = %{x:.3f} + %{y:.3f}i<extra>Branch 2</extra>',
    },
  ];
  if (rootLocus.current_roots?.length) {
    traces.push({
      type: 'scatter',
      mode: 'markers+text',
      name: 'Current Poles',
      x: rootLocus.current_roots.map((r) => r.re),
      y: rootLocus.current_roots.map((r) => r.im),
      text: rootLocus.current_roots.map((r) => r.exact),
      textposition: 'top center',
      textfont: { color: '#fde68a', size: 10 },
      marker: { size: 12, color: '#f59e0b', symbol: 'diamond', line: { color: '#fff', width: 1.5 } },
    });
  }
  return (
    <PlotlyChart
      height={height}
      data={traces}
      layout={{
        title: { text: 'Root Locus — Pole Migration with Damping (c Sweep)', font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Real Axis Re(s)' },
        yaxis: { title: 'Imaginary Axis Im(s)' },
      }}
    />
  );
}

export function ComparisonPlot({ comparison, height = 310 }) {
  if (!comparison?.series?.length) return null;
  const traces = comparison.series.map((s) => ({
    type: 'scatter',
    mode: 'lines',
    name: s.label,
    x: s.t,
    y: s.displacement,
    line: { color: s.color, width: 2.3 },
    hovertemplate: `${s.label}<br>t=%{x:.2f}s, x=%{y:.4f}m<extra></extra>`,
  }));
  return (
    <PlotlyChart
      height={height}
      data={traces}
      layout={{
        title: {
          text: `Damping Regime Comparison (m=${comparison.mass} kg, k=${comparison.stiffness} N/m)`,
          font: { size: 13, color: '#e2e8f0' },
        },
        xaxis: { title: 'Time t (s)' },
        yaxis: { title: 'Displacement x(t) [m]' },
      }}
    />
  );
}
