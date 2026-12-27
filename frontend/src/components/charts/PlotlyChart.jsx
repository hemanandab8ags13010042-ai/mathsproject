import React, { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';

export const DARK_PLOTLY_LAYOUT = {
  paper_bgcolor: 'rgba(8,16,32,0)',
  plot_bgcolor: 'rgba(6,12,24,0.85)',
  font: { color: '#cbd5e1', family: 'Inter, system-ui, sans-serif', size: 11 },
  margin: { l: 50, r: 22, t: 36, b: 44 },
  xaxis: {
    gridcolor: 'rgba(56,189,248,0.12)',
    zerolinecolor: 'rgba(148,163,184,0.45)',
    zerolinewidth: 1.2,
    tickfont: { color: '#94a3b8', size: 10 },
  },
  yaxis: {
    gridcolor: 'rgba(56,189,248,0.12)',
    zerolinecolor: 'rgba(148,163,184,0.45)',
    zerolinewidth: 1.2,
    tickfont: { color: '#94a3b8', size: 10 },
  },
  legend: {
    bgcolor: 'rgba(8,16,32,0.7)',
    bordercolor: 'rgba(56,189,248,0.2)',
    borderwidth: 1,
    font: { size: 10, color: '#e2e8f0' },
  },
  hovermode: 'closest',
};

export default function PlotlyChart({ data, layout = {}, config = {}, height = 300, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mergedLayout = {
      ...DARK_PLOTLY_LAYOUT,
      ...layout,
      xaxis: { ...DARK_PLOTLY_LAYOUT.xaxis, ...(layout.xaxis || {}) },
      yaxis: { ...DARK_PLOTLY_LAYOUT.yaxis, ...(layout.yaxis || {}) },
      legend: { ...DARK_PLOTLY_LAYOUT.legend, ...(layout.legend || {}) },
      margin: { ...DARK_PLOTLY_LAYOUT.margin, ...(layout.margin || {}) },
      autosize: true,
      height,
    };

    Plotly.react(el, data || [], mergedLayout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      ...config,
    });

    const ro = new ResizeObserver(() => {
      if (ref.current) Plotly.Plots.resize(ref.current);
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [data, layout, config, height]);

  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={ref} className={`w-full ${className}`} style={{ minHeight: height }} />;
}
