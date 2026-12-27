const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      const text = await res.text().catch(() => '');
      if (text) msg = text.slice(0, 180);
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  getSamples: () => request('/samples'),
  analyzePolynomial: (payload) =>
    request('/polynomial/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  transformPolynomial: (payload) =>
    request('/polynomial/transform', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateStability: (payload) =>
    request('/stability/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  compareDamping: (payload) =>
    request('/stability/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getHistory: (limit = 50, module) =>
    request(`/history?limit=${limit}${module ? `&module=${encodeURIComponent(module)}` : ''}`),
  getHistoryItem: (id) => request(`/history/${id}`),
  deleteHistoryItem: (id) => request(`/history/${id}`, { method: 'DELETE' }),
  clearHistory: () => request('/history/clear', { method: 'POST' }),
  getSettings: () => request('/settings'),
  saveSettings: (updates) =>
    request('/settings', {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  downloadPdfReport: async (payload, fallbackName = 'STRUCTURAX_Report.pdf') => {
    const res = await fetch(`${API_BASE}/reports/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let msg = `PDF export failed (${res.status})`;
      try {
        const err = await res.json();
        if (err?.error) msg = err.error;
      } catch {
        /* ignore */
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  downloadHistoryPdf: async (simId) => {
    const res = await fetch(`${API_BASE}/reports/pdf/${simId}`);
    if (!res.ok) {
      throw new Error(`Failed to export simulation #${simId} PDF.`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `STRUCTURAX_Sim_${simId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
