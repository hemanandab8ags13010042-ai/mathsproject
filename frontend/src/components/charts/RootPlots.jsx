import React from 'react';
import PlotlyChart from './PlotlyChart';

export function ComplexPlanePlot({ roots = [], title = 'Complex Plane (Argand Diagram)', height = 300 }) {
  const reals = roots.filter((r) => r.is_real);
  const complexes = roots.filter((r) => !r.is_real);

  const allRe = roots.map((r) => r.re);
  const allIm = roots.map((r) => r.im);
  const xMin = Math.min(...allRe, -2) - 1.5;
  const xMax = Math.max(...allRe, 2) + 1.5;
  const yMin = Math.min(...allIm, -2) - 1.5;
  const yMax = Math.max(...allIm, 2) + 1.5;

  const traces = [];
  if (reals.length) {
    traces.push({
      type: 'scatter',
      mode: 'markers+text',
      name: 'Real Roots',
      x: reals.map((r) => r.re),
      y: reals.map((r) => r.im),
      text: reals.map((r) => r.exact),
      textposition: 'top center',
      textfont: { color: '#67e8f9', size: 11 },
      hovertemplate: '<b>%{text}</b><br>Re: %{x:.4f}<br>Im: %{y:.4f}<extra>Real Root</extra>',
      marker: {
        size: 13,
        color: '#22d3ee',
        line: { color: '#ecfeff', width: 2 },
        symbol: 'circle',
      },
    });
  }
  if (complexes.length) {
    traces.push({
      type: 'scatter',
      mode: 'markers+text',
      name: 'Complex Roots',
      x: complexes.map((r) => r.re),
      y: complexes.map((r) => r.im),
      text: complexes.map((r) => r.exact),
      textposition: 'top right',
      textfont: { color: '#c4b5fd', size: 11 },
      hovertemplate: '<b>%{text}</b><br>Re: %{x:.4f}<br>Im: %{y:.4f}<extra>Complex Root</extra>',
      marker: {
        size: 13,
        color: '#a78bfa',
        line: { color: '#f5f3ff', width: 2 },
        symbol: 'diamond',
      },
    });
  }

  return (
    <PlotlyChart
      height={height}
      data={traces}
      layout={{
        title: { text: title, font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Real Axis Re(z)', range: [xMin, xMax] },
        yaxis: { title: 'Imaginary Axis Im(z)', range: [yMin, yMax] },
        shapes: [
          {
            type: 'rect',
            xref: 'x',
            yref: 'y',
            x0: xMin,
            x1: 0,
            y0: yMin,
            y1: yMax,
            fillcolor: 'rgba(16,185,129,0.07)',
            line: { width: 0 },
            layer: 'below',
          },
          {
            type: 'line',
            xref: 'x',
            yref: 'y',
            x0: 0,
            x1: 0,
            y0: yMin,
            y1: yMax,
            line: { color: 'rgba(34,211,238,0.55)', width: 1.5, dash: 'dash' },
          },
        ],
        annotations: [
          {
            x: xMin + 0.15,
            y: yMax - 0.35,
            text: 'Stable LHP (Re < 0)',
            showarrow: false,
            xanchor: 'left',
            font: { size: 10, color: '#34d399' },
          },
        ],
      }}
    />
  );
}

export function RealNumberLinePlot({ roots = [], height = 180 }) {
  const realRoots = roots.filter((r) => r.is_real);
  const allRe = realRoots.map((r) => r.re);
  const xMin = allRe.length ? Math.min(...allRe, -1) - 1.5 : -4;
  const xMax = allRe.length ? Math.max(...allRe, 1) + 1.5 : 4;

  const data = [
    {
      type: 'scatter',
      mode: 'lines',
      x: [xMin, xMax],
      y: [0, 0],
      line: { color: '#38bdf8', width: 2.5 },
      hoverinfo: 'skip',
      showlegend: false,
    },
    {
      type: 'scatter',
      mode: 'markers+text',
      name: 'Real Roots',
      x: realRoots.map((r) => r.re),
      y: realRoots.map(() => 0),
      text: realRoots.map((r) => `${r.exact}${r.multiplicity > 1 ? ` (×${r.multiplicity})` : ''}`),
      textposition: 'top center',
      textfont: { color: '#f8fafc', size: 11 },
      hovertemplate: 'Root: <b>%{text}</b><br>Value: %{x:.5f}<extra></extra>',
      marker: {
        size: 14,
        color: '#22d3ee',
        line: { color: '#050a14', width: 2 },
      },
    },
  ];

  return (
    <PlotlyChart
      height={height}
      data={data}
      layout={{
        title: { text: 'Real Number Line Projection', font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: 'Real Value', range: [xMin, xMax] },
        yaxis: { visible: false, range: [-0.8, 1.1] },
        margin: { l: 28, r: 28, t: 36, b: 40 },
        showlegend: false,
      }}
    />
  );
}

export function PolynomialCurvePlot({ curve, roots = [], variable = 'x', height = 290 }) {
  if (!curve?.x?.length) return null;
  const realRoots = roots.filter((r) => r.is_real);

  // Clip extreme vertical outliers for readability
  const ys = curve.y || [];
  const absSorted = ys.map((v) => Math.abs(v)).sort((a, b) => a - b);
  const p90 = absSorted[Math.floor(absSorted.length * 0.9)] || 20;
  const yCap = Math.max(10, p90 * 1.35);

  const data = [
    {
      type: 'scatter',
      mode: 'lines',
      name: `P(${variable})`,
      x: curve.x,
      y: curve.y,
      line: { color: '#38bdf8', width: 2.5 },
      hovertemplate: `${variable}=%{x:.3f}, P(${variable})=%{y:.3f}<extra></extra>`,
    },
  ];
  if (realRoots.length) {
    data.push({
      type: 'scatter',
      mode: 'markers+text',
      name: 'x-intercepts (Real Roots)',
      x: realRoots.map((r) => r.re),
      y: realRoots.map(() => 0),
      text: realRoots.map((r) => r.exact),
      textposition: 'bottom center',
      textfont: { color: '#34d399', size: 11 },
      marker: { size: 10, color: '#34d399', line: { color: '#050a14', width: 1.5 } },
    });
  }

  return (
    <PlotlyChart
      height={height}
      data={data}
      layout={{
        title: { text: `Polynomial Curve y = P(${variable})`, font: { size: 13, color: '#e2e8f0' } },
        xaxis: { title: variable },
        yaxis: { title: `P(${variable})`, range: [-yCap, yCap] },
      }}
    />
  );
}

export function RootDistributionPlot({ polyResult, height = 250 }) {
  if (!polyResult?.roots?.length) return null;
  const counts = { Rational: 0, Irrational: 0, 'Purely Imaginary': 0, Complex: 0, 'Real (Numerical)': 0 };
  for (const r of polyResult.roots) {
    counts[r.classification] = (counts[r.classification] || 0) + (r.multiplicity || 1);
  }
  const labels = Object.keys(counts).filter((k) => counts[k] > 0);
  const values = labels.map((k) => counts[k]);
  const colors = labels.map((k) =>
    k === 'Rational' ? '#22d3ee' : k === 'Irrational' ? '#3b82f6' : k === 'Purely Imaginary' ? '#a78bfa' : '#f472b6'
  );

  return (
    <PlotlyChart
      height={height}
      data={[
        {
          type: 'bar',
          x: labels,
          y: values,
          marker: { color: colors, line: { color: '#0f172a', width: 1 } },
          text: values.map(String),
          textposition: 'auto',
          textfont: { color: '#ffffff' },
        },
      ]}
      layout={{
        title: { text: 'Root Classification Distribution', font: { size: 13, color: '#e2e8f0' } },
        yaxis: { title: 'Count (with multiplicity)', dtick: 1 },
        showlegend: false,
      }}
    />
  );
}
