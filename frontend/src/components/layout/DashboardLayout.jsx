import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useSim } from '../../context/SimContext';
import { AlertCircle } from 'lucide-react';

export default function DashboardLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { backendOnline } = useSim();

  return (
    <div className="min-h-screen flex bg-navy-950 blueprint-bg">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        {backendOnline === false && (
          <div className="mx-4 sm:mx-6 mt-4 flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 no-print">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Flask backend API is currently unreachable. Start the backend server with{' '}
              <code className="font-mono text-rose-100">py backend/app.py</code> (port 5000) to enable live SymPy calculations and PDF exports.
            </span>
          </div>
        )}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
