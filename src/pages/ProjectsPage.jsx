import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UploadCloud, FileText, X, AlertCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import PageHeader from '../components/PageHeader';
import ProjectCard from '../components/ProjectCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { getProjects, saveProject, deleteProject, setActiveProjectId } from '../lib/storage';
import { uploadAndAnalyzePDF, deleteProjectWorkspaceBackend, checkBackendHealth } from '../lib/api';
import { normalizeBackendResponse } from '../lib/financialMapping';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projectsList, setProjectsList] = useState(getProjects());
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Project Form state
  const [projectName, setProjectName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');


  const handleDelete = async (id) => {
    deleteProject(id);
    await deleteProjectWorkspaceBackend(id);
    setProjectsList(getProjects());
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setErrorMessage('Please select a valid PDF file (.pdf).');
        setSelectedFile(null);
        return;
      }
      setErrorMessage('');
      setSelectedFile(file);
      if (!projectName) {
        setProjectName(file.name.replace(/\.pdf$/i, '').replace(/[_-]/g, ' '));
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setErrorMessage('Please drop a valid PDF file (.pdf).');
        return;
      }
      setErrorMessage('');
      setSelectedFile(file);
      if (!projectName) {
        setProjectName(file.name.replace(/\.pdf$/i, '').replace(/[_-]/g, ' '));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Please select an annual report PDF file.');
      return;
    }

    setErrorMessage('');

    // Pre-flight health check to verify backend operational status
    const health = await checkBackendHealth();
    if (!health.online) {
      setErrorMessage(health.message || 'Backend server is offline or unreachable. Please start local FastAPI server on port 8000.');
      return;
    }

    const name = projectName.trim() || 'New Financial Project';
    const projectId = `proj_${Date.now()}`;

    // Create draft project entry in localStorage
    const newProject = {
      id: projectId,
      name,
      fileName: selectedFile.name,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Processing',
      assumptions: {},
      financials: null
    };

    saveProject(newProject);
    setActiveProjectId(projectId);
    setProjectsList(getProjects());
    setIsAnalyzing(true);

    try {
      // Call dedicated API client POST /api/analyze with projectId
      const rawData = await uploadAndAnalyzePDF(selectedFile, name, projectId);
      const normalized = normalizeBackendResponse(rawData);

      // Save extracted outputs to project
      const completedProject = {
        ...newProject,
        status: 'Needs assumptions',
        financial_registry: rawData.financial_registry || null,
        resolved_business_parameters: rawData.resolved_business_parameters || null,
        assumptions: normalized.assumptions,
        financials: null
      };

      saveProject(completedProject);
      setProjectsList(getProjects());
      setIsAnalyzing(false);
      setIsModalOpen(false);

      // Navigate to assumptions page on success
      navigate(`/projects/${projectId}/assumptions`);
    } catch (err) {
      console.error('PDF upload & analyze failed:', err);
      setIsAnalyzing(false);

      let friendlyMsg = err.message || 'Failed to analyze PDF. Please check server logs and try again.';
      if (friendlyMsg.includes('Failed to fetch') || friendlyMsg.includes('NetworkError')) {
        friendlyMsg = 'Unable to connect to local backend. Please ensure FastAPI server is running on http://localhost:8000.';
      }
      setErrorMessage(friendlyMsg);

      // Mark status as draft/error
      saveProject({ ...newProject, status: 'Draft' });
      setProjectsList(getProjects());
    }
  };



  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-wrapper">
        <PageHeader
          title="Projects"
          actionButton={
            <button
              onClick={() => {
                setProjectName('');
                setSelectedFile(null);
                setErrorMessage('');
                setIsModalOpen(true);
              }}
              className="btn btn-primary"
            >
              <Plus size={16} />
              <span>New Project</span>
            </button>
          }
        />

        <div className="page-container">
          <div className="info-banner">
            <div className="info-banner-content">
              <FileText className="info-banner-icon" />
              <span>
                Models are saved in your browser. Use the <strong>Export</strong> button on each project to save a JSON model to your device.
              </span>
            </div>
          </div>

          {projectsList.length === 0 ? (
            <EmptyState
              title="No Projects Found"
              description="Get started by creating a new project and uploading an annual report."
              action={
                <button
                  onClick={() => {
                    setProjectName('');
                    setSelectedFile(null);
                    setErrorMessage('');
                    setIsModalOpen(true);
                  }}
                  className="btn btn-primary"
                >
                  <Plus size={16} />
                  <span>Create Project</span>
                </button>
              }
            />
          ) : (
            <div className="projects-grid">
              {projectsList.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Project Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">New Project</h2>
              <button
                onClick={() => !isAnalyzing && setIsModalOpen(false)}
                className="btn-icon"
                disabled={isAnalyzing}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {isAnalyzing ? (
                <LoadingState
                  title="Annual report analysis in progress"
                  message="The report has been submitted to the backend. This screen will update only after document parsing, intelligence extraction, and formula-registry generation have actually completed."
                  currentStepIndex={0}
                  steps={['Submitting report to backend and awaiting verified pipeline completion...']}
                />
              ) : (
                <form onSubmit={handleSubmit}>
                  {errorMessage && (
                    <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '10px 14px', borderRadius: '6px', fontSize: '0.82rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertCircle size={16} />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Project Name</label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="e.g., Solar Power Plant FY25 Expansion"
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Annual Report PDF</label>

                    {selectedFile ? (
                      <div className="file-selected-box">
                        <div className="file-info">
                          <FileText size={20} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{selectedFile.name}</div>
                            <div style={{ fontSize: '0.72rem', opacity: 0.8 }}>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedFile(null)}
                          className="btn-icon"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`dropzone ${isDragging ? 'active' : ''}`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('pdf-file-input').click()}
                      >
                        <UploadCloud className="dropzone-icon" />
                        <div className="dropzone-text">
                          <strong>Click to upload</strong> or drag and drop
                        </div>
                        <div className="dropzone-subtext">Annual report PDF files only (.pdf)</div>
                        <input
                          id="pdf-file-input"
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={handleFileChange}
                          style={{ display: 'none' }}
                        />
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifySelf: 'flex-end', gap: '10px', marginTop: '24px' }}>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="btn btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedFile}
                      className="btn btn-primary"
                    >
                      <span>Upload & Analyze</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
