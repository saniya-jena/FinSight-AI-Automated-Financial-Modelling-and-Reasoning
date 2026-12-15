// Storage module for persisting projects, assumptions, and financial results in localStorage

const STORAGE_KEY = 'financials_projector_projects';
const ACTIVE_PROJECT_KEY = 'financials_projector_active_project_id';

// Initial demo project to ensure the app is immediately interactive out of the box
const DEFAULT_DEMO_PROJECT = {
  id: 'test-project-1',
  name: 'Test Project 1',
  fileName: 'Annual_Report_FY24_Extract.pdf',
  createdAt: new Date().toISOString().split('T')[0],
  status: 'Complete',
  assumptions: {},
  financials: {}
};

export function getProjects() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    let projects;
    if (data === null) {
      projects = [DEFAULT_DEMO_PROJECT];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } else {
      projects = JSON.parse(data);
      if (!Array.isArray(projects)) {
        projects = [];
      }
    }

    // Strip legacy mock hardcoded assumption keys if present
    const legacyKeys = [
      'total_lease_volume',
      'base_lease_rate',
      'ancillary_services_rate',
      'occupancy_year_1',
      'occupancy_stabilised',
      'lease_rate_escalation',
      'base_year',
      'consumables_expense'
    ];

    projects = projects.map((proj) => {
      if (!proj) return proj;
      const { currency, ...rest } = proj;

      // Clean legacy hardcoded dummy financials if present
      let updatedFinancials = rest.financials;
      if (updatedFinancials && updatedFinancials.income_statement) {
        const inc = updatedFinancials.income_statement;
        if (inc.Revenue === 1120.5 || inc.Revenue === 1250.0 || inc.EBITDA === 1005.3) {
          updatedFinancials = {};
        }
      }

      if (rest.assumptions) {
        const cleaned = { ...rest.assumptions };
        let hasLegacy = false;
        legacyKeys.forEach((lk) => {
          if (lk in cleaned) {
            delete cleaned[lk];
            hasLegacy = true;
          }
        });
        return { ...rest, assumptions: cleaned, financials: updatedFinancials };
      }
      return { ...rest, financials: updatedFinancials };
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return projects;
  } catch (err) {
    console.error('Failed to parse projects from localStorage:', err);
    return [DEFAULT_DEMO_PROJECT];
  }
}

export function getProject(id) {
  const projects = getProjects();
  return projects.find((p) => p.id === id) || null;
}

export function saveProject(project) {
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === project.id);
  let updated;
  if (index >= 0) {
    updated = [...projects];
    updated[index] = { ...updated[index], ...project };
  } else {
    updated = [project, ...projects];
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return project;
}

export function deleteProject(id) {
  const projects = getProjects();
  const filtered = projects.filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function getActiveProjectId() {
  return localStorage.getItem(ACTIVE_PROJECT_KEY) || null;
}

export function setActiveProjectId(id) {
  if (id) {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_PROJECT_KEY);
  }
}
