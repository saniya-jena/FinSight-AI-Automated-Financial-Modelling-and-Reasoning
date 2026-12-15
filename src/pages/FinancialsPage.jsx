import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sliders, Download } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import PageHeader from '../components/PageHeader';
import FinancialTable from '../components/FinancialTable';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { getProject, saveProject, setActiveProjectId } from '../lib/storage';
import { exportFinancialsToExcel } from '../lib/exportExcel';
import { fetchFinancials } from '../lib/api';

export default function FinancialsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [activeTab, setActiveTab] = useState('income_statement');

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setActiveProjectId(projectId);
    const p = getProject(projectId);
    if (p) {
      // Keep browser storage as project metadata only. Financial results always
      // come from calculated_financials.json in the selected project workspace.
      setProject({ ...p, financials: {} });
    }
    fetchFinancials(projectId)
      .then((res) => {
        if (!cancelled && res?.project_id === projectId && res.financials) {
          if (p) {
            const updated = { ...p, financials: res.financials };
            saveProject(updated);
            setProject(updated);
          } else {
            setProject((prev) => (prev ? { ...prev, financials: res.financials } : prev));
          }
        }
      })
      .catch((err) => {
        if (!cancelled) console.warn('Could not fetch backend financials:', err);
      });
    return () => { cancelled = true; };
  }, [projectId]);

  if (!project) {
    return (
      <div className="app-layout">
        <Sidebar currentProjectId={projectId} />
        <div className="main-wrapper">
          <PageHeader title="Financial Statements" />
          <div className="page-container">
            <ErrorState
              title="Project Not Found"
              message="The requested project could not be found."
              onRetry={() => navigate('/projects')}
            />
          </div>
        </div>
      </div>
    );
  }

  const hasFinancials = project.financials && Object.keys(project.financials).length > 0;

  const handleExportExcel = () => {
    if (project && project.financials) {
      exportFinancialsToExcel(project.name, project.financials);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar currentProjectId={projectId} />

      <div className="main-wrapper">
        <PageHeader
          projectName={project.name}
          title="Financial Statements"
          actionButton={
            <div style={{ display: 'flex', gap: '10px' }}>
              {hasFinancials && (
                <button
                  onClick={handleExportExcel}
                  className="btn btn-secondary"
                  title="Export all financial statement sheets to Excel (.xlsx)"
                >
                  <Download size={16} />
                  <span>Export to Excel</span>
                </button>
              )}
              <button
                onClick={() => navigate(`/projects/${projectId}/assumptions`)}
                className="btn btn-secondary"
              >
                <Sliders size={16} />
                <span>Edit Assumptions</span>
              </button>
            </div>
          }
        />

        <div className="page-container">
          {!hasFinancials ? (
            <EmptyState
              title="No Financial Outputs Computed"
              description="This project does not have computed financial statement results yet. Configure your project parameters and click Save & Compute."
              action={
                <button
                  onClick={() => navigate(`/projects/${projectId}/assumptions`)}
                  className="btn btn-primary"
                >
                  <Sliders size={16} />
                  <span>Go to Assumptions</span>
                </button>
              }
            />
          ) : (
            <div className="financials-container">
              <div className="tabs-header">
                <button
                  onClick={() => setActiveTab('income_statement')}
                  className={`tab-btn ${activeTab === 'income_statement' ? 'active' : ''}`}
                >
                  Income Statement
                </button>
                <button
                  onClick={() => setActiveTab('balance_sheet')}
                  className={`tab-btn ${activeTab === 'balance_sheet' ? 'active' : ''}`}
                >
                  Balance Sheet
                </button>
                <button
                  onClick={() => setActiveTab('cash_flow')}
                  className={`tab-btn ${activeTab === 'cash_flow' ? 'active' : ''}`}
                >
                  Cash Flow
                </button>
                <button
                  onClick={() => setActiveTab('tax_schedule')}
                  className={`tab-btn ${activeTab === 'tax_schedule' ? 'active' : ''}`}
                >
                  Tax Schedule
                </button>
              </div>

              <FinancialTable type={activeTab} data={project.financials} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
