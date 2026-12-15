import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Calendar, Trash2, ArrowRight, Download } from 'lucide-react';
import { setActiveProjectId } from '../lib/storage';

export default function ProjectCard({ project, onDelete }) {
  const navigate = useNavigate();

  const handleOpen = () => {
    setActiveProjectId(project.id);
    if (project.status === 'Needs assumptions' || !project.financials) {
      navigate(`/projects/${project.id}/assumptions`);
    } else {
      navigate(`/projects/${project.id}/financials`);
    }
  };

  const handleExportJSON = (e) => {
    e.stopPropagation();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${project.name.replace(/\s+/g, '_')}_model.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Complete':
        return 'status-complete';
      case 'Processing':
        return 'status-processing';
      case 'Needs assumptions':
        return 'status-needs-assumptions';
      default:
        return 'status-draft';
    }
  };

  return (
    <div className="project-card">
      <div>
        <div className="project-card-header">
          <h3 className="project-card-title">{project.name}</h3>
        </div>

        <div className="project-card-meta">
          <div className="project-meta-row">
            <FileText size={14} className="text-muted" />
            <span style={{ wordBreak: 'break-all' }}>{project.fileName || 'Report.pdf'}</span>
          </div>
          <div className="project-meta-row" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} className="text-muted" />
              <span>{project.createdAt || 'Today'}</span>
            </div>
            <span className={`status-badge ${getStatusClass(project.status)}`}>
              {project.status || 'Draft'}
            </span>
          </div>
        </div>
      </div>

      <div className="project-card-actions">
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={handleExportJSON}
            className="btn-icon"
            title="Export JSON Model"
          >
            <Download size={16} />
          </button>
          <button
            onClick={() => onDelete(project.id)}
            className="btn-icon"
            title="Delete Project"
          >
            <Trash2 size={16} />
          </button>
        </div>

        <button onClick={handleOpen} className="btn btn-primary btn-sm">
          <span>Open</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
