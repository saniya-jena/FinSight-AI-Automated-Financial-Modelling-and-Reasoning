// Dedicated API Client Module for Local Financial Intelligence Backend
const LOCAL_BACKEND_URL = import.meta.env.VITE_API_URL || '';

/**
 * Get resolved API URL for an endpoint path connecting to local backend
 */
function getApiEndpoint(path) {
  const cleanPath = path.replace(/^\/+/, '');
  const baseUrl = LOCAL_BACKEND_URL ? LOCAL_BACKEND_URL.replace(/\/+$/, '') : '';
  if (!baseUrl) {
    return `/api/${cleanPath.replace(/^api\//, '')}`;
  }
  if (baseUrl.endsWith('/api')) {
    return `${baseUrl}/${cleanPath.replace(/^api\//, '')}`;
  }
  return `${baseUrl}/api/${cleanPath.replace(/^api\//, '')}`;
}

function requireProjectId(projectId) {
  if (!projectId || typeof projectId !== 'string') {
    throw new Error('A project ID is required for project data requests.');
  }
  return projectId;
}

async function readProjectResponse(endpoint, projectId) {
  const response = await fetch(endpoint, { cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.project_id !== projectId) {
    throw new Error('The backend returned data for a different project.');
  }
  return data;
}

/**
 * Perform health check before workflow initiation
 * GET /api/health
 */
export async function checkBackendHealth() {
  const endpoint = getApiEndpoint('health');
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4-second timeout
    const response = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return { online: false, message: `Backend service responded with HTTP status ${response.status}.` };
    }
    const data = await response.json();
    return { online: true, data };
  } catch (err) {
    if (err.name === 'AbortError') {
      return { online: false, message: 'Backend connection timed out. Please ensure your local FastAPI server is running.' };
    }
    return { online: false, message: 'Backend service is unreachable. Please verify local PC backend server on port 8000.' };
  }
}

/**
 * Upload annual report PDF file to backend analysis pipeline
 * POST /api/analyze
 */
export async function uploadAndAnalyzePDF(file, projectName = '', projectId = '') {
  const endpoint = getApiEndpoint('analyze');
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  if (projectName) {
    formData.append('project_name', projectName);
  }
  if (projectId) {
    formData.append('project_id', projectId);
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Server error (${response.status})`;
      try {
        const jsonErr = JSON.parse(errorText);
        errorMessage = jsonErr.detail || jsonErr.error || jsonErr.message || errorMessage;
      } catch (e) {
        if (errorText) errorMessage = errorText.substring(0, 150);
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error('API analyze request failed:', err);
    throw err;
  }
}

/**
 * Calculate financial statements for target project workspace
 * POST /api/calculate or POST /api/compute
 */
export async function computeFinancials(projectId, assumptionsPayload, resolvedBusinessParameters = null, financialFormulas = null) {
  const endpoint = getApiEndpoint('calculate');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        project_id: projectId,
        assumptions: assumptionsPayload,
        resolved_business_parameters: resolvedBusinessParameters,
        financial_formulas: financialFormulas,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Computation error (${response.status})`;
      try {
        const jsonErr = JSON.parse(errorText);
        errorMessage = jsonErr.detail || jsonErr.error || jsonErr.message || errorMessage;
      } catch (e) {
        if (errorText) errorMessage = errorText.substring(0, 150);
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error('API calculate request failed:', err);
    throw err;
  }
}

/**
 * Fetch assumptions for project workspace
 * GET /api/assumptions?project_id=xxx
 */
export async function fetchAssumptions(projectId) {
  requireProjectId(projectId);
  const endpoint = getApiEndpoint(`assumptions?project_id=${encodeURIComponent(projectId)}`);
  try {
    return await readProjectResponse(endpoint, projectId);
  } catch (err) {
    console.error('API get assumptions failed:', err);
    throw err;
  }
}

/**
 * Save assumptions for project workspace
 * POST /api/assumptions
 */
export async function saveAssumptionsApi(projectId, assumptions) {
  requireProjectId(projectId);
  const endpoint = getApiEndpoint('assumptions');
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, assumptions }),
    });
    const data = await response.json();
    if (!response.ok || data.project_id !== projectId) {
      throw new Error('The backend could not save assumptions for the active project.');
    }
    return data;
  } catch (err) {
    console.error('API save assumptions failed:', err);
    throw err;
  }
}

/**
 * Fetch formula editor data for project workspace
 * GET /api/formula-editor?project_id=xxx
 */
export async function fetchFormulas(projectId) {
  requireProjectId(projectId);
  const endpoint = getApiEndpoint(`formula-editor?project_id=${encodeURIComponent(projectId)}`);
  try {
    return await readProjectResponse(endpoint, projectId);
  } catch (err) {
    console.error('API get formulas failed:', err);
    throw err;
  }
}

/**
 * Save updated formula in project workspace
 * POST /api/formula-editor
 */
export async function saveFormulaApi(projectId, variableName, formula, category = 'financial') {
  const endpoint = getApiEndpoint('formula-editor');
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: projectId,
        variable_name: variableName,
        formula,
        category,
      }),
    });
    return await response.json();
  } catch (err) {
    console.error('API save formula failed:', err);
    throw err;
  }
}

/**
 * Fetch calculated financial statements for project workspace
 * GET /api/financials?project_id=xxx
 */
export async function fetchFinancials(projectId) {
  requireProjectId(projectId);
  const endpoint = getApiEndpoint(`financials?project_id=${encodeURIComponent(projectId)}`);
  try {
    return await readProjectResponse(endpoint, projectId);
  } catch (err) {
    console.error('API get financials failed:', err);
    throw err;
  }
}

/**
 * Delete project workspace directory on backend
 * DELETE /api/projects/:id
 */
export async function deleteProjectWorkspaceBackend(projectId) {
  const endpoint = getApiEndpoint(`projects/${encodeURIComponent(projectId)}`);
  try {
    await fetch(endpoint, { method: 'DELETE' });
  } catch (err) {
    console.warn('Backend project deletion failed:', err);
  }
}
