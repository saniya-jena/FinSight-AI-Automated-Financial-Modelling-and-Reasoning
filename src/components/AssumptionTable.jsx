import React, { useState } from 'react';
import { Plus, Trash2, Search, RotateCcw, AlertCircle, CheckCircle2, Lock } from 'lucide-react';

const PERMANENT_KEYS = new Set([
  "Corporate_Tax_Rate",
  "MAT_Rate",
  "Book_Profit",
  "Unabsorbed_Depreciation_BF",
  "Brought_Forward_Business_Loss",
  "Opening_MAT_Credit",
  "Salvage_Value",
  "Equity_Injection",
  "First_FY",
  "Last_FY",
  "Construction_End_FY",
  "Capitalisation_FY",
  "Opening_CWIP",
  "Opening_Gross_Block",
  "Opening_Accumulated_Depreciation",
  "Opening_Loan_Balance",
  "Opening_Cash",
  "Opening_Retained_Earnings",
  "Asset_Life",
  "Interest_Rate",
  "Repayment_Period",
  "IDC_Treatment"
]);

export default function AssumptionTable({ assumptions = {}, onChange }) {
  const [filterTag, setFilterTag] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [valueDrafts, setValueDrafts] = useState({});

  // Convert assumptions object to editable array
  const paramList = Object.keys(assumptions).map((key) => {
    const item = assumptions[key];
    const isPermanent = item?.isPermanent === true || item?.tag === 'Permanent' || PERMANENT_KEYS.has(key);
    if (typeof item === 'object' && item !== null) {
      return {
        key: item.key || key,
        name: item.name || key.replace(/_/g, ' '),
        value: item.value ?? null,
        unit: item.unit ?? '',
        tag: item.tag || (isPermanent ? 'Permanent' : 'Extracted'),
        isPermanent
      };
    }
    return {
      key: key,
      name: key.replace(/_/g, ' '),
      value: item ?? null,
      unit: '',
      tag: isPermanent ? 'Permanent' : 'Custom',
      isPermanent
    };
  });

  console.log("Rendering assumptions:", paramList.length);

  const handleUpdateParam = (index, field, newValue) => {
    const updated = [...paramList];
    const value = field === 'value' ? limitDecimalPrecision(newValue) : newValue;
    const item = { ...updated[index], [field]: value };

    // Auto-generate key if name changes and key wasn't manually customized
    if (field === 'name' && !item.isKeyCustom) {
      item.key = newValue
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '');
    }

    if (field === 'key') {
      item.isKeyCustom = true;
    }

    updated[index] = item;

    // Convert back to key-keyed object
    const newAssumptionsObj = {};
    updated.forEach((p) => {
      newAssumptionsObj[p.key || `param_${Math.random()}`] = {
        key: p.key,
        name: p.name,
        value: parseTypedValue(p.value),
        unit: p.unit,
        tag: p.tag,
        isPermanent: p.isPermanent
      };
    });

    onChange(newAssumptionsObj);
  };

  const handleResetKey = (index) => {
    const updated = [...paramList];
    const item = { ...updated[index] };
    item.key = item.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');
    item.isKeyCustom = false;
    updated[index] = item;

    const newAssumptionsObj = {};
    updated.forEach((p) => {
      newAssumptionsObj[p.key] = {
        key: p.key,
        name: p.name,
        value: parseTypedValue(p.value),
        unit: p.unit,
        tag: p.tag,
        isPermanent: p.isPermanent
      };
    });
    onChange(newAssumptionsObj);
  };

  const handleAddParam = () => {
    const newKey = `param_${Date.now()}`;
    const newAssumptionsObj = {
      ...assumptions,
      [newKey]: {
        key: newKey,
        name: 'New Parameter',
        value: null,
        unit: 'INR Cr'
      }
    };
    onChange(newAssumptionsObj);
  };

  const handleDeleteParam = (keyToDelete) => {
    if (PERMANENT_KEYS.has(keyToDelete)) {
      alert('Permanent / System-Required assumption cannot be deleted.');
      return;
    }
    const newAssumptionsObj = { ...assumptions };
    delete newAssumptionsObj[keyToDelete];
    onChange(newAssumptionsObj);
  };

  function parseTypedValue(val) {
    if (val === '' || val === null || val === undefined) return null;
    // Keep a trailing decimal point while the user is typing (for example,
    // `1.`). Converting it immediately to Number would change it back to `1`
    // and make decimal entry impossible in this controlled input.
    if (typeof val === 'string' && /^-?\d+\.$/.test(val)) return val;
    if (val === 'true') return true;
    if (val === 'false') return false;
    if (!isNaN(Number(val)) && typeof val !== 'boolean') return Number(val);
    return val;
  }

  function limitDecimalPrecision(value) {
    // Keep non-numeric values available for text-based assumptions, while
    // limiting numeric inputs to five digits after the decimal point.
    if (typeof value !== 'string' || !/^-?\d*\.\d*$/.test(value)) return value;
    const [whole, fraction = ''] = value.split('.');
    return `${whole}.${fraction.slice(0, 5)}`;
  }

  const handleValueChange = (index, key, rawValue) => {
    const value = limitDecimalPrecision(rawValue);
    // Keep the exact typed text while focused (e.g. `0.` or `1.23000`).
    // The persisted model remains normalized by handleUpdateParam.
    setValueDrafts((previous) => ({ ...previous, [key]: value }));
    handleUpdateParam(index, 'value', value);
  };

  const clearValueDraft = (key) => {
    setValueDrafts((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  // Count null items
  const nullCount = paramList.filter(p => p.value === null || p.value === '').length;
  const counts = {
    All: paramList.length,
    'Null Variables': nullCount,
  };

  // Filter items
  const filteredList = paramList.filter((item) => {
    let matchesTag = true;
    if (filterTag === 'Null Variables') {
      matchesTag = item.value === null || item.value === '';
    }

    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.key.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTag && matchesSearch;
  });

  return (
    <div className="assumptions-container">
      <div className="assumptions-header">
        <div className="assumptions-title-group">
          <h2>Assumptions & Report Variables</h2>
          <p>
            Review extracted report variables and model assumptions. Please fill all variables marked with <strong>Null / Pending</strong> before submitting to calculator.
          </p>
        </div>
        <button onClick={handleAddParam} className="btn btn-secondary btn-sm">
          <Plus size={15} />
          <span>Add Parameter</span>
        </button>
      </div>

      {nullCount > 0 && (
        <div style={{
          margin: '0 0 20px 0',
          padding: '12px 16px',
          backgroundColor: '#fffbeb',
          border: '1px solid #fef3c7',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#b45309',
          fontSize: '0.88rem'
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0, color: '#d97706' }} />
          <div>
            <strong>{nullCount} null variable{nullCount > 1 ? 's' : ''} require value{nullCount > 1 ? 's' : ''}.</strong> You can filter by clicking the "Null Variables" pill below to complete them.
          </div>
          <button
            onClick={() => setFilterTag('Null Variables')}
            style={{
              marginLeft: 'auto',
              padding: '4px 10px',
              backgroundColor: '#f59e0b',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 600,
              fontSize: '0.78rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            Show Null Variables
          </button>
        </div>
      )}

      <div className="assumptions-toolbar">
        <div className="filter-pills">
          {['All', 'Null Variables'].map((tag) => (
            <button
              key={tag}
              onClick={() => setFilterTag(tag)}
              className={`filter-pill ${filterTag === tag ? 'active' : ''}`}
              style={tag === 'Null Variables' && nullCount > 0 ? { border: '1px solid #f59e0b', color: filterTag === 'Null Variables' ? '#fff' : '#d97706', backgroundColor: filterTag === 'Null Variables' ? '#f59e0b' : '#fffbeb' } : {}}
            >
              {tag} ({counts[tag] || 0})
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', marginLeft: 'auto' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Filter parameters..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
            style={{ paddingLeft: '30px' }}
          />
        </div>
      </div>

      {filteredList.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
          {filterTag === 'Null Variables' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={24} style={{ color: '#16a34a' }} />
              <span>All variables have values! No null variables pending.</span>
            </div>
          ) : (
            'No parameters found matching filters.'
          )}
        </div>
      ) : (
        <div className="parameter-row-list">
          {filteredList.map((item, index) => {
            const isNull = item.value === null || item.value === '';
            const originalIndex = paramList.findIndex(p => p.key === item.key);
            const targetIndex = originalIndex >= 0 ? originalIndex : index;

            return (
              <div
                key={item.key || index}
                className="parameter-row"
                style={isNull ? { backgroundColor: '#fffdf5', borderColor: '#fde68a' } : {}}
              >
                <div className="param-col-name">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleUpdateParam(targetIndex, 'name', e.target.value)}
                      className="param-input-name"
                      placeholder="Parameter name"
                    />
                    <span style={{
                      fontSize: '0.68rem',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontWeight: 600,
                      backgroundColor: item.isPermanent ? '#e0f2fe' : item.tag === 'Extracted' ? '#f0fdf4' : '#f3f4f6',
                      color: item.isPermanent ? '#0369a1' : item.tag === 'Extracted' ? '#15803d' : '#4b5563',
                      border: item.isPermanent ? '1px solid #bae6fd' : item.tag === 'Extracted' ? '1px solid #bbf7d0' : '1px solid #e5e7eb',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}>
                      {item.isPermanent && <Lock size={10} />}
                      {item.tag || (item.isPermanent ? 'Permanent' : 'Extracted')}
                    </span>
                  </div>
                  <div className="param-key-indicator">
                    <span>key:</span>
                    <span className="param-key-badge">{item.key}</span>
                    {!item.isPermanent && (
                      <button
                        onClick={() => handleResetKey(targetIndex)}
                        title="Reset auto-key"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: '0.7rem' }}
                      >
                        <RotateCcw size={10} /> reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="param-col-val">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valueDrafts[item.key] ?? (item.value === null ? '' : item.value)}
                    onChange={(e) => handleValueChange(targetIndex, item.key, e.target.value)}
                    onBlur={() => clearValueDraft(item.key)}
                    className="form-input"
                    style={{
                      textAlign: 'right',
                      borderColor: isNull ? '#f59e0b' : undefined,
                      backgroundColor: isNull ? '#ffffff' : undefined,
                      fontWeight: isNull ? 600 : 400
                    }}
                    placeholder="Provide value (null)"
                  />
                  <span className="param-sublabel">
                    {isNull ? (
                      <span style={{ color: '#d97706', fontWeight: 600 }}>Null (Required)</span>
                    ) : (
                      'Value'
                    )}
                  </span>
                </div>

                <div className="param-col-unit">
                  <input
                    type="text"
                    value={item.unit}
                    onChange={(e) => handleUpdateParam(targetIndex, 'unit', e.target.value)}
                    className="form-input"
                    placeholder="Unit (e.g. INR Cr)"
                  />
                  <span className="param-sublabel">Unit</span>
                </div>

                <button
                  onClick={() => handleDeleteParam(item.key)}
                  disabled={item.isPermanent}
                  className="btn-icon"
                  style={{ marginTop: '4px', opacity: item.isPermanent ? 0.35 : 1, cursor: item.isPermanent ? 'not-allowed' : 'pointer' }}
                  title={item.isPermanent ? "Permanent / System-Required assumption cannot be deleted" : "Delete Parameter"}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
