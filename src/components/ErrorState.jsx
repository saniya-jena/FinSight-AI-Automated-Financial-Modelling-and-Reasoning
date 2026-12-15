import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ title = 'An Error Occurred', message, onRetry }) {
  return (
    <div className="state-container" style={{ backgroundColor: '#fff5f5', border: '1px solid #fed7d7', borderRadius: '10px' }}>
      <AlertTriangle className="state-icon" style={{ color: '#e53e3e' }} />
      <h3 className="state-title" style={{ color: '#9b2c2c' }}>{title}</h3>
      <p className="state-desc" style={{ color: '#742a2a' }}>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary btn-sm" style={{ marginTop: '8px' }}>
          <RefreshCw size={14} /> Try Again
        </button>
      )}
    </div>
  );
}
