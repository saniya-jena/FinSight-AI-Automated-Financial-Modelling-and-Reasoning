"""
API Pydantic Schemas module.

Defines request and response schemas for all Financial Intelligence API endpoints.
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    status: str = Field("error", example="error")
    message: str
    details: Optional[Dict[str, Any]] = None


class AnalyzeResponse(BaseModel):
    status: str = Field("success", example="success")
    message: str = "Document analyzed successfully"
    project_id: str = Field(..., description="Unique ID for project workspace")
    financial_registry: Optional[Dict[str, Any]] = Field(
        default_factory=dict,
        description="Extracted financial variables and report parameters"
    )
    resolved_business_parameters: Optional[Dict[str, Any]] = Field(
        default_factory=dict,
        description="Resolved formulas for business parameters"
    )
    assumptions: Optional[Dict[str, Any]] = Field(
        default_factory=dict,
        description="Input assumptions extracted from document"
    )


class AssumptionsResponse(BaseModel):
    status: str = Field("success", example="success")
    project_id: str = Field(..., description="Target project ID workspace")
    assumptions: Dict[str, Any] = Field(default_factory=dict)


class AssumptionUpdateRequest(BaseModel):
    project_id: str = Field(..., description="Target project ID workspace")
    assumptions: Dict[str, Any] = Field(
        ...,
        description="Dictionary of assumption keys and updated numerical/text values"
    )


class FormulaItem(BaseModel):
    variable_name: str
    formula: str
    category: str = Field(..., description="'business_parameter' or 'financial_variable'")
    current_value: Optional[Any] = None


class FormulaResponse(BaseModel):
    status: str = Field("success", example="success")
    project_id: str = Field(..., description="Target project ID workspace")
    resolved_business_parameters: Dict[str, Any] = Field(default_factory=dict)
    financial_formulas: Dict[str, Any] = Field(default_factory=dict)


class FormulaUpdateRequest(BaseModel):
    project_id: str = Field(..., description="Target project ID workspace")
    variable_name: str
    formula: str
    category: str = Field(..., description="'business' or 'financial'")


class FinancialStatementResponse(BaseModel):
    status: str = Field("success", example="success")
    project_id: str = Field(..., description="Target project ID workspace")
    financials: Dict[str, Dict[str, Any]] = Field(
        ...,
        description="Computed statements: income_statement, balance_sheet, cash_flow, tax_schedule"
    )


class CalculateRequest(BaseModel):
    project_id: str = Field(..., description="Target project ID workspace")
    assumptions: Dict[str, Any] = Field(default_factory=dict)
    resolved_business_parameters: Optional[Dict[str, Any]] = None
    financial_formulas: Optional[Dict[str, Any]] = None


class ProjectMetadata(BaseModel):
    id: str
    name: str
    file_name: Optional[str] = None
    created_at: Optional[str] = None
    status: Optional[str] = "Active"


class ProjectListResponse(BaseModel):
    status: str = Field("success", example="success")
    projects: List[ProjectMetadata] = Field(default_factory=list)

