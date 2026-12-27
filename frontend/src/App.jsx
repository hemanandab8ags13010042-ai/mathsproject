import React from 'react';
import { SimProvider, useSim } from './context/SimContext';
import DashboardLayout from './components/layout/DashboardLayout';
import { ToastContainer } from './components/ui';
import LandingPage from './pages/LandingPage';
import OverviewPage from './pages/OverviewPage';
import StructureDesignerPage from './pages/StructureDesignerPage';
import EquationFormationPage from './pages/EquationFormationPage';
import RootAnalyzerPage from './pages/RootAnalyzerPage';
import TransformationLabPage from './pages/TransformationLabPage';
import StabilityAnalyzerPage from './pages/StabilityAnalyzerPage';
import LiveVisualizationPage from './pages/LiveVisualizationPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

function StructuraXShell() {
  const { view, activePage, toasts, dismissToast } = useSim();

  const renderModule = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'designer':
        return <StructureDesignerPage />;
      case 'equations':
        return <EquationFormationPage />;
      case 'roots':
        return <RootAnalyzerPage />;
      case 'transformations':
        return <TransformationLabPage />;
      case 'stability':
        return <StabilityAnalyzerPage />;
      case 'visualizer':
        return <LiveVisualizationPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingPage />
      ) : (
        <DashboardLayout>{renderModule()}</DashboardLayout>
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <SimProvider>
      <StructuraXShell />
    </SimProvider>
  );
}
