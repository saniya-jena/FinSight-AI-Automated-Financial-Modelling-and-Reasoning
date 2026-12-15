import React from 'react';
import { FileSpreadsheet } from 'lucide-react';

export default function EmptyState({ title, description, action }) {
  return (
    <div className="state-container card">
      <FileSpreadsheet className="state-icon" />
      <h3 className="state-title">{title}</h3>
      <p className="state-desc">{description}</p>
      {action && <div style={{ marginTop: '12px' }}>{action}</div>}
    </div>
  );
}
