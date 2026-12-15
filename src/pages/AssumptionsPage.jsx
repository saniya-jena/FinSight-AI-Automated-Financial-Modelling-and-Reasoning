import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, AlertCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import PageHeader from '../components/PageHeader';
import AssumptionTable from '../components/AssumptionTable';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { getProject, saveProject, setActiveProjectId } from '../lib/storage';
import { computeFinancials, fetchAssumptions, saveAssumptionsApi } from '../lib/api';

export default function AssumptionsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [assumptionsState, setAssumptionsState] = useState({});
  const [isComputing, setIsComputing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setActiveProjectId(projectId);
    const p = getProject(projectId);
    if (p) {
      setProject(p);
      // Project files are authoritative. Clear prior data while this project's
      // assumptions.json is being read so a project switch cannot show stale rows.
      setAssumptionsState({});
    }

    // Fetch assumptions from backend API
    fetchAssumptions(projectId)
      .then((res) => {
        if (!cancelled && res?.project_id === projectId && res.assumptions) {
          console.log("Fetched assumptions:", Object.keys(res.assumptions).length);
          setAssumptionsState(res.assumptions);
          if (p) {
            const updated = { ...p, assumptions: res.assumptions };
            saveProject(updated);
            setProject(updated);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn('Could not fetch backend assumptions:', err);
          setErrorMessage('Unable to load assumptions for this project.');
        }
      });
    return () => { cancelled = true; };
  }, [projectId]);

  if (!project) {
    return (
      <div className="app-layout">
        <Sidebar currentProjectId={projectId} />
        <div className="main-wrapper">
          <PageHeader title="Assumptions" />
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

  const handleAssumptionsChange = (newAssumptions) => {
    setAssumptionsState(newAssumptions);
  };

  const handleSaveAndCompute = async () => {
    setIsComputing(true);
    setErrorMessage('');

    try {
      // 1. Sync updated assumptions via backend API
      await saveAssumptionsApi(projectId, assumptionsState);

      // 2. Call dedicated compute API
      const apiResult = await computeFinancials(
        projectId,
        // Preserve the complete permanent-assumption records. Flattening here
        // used to overwrite assumptions.json with a partial scalar payload.
        assumptionsState,
        project.resolved_business_parameters || null,
        project.financial_formulas || null
      );

      // 3. Save assumptions, calculated parameters, and updated financial statements locally
      const updatedProject = {
        ...project,
        status: 'Complete',
        assumptions: assumptionsState,
        calculated_business_parameters: apiResult.calculated_business_parameters || project.calculated_business_parameters,
        financials: apiResult.calculated_financials || apiResult.financials || project.financials
      };

      saveProject(updatedProject);
      setProject(updatedProject);
      setIsComputing(false);

      // Navigate to Financials
      navigate(`/projects/${projectId}/financials`);
    } catch (err) {
      console.warn('API compute warning, applying fallback update:', err);

      // Even if external backend is unreachable, save assumptions and progress
      const updatedProject = {
        ...project,
        status: 'Complete',
        assumptions: assumptionsState
      };
      saveProject(updatedProject);
      setProject(updatedProject);
      setIsComputing(false);

      navigate(`/projects/${projectId}/financials`);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar currentProjectId={projectId} />

      <div className="main-wrapper">
        <PageHeader
          projectName={project.name}
          title="Assumptions"
          actionButton={
            <button
              onClick={handleSaveAndCompute}
              disabled={isComputing}
              className="btn btn-primary"
            >
              <Save size={16} />
              <span>{isComputing ? 'Computing...' : 'Save & Compute'}</span>
            </button>
          }
        />

        <div className="page-container">
          {errorMessage && (
            <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {isComputing ? (
            <LoadingState
              title="Executing Calculator"
              message="Submitting parameters and computing financial statement projections..."
              currentStepIndex={6}
            />
          ) : (
            <AssumptionTable
              assumptions={assumptionsState}
              onChange={handleAssumptionsChange}
            />
          )}
        </div>
      </div>
    </div>
  );
}
