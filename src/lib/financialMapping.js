// Adapter & Mapping Layer for normalizing backend financial JSON outputs

/**
 * Format numbers in financial accounting format
 * - Right-aligned numbers
 * - Commas for thousands
 * - 1 decimal place by default
 * - Negative numbers as -123.4 or (123.4)
 */
export function formatValue(val, isPercentage = false, decimals = 1) {
  if (val === null || val === undefined || isNaN(val)) {
    return isPercentage ? '0.0%' : '0.0';
  }
  
  const num = Number(val);
  
  if (isPercentage) {
    // If ratio like 0.2517 -> 25.2% or if already 25.17 -> 25.2%
    const pct = Math.abs(num) <= 1 && num !== 0 ? num * 100 : num;
    return `${pct.toFixed(decimals)}%`;
  }

  const absStr = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });

  if (num < 0) {
    return `-${absStr}`;
  }
  return absStr;
}

/**
 * Normalizes backend response which can take forms:
 * 1. { business_parameters: {...}, financials: {...} }
 * 2. { results: {...} }
 * 3. Flat JSON with metric keys
 */
export function normalizeBackendResponse(data) {
  if (!data) return { assumptions: {}, financials: null };

  let assumptionsPayload = {};
  let rawFinancials = null;

  if (data.business_parameters || data.assumptions) {
    assumptionsPayload = data.business_parameters || data.assumptions;
  } else if (data.parameters) {
    assumptionsPayload = data.parameters;
  }

  if (data.financials) {
    rawFinancials = data.financials;
  } else if (data.results) {
    rawFinancials = data.results.financials || data.results;
  } else {
    rawFinancials = data;
  }

  // Convert plain JSON assumptions object into structured objects with name, value, unit, tag, key
  const normalizedAssumptions = {};
  
  if (typeof assumptionsPayload === 'object' && !Array.isArray(assumptionsPayload)) {
    Object.keys(assumptionsPayload).forEach((key) => {
      const item = assumptionsPayload[key];
      if (typeof item === 'object' && item !== null && 'value' in item) {
        normalizedAssumptions[key] = {
          key,
          name: item.name || generateLabelFromKey(key),
          value: item.value,
          unit: item.unit || (key.toLowerCase().includes('rate') || key.toLowerCase().includes('pct') ? '%' : 'Cr'),
          tag: item.tag || (key.toLowerCase().includes('cost') ? 'Costs' : key.toLowerCase().includes('rate') || key.toLowerCase().includes('tax') ? 'Financial' : 'Revenue')
        };
      } else {
        normalizedAssumptions[key] = {
          key,
          name: generateLabelFromKey(key),
          value: item,
          unit: typeof item === 'number' && item <= 1 && item >= 0 && (key.toLowerCase().includes('rate') || key.toLowerCase().includes('tax')) ? 'ratio' : 'value',
          tag: key.toLowerCase().includes('cost') ? 'Costs' : key.toLowerCase().includes('rate') || key.toLowerCase().includes('tax') ? 'Financial' : 'Revenue'
        };
      }
    });
  }

  return {
    assumptions: normalizedAssumptions,
    financials: rawFinancials
  };
}

/**
 * Convert snake_case or camelCase key into user-friendly label
 * e.g., Corporate_Tax_Rate -> Corporate Tax Rate
 */
export function generateLabelFromKey(key) {
  if (!key) return '';
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Helper to safely extract a single numeric or string value for a given key variation
 */
export function getMetricValue(obj, possibleKeys, defaultValue = 0.0) {
  if (!obj) return defaultValue;

  let val = undefined;

  if (Array.isArray(possibleKeys)) {
    for (const k of possibleKeys) {
      if (k in obj) {
        val = obj[k];
        break;
      }
      // Case-insensitive key match
      const lowerK = k.toLowerCase().replace(/_/g, '');
      const foundKey = Object.keys(obj).find(
        key => key.toLowerCase().replace(/_/g, '') === lowerK
      );
      if (foundKey) {
        val = obj[foundKey];
        break;
      }
    }
  } else if (typeof possibleKeys === 'string') {
    if (possibleKeys in obj) {
      val = obj[possibleKeys];
    } else {
      const lowerK = possibleKeys.toLowerCase().replace(/_/g, '');
      const foundKey = Object.keys(obj).find(
        key => key.toLowerCase().replace(/_/g, '') === lowerK
      );
      if (foundKey) val = obj[foundKey];
    }
  }

  if (val === undefined || val === null) return defaultValue;

  // If val is an array (e.g. from legacy structure), pick the non-zero element or last element
  if (Array.isArray(val)) {
    if (val.length === 0) return defaultValue;
    const nonZero = [...val].reverse().find(v => typeof v === 'number' && v !== 0);
    return nonZero !== undefined ? nonZero : val[val.length - 1];
  }

  // If val is an object with { value: ... }
  if (typeof val === 'object' && val !== null && 'value' in val) {
    return val.value;
  }

  return val;
}
