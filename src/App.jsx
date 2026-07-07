import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SimulatedClockProvider } from './contexts/SimulatedClockContext';
import ScreeningPage from './pages/participant/ScreeningPage';
import WelcomePage from './pages/participant/WelcomePage';
import ConsentPage from './pages/participant/ConsentPage';

import DemographicsPage from './pages/participant/baseline/DemographicsPage';
import MEQ13Page from './pages/participant/baseline/MEQ13Page';
import IUS12Page from './pages/participant/baseline/IUS12Page';
import RRS10Page from './pages/participant/baseline/RRS10Page';
import IPS3Page from './pages/participant/baseline/IPS3Page';
import BaselineCompletePage from './pages/participant/baseline/BaselineCompletePage';
import EmaRouter from './pages/participant/EmaRouter';
import ExitFlow from './pages/participant/exit/ExitFlow';
import WithdrawalPage from './pages/participant/WithdrawalPage';
import SettingsPage from './pages/participant/SettingsPage';
import ResearcherLogin from './pages/researcher/ResearcherLogin';
import Dashboard from './pages/researcher/Dashboard';
import DevPanel from './pages/dev/DevPanel';
import DevClockOverlay from './components/DevClockOverlay';

export default function App() {
  return (
    <SimulatedClockProvider>
      <BrowserRouter>
        <DevClockOverlay />
        <Routes>
          {/* Participant flow */}
          <Route path="/" element={<EmaRouter />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/screening" element={<ScreeningPage />} />
          <Route path="/consent" element={<ConsentPage />} />
          <Route path="/baseline/demographics" element={<DemographicsPage />} />
          <Route path="/baseline/meq" element={<MEQ13Page />} />
          <Route path="/baseline/ius12" element={<IUS12Page />} />
          <Route path="/baseline/rrs10" element={<RRS10Page />} />
          <Route path="/baseline/ips3" element={<IPS3Page />} />
          <Route path="/baseline/complete" element={<BaselineCompletePage />} />
          <Route path="/exit" element={<ExitFlow />} />
          <Route path="/withdraw" element={<WithdrawalPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Researcher dashboard */}
          <Route path="/researcher" element={<ResearcherLogin />} />
          <Route path="/researcher/dashboard" element={<Dashboard />} />

          {/* Dev/Testing Mode */}
          <Route path="/dev" element={<DevPanel />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SimulatedClockProvider>
  );
}
