import React from 'react';
import PlotlyChart from './PlotlyChart';

export default function TransformPlot({ result, height = 340 }) {
  if (!result?.original?.roots?.length) return null;

  const origRoots = result.original.roots;
  const transRoots = result.transformed?.roots || [];
  const pairs = result.root_pairs || [];

  const allRe = [...origRoots.map((r) => r.re), ...transRoots.map((r) => r.re)];
  const allIm = [...origRoots.map((r) => r.im), ...transRoots.map((r) => r.im)];
  const xMin = Math.min(...allRe, -2) - 1.5;
  const xMax = Math.max(...allRe, 2) + 1.5;
  const yMin = Math.min(...allIm, -1.5) - 1.2;
  const yMax = Math.max(...allIm, 1.5) + 1.2;

  const annotations = pairs
    .filter((p) => !p.omitted && p.trans_re !== null && p.trans_im !== null)
    .map((p) => ({
      x: p.trans_re,
      y: p.trans_im,
      ax: p.orig_re,
      ay: p.orig_im,
      xref: 'x',
      yref: 'y',
      axref: 'x',
      ayref: 'y',
      showarrow: true,
      arrowhead: 2,
      arrowsize: 1.1,
      arrowwidth: 1.4,
      arrowcolor: 'rgba(148, 163, 184, 0.65)',
    }));

  const data = [
    {
      type: 'scatter',
      mode: 'markers+text',
      name: 'Original Roots (α)',
      x: origRoots.map((r) => r.re),
      y: origRoots.map((r) => r.im),
      text: origRoots.map((r) => r.exact),
      textposition: 'top center',
      textfont: { color: '#67e8f9', size: 11 },
      hovertemplate: 'Original α = <b>%{text}</b><br>(%{x:.3f}, %{y:.3f}i)<extra></extra>',
      marker: { size: 12, color: '#22d3ee', line: { color: '#ecfeff', width: 2 }, symbol: 'circle' },
    },
    {
      type: 'scatter',
      mode: 'markers+text',
      name: 'Transformed Roots (β)',
      x: transRoots.map((r) => r.re),
      y: transRoots.map((r) => r.im),
      text: transRoots.map((r) => r.exact),
      textposition: 'bottom center',
      textfont: { color: '#fcd34d', size: 11 },
      hovertemplate: 'Transformed β = <b>%{text}</b><br>(%{x:.3f}, %{y:.3f}i)<extra></extra>',
      marker: { size: 12, color: '#f59e0b', line: { color: '#fffbeb', width: 2 }, symbol: 'diamond' },
    },
  ];

  return (
    <PlotlyChart
      height={height}
      data={data}
      layout={{
        title: { text: `Root Mapping: ${result.rule_label}`, font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Real Axis', range: [xMin, xMax] },
        yaxis: { title: 'Imaginary Axis', range: [yMin, yMax] },
        annotations,
      }}
    />
  );
}
