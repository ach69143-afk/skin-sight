import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { usePatient } from './context/PatientContext';

import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import Home from './pages/Home';
import UploadPage from './pages/UploadPage';
import ResultsPage from './pages/ResultsPage';
import ExplainabilityPage from './pages/ExplainabilityPage';
import ChatPage from './pages/ChatPage';
import ReportPage from './pages/ReportPage';
import TestedResultsPage from './pages/TestedResultsPage';
import HowToUsePage from './pages/HowToUsePage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { patient } = usePatient();
  if (!patient) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/home" element={<Home />} />
                <Route path="/upload" element={<UploadPage />} />
                <Route path="/results" element={<ResultsPage />} />
                <Route path="/explainability" element={<ExplainabilityPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/report" element={<ReportPage />} />
                <Route path="/tested-results" element={<TestedResultsPage />} />
                <Route path="/how-to-use" element={<HowToUsePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/home" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
