import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Folder, Sliders, Table, Code2, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { getProjects, getActiveProjectId, setActiveProjectId } from '../lib/storage';

export default function Sidebar({ currentProjectId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const projects = getProjects();
  const activeId = currentProjectId || getActiveProjectId() || (projects[0] ? projects[0].id : null);

  // Load collapse state from localStorage
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const nextState = !prev;
      localStorage.setItem('sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  const handleProjectSelect = (e) => {
    const selectedId = e.target.value;
    if (selectedId) {
      setActiveProjectId(selectedId);
      if (location.pathname.includes('/assumptions')) {
        navigate(`/projects/${selectedId}/assumptions`);
      } else if (location.pathname.includes('/formulas')) {
        navigate(`/projects/${selectedId}/formulas`);
      } else if (location.pathname.includes('/financials')) {
        navigate(`/projects/${selectedId}/financials`);
      } else {
        navigate('/projects');
      }
    }
  };

  const isProjectsActive = location.pathname === '/' || location.pathname === '/projects' || location.pathname.startsWith('/projects?');
  const isAssumptionsActive = location.pathname.includes('/assumptions');
  const isFormulasActive = location.pathname.includes('/formulas');
  const isFinancialsActive = location.pathname.includes('/financials');

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!isCollapsed && (
          <div className="sidebar-brand-group">
            <Link to="/projects" className="sidebar-brand">
              Finance <span className="highlight">Engine</span>
            </Link>
          </div>
        )}

        <button
          onClick={toggleSidebar}
          className="sidebar-toggle-btn"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          {!isCollapsed && <div className="nav-section-title">WORKSPACE</div>}
          <Link
            to="/projects"
            className={`nav-item ${isProjectsActive ? 'active' : ''}`}
            title="Projects"
          >
            <Folder className="nav-item-icon" />
            {!isCollapsed && <span>Projects</span>}
          </Link>
        </div>

        <div className="nav-section">
          {!isCollapsed && <div className="nav-section-title">INPUTS & LOGIC</div>}
          <Link
            to={activeId ? `/projects/${activeId}/assumptions` : '#'}
            className={`nav-item ${isAssumptionsActive ? 'active' : ''} ${!activeId ? 'disabled' : ''}`}
            title="Assumptions"
            onClick={(e) => {
              if (!activeId) e.preventDefault();
            }}
          >
            <Sliders className="nav-item-icon" />
            {!isCollapsed && <span>Assumptions</span>}
          </Link>
          <Link
            to={activeId ? `/projects/${activeId}/formulas` : '#'}
            className={`nav-item ${isFormulasActive ? 'active' : ''} ${!activeId ? 'disabled' : ''}`}
            title="Formula Editor"
            onClick={(e) => {
              if (!activeId) e.preventDefault();
            }}
          >
            <Code2 className="nav-item-icon" />
            {!isCollapsed && <span>Formula Editor</span>}
          </Link>
        </div>

        <div className="nav-section">
          {!isCollapsed && <div className="nav-section-title">OUTPUTS</div>}
          <Link
            to={activeId ? `/projects/${activeId}/financials` : '#'}
            className={`nav-item ${isFinancialsActive ? 'active' : ''} ${!activeId ? 'disabled' : ''}`}
            title="Financials"
            onClick={(e) => {
              if (!activeId) e.preventDefault();
            }}
          >
            <Table className="nav-item-icon" />
            {!isCollapsed && <span>Financials</span>}
          </Link>
        </div>
      </nav>

      {!isCollapsed && projects.length > 0 && (
        <div className="sidebar-footer">
          <label style={{ display: 'block', fontSize: '0.68rem', marginBottom: '6px', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Active Project
          </label>
          <select
            value={activeId || ''}
            onChange={handleProjectSelect}
            className="sidebar-project-select"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </aside>
  );
}

