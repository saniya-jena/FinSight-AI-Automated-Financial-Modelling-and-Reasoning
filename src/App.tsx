import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProjectsPage from './pages/ProjectsPage';
import AssumptionsPage from './pages/AssumptionsPage';
import FormulaEditorPage from './pages/FormulaEditorPage';
import FinancialsPage from './pages/FinancialsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId/assumptions" element={<AssumptionsPage />} />
        <Route path="/projects/:projectId/formulas" element={<FormulaEditorPage />} />
        <Route path="/projects/:projectId/financials" element={<FinancialsPage />} />
        <Route path="*" element={<Navigate to="/projects" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
