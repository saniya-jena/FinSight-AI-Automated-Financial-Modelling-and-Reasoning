from __future__ import annotations

from pydantic import BaseModel, Field


# ============================================================
# PARAMETER KNOWLEDGE
# ============================================================

class ParameterKnowledge(BaseModel):
    """
    Semantic business knowledge extracted for one canonical
    financial parameter.
    """

    parameter: str

    description: str


# ============================================================
# BUSINESS KNOWLEDGE
# ============================================================

class BusinessKnowledge(BaseModel):
    """
    Structured business understanding extracted from
    an annual report.
    """

    parameters: list[ParameterKnowledge] = Field(default_factory=list)


# ============================================================
# PARAMETER RESULT
# ============================================================

class ParameterResult(BaseModel):
    parameter: str
    formula: str
    variables_used: list[str] = Field(default_factory=list)


# ============================================================
# FORMULA REGISTRY
# ============================================================

class FormulaRegistry(BaseModel):
    """
    Collection of symbolic mathematical formulas for the
    canonical financial parameters.
    """

    parameters: list[ParameterResult] = Field(default_factory=list)


# ============================================================
# FINAL PIPELINE OUTPUT
# ============================================================

class PipelineArtifacts(BaseModel):
    """
    Final output of the Financial Intelligence Pipeline.
    """

    business_knowledge: BusinessKnowledge

    formula_registry: FormulaRegistry