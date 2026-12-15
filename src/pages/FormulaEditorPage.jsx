import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import PageHeader from '../components/PageHeader';
import { getProject, saveProject, setActiveProjectId } from '../lib/storage';
import { computeFinancials, fetchFinancials, fetchFormulas } from '../lib/api';
import {
  Code2,
  Search,
  RotateCcw,
  Save,
  Play,
  Edit3,
  Check,
  X,
  AlertTriangle,
  Info,
  CheckCircle2,
  Trash2,
  CheckSquare,
  Square
} from 'lucide-react';

const DEFAULT_BUSINESS_FORMULAS = {};

const DEFAULT_FINANCIAL_FORMULAS = {};

export default function FormulaEditorPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'internal' | 'financial'
  const [searchQuery, setSearchQuery] = useState('');

  // Selection state for formulas
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Formula states
  const [businessFormulas, setBusinessFormulas] = useState({});
  const [financialFormulas, setFinancialFormulas] = useState({});

  // Saved snapshot for tracking modifications
  const [savedBusinessFormulas, setSavedBusinessFormulas] = useState({});
  const [savedFinancialFormulas, setSavedFinancialFormulas] = useState({});

  // Editing state
  const [editingKey, setEditingKey] = useState(null);
  const [tempFormulaText, setTempFormulaText] = useState('');
  const [validationError, setValidationError] = useState('');

  const [isCalculating, setIsCalculating] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Add new formula state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const [newVarFormula, setNewVarFormula] = useState('');
  const [newVarCategory, setNewVarCategory] = useState('business');
  const [addModalError, setAddModalError] = useState('');

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setActiveProjectId(projectId);
    const proj = getProject(projectId);
    if (!proj) {
      navigate('/projects');
      return;
    }
    setProject(proj);

    // Do not hydrate formulas from localStorage: the project workspace is the
    // only source of formula data. Clearing prevents old formulas flashing.
    setBusinessFormulas({});
    setSavedBusinessFormulas({});
    setFinancialFormulas({});
    setSavedFinancialFormulas({});
    setSelectedIds(new Set());
    setEditingKey(null);

    // Fetch backend formulas from /api/formula-editor
    fetchFormulas(projectId)
      .then((res) => {
        if (!cancelled && res?.project_id === projectId) {
          const bizData = res.business_parameters_formulas || res.resolved_business_parameters || {};
          const biz = {};
          Object.keys(bizData).forEach((k) => {
            const item = bizData[k];
            biz[k] = typeof item === 'object' ? item.formula || String(item) : String(item);
          });
          setBusinessFormulas(biz);
          setSavedBusinessFormulas(biz);

          const finData = res.financial_formulas || {};
          if (Object.keys(finData).length > 0) {
            const fin = {};
            Object.keys(finData).forEach((k) => {
              const item = finData[k];
              fin[k] = typeof item === 'object' ? item.formula || String(item) : String(item);
            });
            setFinancialFormulas(fin);
            setSavedFinancialFormulas(fin);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) console.warn('Could not fetch backend formulas:', err);
      });
    // Formula cards display persisted calculation values, so hydrate them from
    // the project workspace rather than relying on stale localStorage data.
    fetchFinancials(projectId)
      .then((res) => {
        if (!cancelled && res?.project_id === projectId && res.financials) {
          setProject((current) => current ? { ...current, financials: res.financials } : current);
        }
      })
      .catch((err) => {
        if (!cancelled) console.warn('Could not fetch calculated financials:', err);
      });
    return () => { cancelled = true; };
  }, [projectId, navigate]);

  // Track unsaved changes
  const hasUnsavedChanges =
    JSON.stringify(businessFormulas) !== JSON.stringify(savedBusinessFormulas) ||
    JSON.stringify(financialFormulas) !== JSON.stringify(savedFinancialFormulas);

  // Warn user before leaving page if unsaved changes exist
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved formula changes. Are you sure you want to leave?';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  if (!project) return null;

  // Enhanced formula syntax validation helper
  const validateFormulaSyntax = (expr) => {
    if (!expr || expr.trim() === '') {
      return 'Formula expression cannot be empty.';
    }

    const trimmed = expr.trim();

    // Check bracket balance
    let openParens = 0;
    for (let char of trimmed) {
      if (char === '(') openParens++;
      if (char === ')') openParens--;
      if (openParens < 0) return 'Mismatched parentheses: closing bracket without opening bracket.';
    }
    if (openParens !== 0) return 'Mismatched parentheses: unclosed opening bracket.';

    // Check trailing binary operators
    if (/[+\-*/%&|]$/.test(trimmed)) {
      return 'Invalid expression syntax: trailing operator at end of formula.';
    }

    // Check consecutive operators like ++, **, //
    if (/([+\-*/]{2,})/.test(trimmed)) {
      return 'Invalid expression syntax: consecutive operators detected.';
    }

    return null;
  };

  const handleAddFormulaSubmit = () => {
    setAddModalError('');
    const cleanKey = newVarName.trim().replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_');
    if (!cleanKey) {
      setAddModalError('Please enter a valid variable key name.');
      return;
    }

    const err = validateFormulaSyntax(newVarFormula);
    if (err) {
      setAddModalError(err);
      return;
    }

    if (newVarCategory === 'business') {
      setBusinessFormulas((prev) => ({ ...prev, [cleanKey]: newVarFormula.trim() }));
    } else {
      setFinancialFormulas((prev) => ({ ...prev, [cleanKey]: newVarFormula.trim() }));
    }

    setShowAddModal(false);
    setNewVarName('');
    setNewVarFormula('');
    setAddModalError('');
    setStatusMessage({ type: 'info', text: `Added new formula for ${cleanKey}. Click "Save & Recalculate" to compute.` });
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Start editing a specific item
  const handleStartEdit = (id, currentFormula) => {
    setEditingKey(id);
    setTempFormulaText(currentFormula);
    setValidationError('');
  };

  // Cancel editing an item
  const handleCancelEdit = () => {
    setEditingKey(null);
    setTempFormulaText('');
    setValidationError('');
  };

  // Save edit for an individual item
  const handleSaveItemEdit = (id, key, category) => {
    const err = validateFormulaSyntax(tempFormulaText);
    if (err) {
      setValidationError(err);
      return;
    }

    if (category === 'internal') {
      setBusinessFormulas((prev) => ({ ...prev, [key]: tempFormulaText.trim() }));
    } else {
      setFinancialFormulas((prev) => ({ ...prev, [key]: tempFormulaText.trim() }));
    }

    setEditingKey(null);
    setTempFormulaText('');
    setValidationError('');
    setStatusMessage({ type: 'info', text: `Formula for ${key.replace(/_/g, ' ')} updated. Click "Save & Recalculate" to trigger backend calculator.` });
  };

  // Reset a formula to backend default
  const handleResetFormula = (key, category) => {
    if (category === 'internal') {
      const defaultVal = DEFAULT_BUSINESS_FORMULAS[key] || '';
      setBusinessFormulas((prev) => ({ ...prev, [key]: defaultVal }));
    } else {
      const defaultVal = DEFAULT_FINANCIAL_FORMULAS[key] || '';
      setFinancialFormulas((prev) => ({ ...prev, [key]: defaultVal }));
    }
    setEditingKey(null);
    setStatusMessage({ type: 'info', text: `Reset ${key.replace(/_/g, ' ')} to backend default formula.` });
  };

  // Combine all formulas into item list
  const allFormulaItems = [];

  Object.keys(businessFormulas).forEach((k) => {
    allFormulaItems.push({
      id: `internal:${k}`,
      key: k,
      category: 'internal',
      categoryLabel: 'Internal Parameter',
      formula: businessFormulas[k],
      savedFormula: savedBusinessFormulas[k],
      isModified: businessFormulas[k] !== savedBusinessFormulas[k]
    });
  });

  Object.keys(financialFormulas).forEach((k) => {
    allFormulaItems.push({
      id: `financial:${k}`,
      key: k,
      category: 'financial',
      categoryLabel: 'Financial Statement Parameter',
      formula: financialFormulas[k],
      savedFormula: savedFinancialFormulas[k],
      isModified: financialFormulas[k] !== savedFinancialFormulas[k]
    });
  });

  // Filter for current tab
  const tabFormulaItems = allFormulaItems.filter((item) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'internal') return item.category === 'internal';
    if (activeTab === 'financial') return item.category === 'financial';
    return true;
  });

  // Search filter
  const filteredFormulaItems = tabFormulaItems.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const formulaStr = (item.formula || '').toLowerCase();
    const nameStr = item.key.replace(/_/g, ' ').toLowerCase();
    const keyStr = item.key.toLowerCase();
    return keyStr.includes(q) || nameStr.includes(q) || formulaStr.includes(q);
  });

  const isAllFilteredSelected =
    filteredFormulaItems.length > 0 &&
    filteredFormulaItems.every((item) => selectedIds.has(item.id));

  const toggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredFormulaItems.forEach((item) => next.delete(item.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredFormulaItems.forEach((item) => next.add(item.id));
        return next;
      });
    }
  };

  const handleDeleteSelected = () => {
    const selectedList = allFormulaItems.filter((item) => selectedIds.has(item.id));
    if (selectedList.length === 0) return;

    if (!window.confirm(`Are you sure you want to delete ${selectedList.length} selected formula(s)?`)) return;

    const newBiz = { ...businessFormulas };
    const newFin = { ...financialFormulas };

    selectedList.forEach((item) => {
      if (item.category === 'internal') {
        delete newBiz[item.key];
      } else {
        delete newFin[item.key];
      }
    });

    setBusinessFormulas(newBiz);
    setFinancialFormulas(newFin);
    setSelectedIds(new Set());
    setStatusMessage({
      type: 'info',
      text: `Deleted ${selectedList.length} selected formula(s). Click "Save & Recalculate" to compute model.`
    });
  };

  // Global Save & Recalculate
  const handleSaveAndRecalculate = async () => {
    setIsCalculating(true);
    setStatusMessage({ type: 'info', text: 'Transmitting updated formulas and running backend calculator.py...' });

    try {
      // Build resolved business parameters object for storage & API
      const updatedResolvedParameters = {};
      Object.keys(businessFormulas).forEach((k) => {
        updatedResolvedParameters[k] = {
          formula: businessFormulas[k],
          dependencies: []
        };
      });

      // Invoke backend compute API
      const apiResult = await computeFinancials(
        project.id,
        // Retain permanent-assumption metadata and values; the API merges this
        // structure into the project workspace before Python evaluation.
        project.assumptions || null,
        updatedResolvedParameters,
        financialFormulas
      );

      // Update project state
      const updatedProject = {
        ...project,
        resolved_business_parameters: updatedResolvedParameters,
        financial_formulas: financialFormulas,
        assumptions: apiResult.assumptions || project.assumptions,
        calculated_business_parameters: apiResult.calculated_business_parameters || project.calculated_business_parameters,
        financials: apiResult.calculated_financials || apiResult.financials || project.financials,
        status: 'Complete'
      };

      saveProject(updatedProject);
      setProject(updatedProject);
      setSavedBusinessFormulas(businessFormulas);
      setSavedFinancialFormulas(financialFormulas);

      setStatusMessage({ type: 'success', text: 'Formulas saved and financial model recalculated successfully!' });
    } catch (err) {
      console.error('Save & Recalculate failed:', err);
      setStatusMessage({ type: 'error', text: `Recalculation failed: ${err.message || 'Error executing backend calculator.'}` });
    } finally {
      setIsCalculating(false);
    }
  };

  // Helper to extract calculated value for display
  const getCalculatedValue = (key, category) => {
    if (!project) return '—';

    // Both formula categories read the same central parameter store.
    const parameterStore = project.financials?.parameters || {};
    if (key in parameterStore) {
      const val = parameterStore[key];
      if (typeof val === 'boolean') return val ? 'true' : 'false';
      return typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 2 }) : val;
    }

    if (category === 'internal' || category === 'business') {
      if (project.calculated_business_parameters && key in project.calculated_business_parameters) {
        const val = project.calculated_business_parameters[key];
        if (typeof val === 'boolean') return val ? 'true' : 'false';
        return typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 2 }) : val;
      }
      return '—';
    }

    // Category === 'financial'
    const fins = project.financials || {};
    // The authoritative output is a complete canonical parameter map. Legacy
    // sectional output remains supported for existing projects.
    for (const stmtKey of ['income_statement', 'balance_sheet', 'cash_flow', 'tax_schedule']) {
      const stmt = fins[stmtKey];
      if (stmt && key in stmt) {
        const val = stmt[key];
        if (typeof val === 'boolean') return val ? 'true' : 'false';
        return typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 2 }) : val;
      }
    }

    return '—';
  };

  return (
    <div className="app-layout">
      <Sidebar currentProjectId={projectId} />

      <div className="main-wrapper">
        <PageHeader project={project} title="Formula Editor" />

        <div className="page-container" style={{ padding: '28px 36px' }}>
          {/* Top Banner */}
          <div className="assumptions-header" style={{ marginBottom: '20px' }}>
            <div className="assumptions-title-group">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Code2 size={24} style={{ color: '#2563eb' }} />
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#0f172a' }}>Formula Editor</h2>
              </div>
              <p style={{ marginTop: '6px', color: '#64748b', fontSize: '0.9rem' }}>
                View and edit backend calculation formulas for Internal Parameters and Financial Statement Parameters. Changes trigger full recalculations in <code>calculator.py</code>.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {hasUnsavedChanges && (
                <span style={{ fontSize: '0.82rem', color: '#d97706', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <AlertTriangle size={15} /> Unsaved changes
                </span>
              )}

              <button
                onClick={() => setShowAddModal(true)}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  fontWeight: 600
                }}
              >
                <span>+ Add Formula</span>
              </button>

              <button
                onClick={handleSaveAndRecalculate}
                disabled={isCalculating}
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#2563eb',
                  borderColor: '#2563eb',
                  padding: '8px 18px',
                  fontWeight: 600
                }}
              >
                {isCalculating ? (
                  <>
                    <RotateCcw size={16} className="spin" /> Recalculating...
                  </>
                ) : (
                  <>
                    <Play size={16} /> Save & Recalculate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Alert Banner */}
          {statusMessage.text && (
            <div
              style={{
                marginBottom: '20px',
                padding: '12px 16px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.88rem',
                backgroundColor:
                  statusMessage.type === 'success'
                    ? '#f0fdf4'
                    : statusMessage.type === 'error'
                    ? '#fef2f2'
                    : '#eff6ff',
                border: `1px solid ${
                  statusMessage.type === 'success'
                    ? '#bbf7d0'
                    : statusMessage.type === 'error'
                    ? '#fecaca'
                    : '#bfdbfe'
                }`,
                color:
                  statusMessage.type === 'success'
                    ? '#166534'
                    : statusMessage.type === 'error'
                    ? '#991b1b'
                    : '#1e40af'
              }}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 size={18} />
              ) : statusMessage.type === 'error' ? (
                <AlertTriangle size={18} />
              ) : (
                <Info size={18} />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Toolbar & 3 Tags/Tabs */}
          <div className="assumptions-toolbar" style={{ marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div className="filter-pills">
              <button
                onClick={() => setActiveTab('all')}
                className={`pill-btn ${activeTab === 'all' ? 'active' : ''}`}
              >
                All Parameters ({allFormulaItems.length})
              </button>
              <button
                onClick={() => setActiveTab('internal')}
                className={`pill-btn ${activeTab === 'internal' ? 'active' : ''}`}
              >
                Internal Parameters ({allFormulaItems.filter(i => i.category === 'internal').length})
              </button>
              <button
                onClick={() => setActiveTab('financial')}
                className={`pill-btn ${activeTab === 'financial' ? 'active' : ''}`}
              >
                Financial Statement Parameters ({allFormulaItems.filter(i => i.category === 'financial').length})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexGrow: 1, justifyContent: 'flex-end' }}>
              <div className="search-box" style={{ maxWidth: '300px' }}>
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search variables or formula text..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
              </div>
            </div>
          </div>

          {/* Selection Control Bar */}
          <div style={{
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '10px 16px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={toggleSelectAllFiltered}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 600,
                  color: '#475569',
                  fontSize: '0.88rem'
                }}
              >
                {isAllFilteredSelected ? (
                  <CheckSquare size={18} style={{ color: '#2563eb' }} />
                ) : (
                  <Square size={18} style={{ color: '#94a3b8' }} />
                )}
                <span>Select All ({filteredFormulaItems.length})</span>
              </button>
              {selectedIds.size > 0 && (
                <span style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 600 }}>
                  — {selectedIds.size} formula(s) selected
                </span>
              )}
            </div>

            {selectedIds.size > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="btn btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#fef2f2',
                  borderColor: '#fecaca',
                  color: '#dc2626',
                  fontWeight: 600,
                  padding: '6px 14px',
                  fontSize: '0.88rem'
                }}
              >
                <Trash2 size={16} /> Delete Selected ({selectedIds.size})
              </button>
            )}
          </div>

          {/* Formula List Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filteredFormulaItems.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                No formulas matching "{searchQuery}" found.
              </div>
            ) : (
              filteredFormulaItems.map((item) => {
                const isSelected = selectedIds.has(item.id);
                const isEditing = editingKey === item.id;
                const computedVal = getCalculatedValue(item.key, item.category);

                return (
                  <div
                    key={item.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '10px',
                      border: `1px solid ${isSelected ? '#3b82f6' : item.isModified ? '#f59e0b' : '#e2e8f0'}`,
                      padding: '20px 24px',
                      boxShadow: isSelected ? '0 0 0 2px rgba(59, 130, 246, 0.2)' : item.isModified ? '0 2px 8px rgba(245, 158, 11, 0.12)' : '0 1px 3px rgba(0,0,0,0.05)',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {item.isModified && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '16px',
                          right: '20px',
                          backgroundColor: '#fef3c7',
                          color: '#b45309',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}
                      >
                        Modified
                      </span>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectId(item.id)}
                          style={{
                            marginTop: '4px',
                            width: '18px',
                            height: '18px',
                            cursor: 'pointer',
                            accentColor: '#2563eb'
                          }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: '#0f172a' }}>
                              {item.key.replace(/_/g, ' ')}
                            </h3>
                            <span style={{
                              fontSize: '0.68rem',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontWeight: 600,
                              backgroundColor: item.category === 'internal' ? '#e0f2fe' : '#f0fdf4',
                              color: item.category === 'internal' ? '#0369a1' : '#15803d',
                              border: item.category === 'internal' ? '1px solid #bae6fd' : '1px solid #bbf7d0'
                            }}>
                              {item.categoryLabel}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px', fontFamily: 'monospace' }}>
                            variable: <span style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#334155' }}>{item.key}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', marginRight: item.isModified ? '80px' : '0' }}>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>
                          Current Calculated Value
                        </div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b', marginTop: '2px' }}>
                          {computedVal}
                        </div>
                      </div>
                    </div>

                    {/* Formula Edit Row */}
                    {isEditing ? (
                      <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                          Edit Expression Formula:
                        </label>
                        <input
                          type="text"
                          value={tempFormulaText}
                          onChange={(e) => {
                            setTempFormulaText(e.target.value);
                            setValidationError('');
                          }}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            borderRadius: '6px',
                            border: `1px solid ${validationError ? '#ef4444' : '#94a3b8'}`,
                            fontFamily: 'monospace',
                            fontSize: '0.92rem',
                            outline: 'none',
                            backgroundColor: '#ffffff'
                          }}
                          placeholder="Enter mathematical formula..."
                          autoFocus
                        />

                        {validationError && (
                          <div style={{ color: '#dc2626', fontSize: '0.82rem', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <AlertTriangle size={14} /> {validationError}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleResetFormula(item.key, item.category)}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                            title="Restore default formula"
                          >
                            <RotateCcw size={14} /> Reset Default
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <X size={14} /> Cancel
                          </button>
                          <button
                            onClick={() => handleSaveItemEdit(item.id, item.key, item.category)}
                            className="btn btn-primary btn-sm"
                            style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#2563eb' }}
                          >
                            <Check size={14} /> Save Expression
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          backgroundColor: '#f8fafc',
                          padding: '12px 16px',
                          borderRadius: '8px',
                          border: '1px solid #f1f5f9'
                        }}
                      >
                        <div style={{ fontFamily: 'monospace', fontSize: '0.92rem', color: '#0f172a', wordBreak: 'break-all' }}>
                          <span style={{ color: '#64748b', marginRight: '8px', fontFamily: 'sans-serif', fontSize: '0.8rem', fontWeight: 600 }}>Formula:</span>
                          {item.formula}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0, marginLeft: '16px' }}>
                          <button
                            onClick={() => handleStartEdit(item.id, item.formula)}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px' }}
                          >
                            <Edit3 size={14} /> Edit Formula
                          </button>
                          {item.isModified && (
                            <button
                              onClick={() => handleResetFormula(item.key, item.category)}
                              className="btn btn-secondary btn-sm"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#64748b' }}
                              title="Reset formula to original default"
                            >
                              <RotateCcw size={13} /> Reset
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Add Formula Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '520px',
            padding: '24px 28px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                Add New Formula
              </h3>
              <button
                onClick={() => { setShowAddModal(false); setAddModalError(''); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {addModalError && (
              <div style={{
                marginBottom: '16px',
                padding: '10px 14px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '6px',
                color: '#991b1b',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertTriangle size={16} />
                <span>{addModalError}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Category
                </label>
                <select
                  value={newVarCategory}
                  onChange={(e) => setNewVarCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem'
                  }}
                >
                  <option value="business">Business Parameter Formula</option>
                  <option value="financial">Financial Variable Formula</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Variable Key Name
                </label>
                <input
                  type="text"
                  value={newVarName}
                  onChange={(e) => setNewVarName(e.target.value)}
                  placeholder="e.g. Operating_Cost_Adjustment"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    fontFamily: 'monospace'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  Formula Expression
                </label>
                <input
                  type="text"
                  value={newVarFormula}
                  onChange={(e) => setNewVarFormula(e.target.value)}
                  placeholder="e.g. Revenue * 0.15"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    fontFamily: 'monospace'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
              <button
                onClick={() => { setShowAddModal(false); setAddModalError(''); }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleAddFormulaSubmit}
                className="btn btn-primary"
                style={{ backgroundColor: '#2563eb' }}
              >
                Add Formula
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
