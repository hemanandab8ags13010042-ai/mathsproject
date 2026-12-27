import React from 'react';
import PlotlyChart from './PlotlyChart';

export default function ResponsePlot({ stability, showVelocity = false, height = 310, title }) {
  const tr = stability?.time_response;
  if (!tr?.t?.length) return null;

  const traces = [
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Displacement x(t) [m]',
      x: tr.t,
      y: tr.displacement,
      line: { color: '#22d3ee', width: 2.5 },
      hovertemplate: 't = %{x:.3f} s<br>x = %{y:.4f} m<extra></extra>',
    },
  ];

  if (tr.envelope_upper?.length === tr.t.length) {
    traces.push(
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Envelope ±Ae^(−ζωₙt)',
        x: tr.t,
        y: tr.envelope_upper,
        line: { color: '#3b82f6', width: 1.2, dash: 'dash' },
        hoverinfo: 'skip',
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Lower Envelope',
        x: tr.t,
        y: tr.envelope_lower,
        line: { color: '#3b82f6', width: 1.2, dash: 'dash' },
        showlegend: false,
        hoverinfo: 'skip',
      }
    );
  }

  if (showVelocity && tr.velocity?.length) {
    traces.push({
      type: 'scatter',
      mode: 'lines',
      name: 'Velocity v(t) [m/s]',
      x: tr.t,
      y: tr.velocity,
      line: { color: '#f59e0b', width: 1.7, dash: 'dot' },
      yaxis: 'y2',
    });
  }

  return (
    <PlotlyChart
      height={height}
      data={traces}
      layout={{
        title: {
          text: title || `Structural Displacement Response — ${stability?.damping_regime || ''}`,
          font: { size: 13, color: '#e2e8f0' },
        },
        xaxis: { title: 'Time t (s)' },
        yaxis: { title: 'Displacement x(t) (m)' },
        ...(showVelocity
          ? {
              yaxis2: {
                title: 'Velocity v(t) (m/s)',
                overlaying: 'y',
                side: 'right',
                showgrid: false,
                tickfont: { color: '#fbbf24', size: 10 },
              },
            }
          : {}),
      }}
    />
  );
}
