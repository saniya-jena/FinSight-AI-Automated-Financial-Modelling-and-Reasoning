import React from 'react';
import { CheckCircle2, Loader2, Circle } from 'lucide-react';

const DEFAULT_WORKFLOW_STEPS = [
  'Uploading Report PDF...',
  'Stage 1: Document Parsing',
  'Stage 2: Financial Intelligence Pipeline',
  'Stage 3: Output Validation',
  'Formula Registry Generated'
];

export default function LoadingState({
  title = 'Processing Workflow',
  message = 'Analyzing annual report PDF and extracting financial models...',
  currentStepIndex = 0,
  steps = DEFAULT_WORKFLOW_STEPS
}) {
  return (
    <div className="state-container" style={{ padding: '24px', textAlign: 'left' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div className="spinner" style={{ margin: '0 auto 12px auto' }}></div>
        <h3 className="state-title" style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{title}</h3>
        <p className="state-desc" style={{ fontSize: '0.82rem', color: '#64748b' }}>{message}</p>
      </div>

      <div style={{
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}>
        {steps.map((stepText, idx) => {
          const isDone = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;

          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.85rem',
                fontWeight: isCurrent ? 600 : 400,
                color: isDone ? '#15803d' : isCurrent ? '#1e293b' : '#94a3b8'
              }}
            >
              {isDone ? (
                <CheckCircle2 size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              ) : isCurrent ? (
                <Loader2 size={16} className="animate-spin" style={{ color: '#2563eb', flexShrink: 0 }} />
              ) : (
                <Circle size={16} style={{ color: '#cbd5e1', flexShrink: 0 }} />
              )}
              <span>{stepText}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

