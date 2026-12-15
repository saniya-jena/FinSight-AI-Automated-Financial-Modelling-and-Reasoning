import React from 'react';

export default function PageHeader({ title, projectName, actionButton }) {
  return (
    <header className="page-header">
      <h1 className="page-title">
        {projectName ? (
          <>
            <span className="breadcrumb-project">{projectName}</span>
            <span className="breadcrumb-separator">/</span>
            <span>{title}</span>
          </>
        ) : (
          <span>{title}</span>
        )}
      </h1>
      {actionButton && <div className="page-actions">{actionButton}</div>}
    </header>
  );
}
