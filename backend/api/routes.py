"""
API Routes module.

Provides FastAPI endpoints for document analysis, assumption management,
formula editing, and financial statement calculation.
"""

import json
import os
import shutil
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile, status

from api.schemas import (
    AnalyzeResponse,
    AssumptionsResponse,
    AssumptionUpdateRequest,
    CalculateRequest,
    ErrorResponse,
    FinancialStatementResponse,
    FormulaResponse,
    FormulaUpdateRequest,
    ProjectListResponse,
    ProjectMetadata,
)
from config import config

router = APIRouter()

PROJECTS_BASE_DIR = str(config.UPLOAD_DIR)
REASONING_DIR = Path(__file__).resolve().parents[1] / "financial_reasoning"
PERMANENT_ASSUMPTIONS = REASONING_DIR / "inputs" / "assumptions_permanent.json"
INTERNAL_ASSUMPTIONS = REASONING_DIR / "outputs" / "internal_assumptions.json"
ASSUMPTIONS_FILLED = REASONING_DIR / "outputs" / "assumptions_filled.json"
FORMULA_REGISTRY = Path(__file__).resolve().parents[1] / "outputs" / "formula_registry.json"



def get_project_dir(project_id: str) -> str:
    """
    Returns absolute path to project workspace directory, creating it if necessary.
    """
    safe_id = "".join(c for c in project_id if c.isalnum() or c in ("-", "_")) or "default"
    path = os.path.join(PROJECTS_BASE_DIR, safe_id)
    os.makedirs(path, exist_ok=True)
    return path


def save_json_file(project_id: str, filename: str, data: Any) -> None:
    """
    Saves JSON data into target project workspace directory.
    """
    project_dir = get_project_dir(project_id)
    filepath = os.path.join(project_dir, filename)
    with open(filepath, "w") as f:
        json.dump(data, f, indent=2)


def read_json_file(project_id: str, filename: str, default: Any = None) -> Any:
    """
    Reads JSON data from target project workspace directory.
    """
    project_dir = get_project_dir(project_id)
    filepath = os.path.join(project_dir, filename)
    if os.path.exists(filepath):
        try:
            with open(filepath, "r") as f:
                return json.load(f)
        except Exception:
            return default if default is not None else {}
    return default if default is not None else {}


def _build_canonical_assumptions(project_id: Optional[str] = None) -> Dict[str, Any]:
    """Return assumptions for the current project's Formula Editor formulas."""
    from financial_reasoning.builders.assumptions_builder import AssumptionsBuilder

    # Formula Editor data is project-scoped. Mirror it into the registry before
    # rebuilding so the assumptions table never uses another project's formulas.
    if project_id:
        project_formulas = read_json_file(project_id, "resolved_business_parameters.json", {})
        if project_formulas:
            _synchronize_formula_registry(project_formulas)

    if FORMULA_REGISTRY.exists():
        AssumptionsBuilder(INTERNAL_ASSUMPTIONS, FORMULA_REGISTRY).build()

    items = []
    for path in (PERMANENT_ASSUMPTIONS, INTERNAL_ASSUMPTIONS):
        if path.exists():
            with open(path, "r", encoding="utf-8") as f:
                items.extend(json.load(f).get("assumptions", []))

    merged: Dict[str, Any] = {}
    for item in items:
        name = item.get("name")
        if name and name not in merged:
            merged[name] = {
                "key": name,
                "name": name.replace("_", " "),
                "value": item.get("value"),
                "unit": item.get("unit", ""),
                "tag": item.get("tag", ""),
            }
    return merged


def _write_assumptions_filled(
    assumptions: Dict[str, Any], project_id: Optional[str] = None
) -> None:
    """Persist the complete merged set consumed by both reasoning evaluators."""
    canonical = _build_canonical_assumptions(project_id)
    for name, item in assumptions.items():
        value = item.get("value") if isinstance(item, dict) else item
        if name in canonical:
            canonical[name]["value"] = value
    ASSUMPTIONS_FILLED.parent.mkdir(parents=True, exist_ok=True)
    with open(ASSUMPTIONS_FILLED, "w", encoding="utf-8") as f:
        json.dump({"assumptions": [
            {"name": name, "value": item.get("value")}
            for name, item in canonical.items()
        ]}, f, indent=4)


def _regenerate_project_assumptions(
    project_id: str, submitted_assumptions: Dict[str, Any]
) -> Dict[str, Any]:
    """Rebuild this project's internal inputs from its current internal formulas."""
    registry = read_json_file(project_id, "financial_registry.json", {})
    parameters = registry.get("parameters", []) if isinstance(registry, dict) else []
    formula_names = {item.get("parameter") for item in parameters if item.get("parameter")}
    input_names = set()
    for item in parameters:
        dependencies = item.get("variables_used") or item.get("report_variables") or []
        input_names.update(name for name in dependencies if name not in formula_names)

    regenerated: Dict[str, Any] = {}
    if PERMANENT_ASSUMPTIONS.exists():
        with open(PERMANENT_ASSUMPTIONS, "r", encoding="utf-8") as f:
            for item in json.load(f).get("assumptions", []):
                name = item.get("name")
                if name:
                    regenerated[name] = {"key": name, "name": name.replace("_", " "), "value": item.get("value"), "unit": item.get("unit", ""), "tag": item.get("tag", "Permanent")}
    for name in sorted(input_names):
        regenerated[name] = {"key": name, "name": name.replace("_", " "), "value": None, "unit": "", "tag": "Internal"}
    existing = read_json_file(project_id, "assumptions.json", {})
    for name, item in regenerated.items():
        prior = submitted_assumptions.get(name, existing.get(name))
        if prior is not None:
            item["value"] = prior.get("value") if isinstance(prior, dict) else prior
    save_json_file(project_id, "assumptions.json", regenerated)
    return regenerated


def _formula_variables(formula: str) -> List[str]:
    """Return normalized identifiers referenced by one editable formula."""
    from financial_reasoning.formula_utils import dependencies
    try:
        return dependencies(formula)
    except SyntaxError as exc:
        raise ValueError(f"Invalid formula '{formula}': {exc.msg}") from exc


def _synchronize_formula_registry(business_parameters: Dict[str, Any]) -> None:
    """Replace the internal-formula registry with the Formula Editor's current set."""
    parameters = []
    for name, item in business_parameters.items():
        formula = item.get("formula", "") if isinstance(item, dict) else str(item)
        parameters.append({
            "parameter": name,
            "formula": formula,
            "variables_used": _formula_variables(formula),
        })
    FORMULA_REGISTRY.parent.mkdir(parents=True, exist_ok=True)
    with open(FORMULA_REGISTRY, "w", encoding="utf-8") as f:
        json.dump({"parameters": parameters}, f, indent=4, ensure_ascii=False)


def read_generated_json(filepath: Path) -> Dict[str, Any]:
    """Loads a required JSON artifact generated by the processing pipelines."""
    if not filepath.exists():
        raise FileNotFoundError(f"Required pipeline output was not generated: {filepath}")

    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    summary="Analyze Annual Report PDF",
    description="Accepts an annual report PDF file and project ID, initializes project workspace, extracts report variables, and saves project workspace files.",
    responses={500: {"model": ErrorResponse}},
)
async def analyze_document(
    file: Optional[UploadFile] = File(None, description="PDF report file"),
    project_id: Optional[str] = Form(None),
    project_name: Optional[str] = Form("Default Project"),
) -> AnalyzeResponse:
    """
    POST /api/analyze
    """
    pid = project_id or f"project_{int(os.times().system * 1000)}"
    project_dir = get_project_dir(pid)
    if file is None or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A PDF report file is required.",
        )

    filename = file.filename

    # Save uploaded file into project directory with validation
    ext = os.path.splitext(filename)[1].lower()
    if ext not in config.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type '{ext}'. Only PDF files (.pdf) are allowed.",
        )

    contents = await file.read()
    max_bytes = config.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds maximum limit of {config.MAX_UPLOAD_SIZE_MB}MB.",
        )
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is not a valid PDF document.",
        )

    pdf_path = Path(project_dir) / "uploaded_report.pdf"
    with open(pdf_path, "wb") as f:
        f.write(contents)

    try:
        from financial_intelligence.pipeline import FinancialIntelligencePipeline
        from financial_intelligence.utils import OUTPUT_DIR as INTELLIGENCE_OUTPUT_DIR
        from financial_reasoning.pipeline import (
            ASSUMPTIONS_FILLED,
            INTERNAL_FORMULAS,
            FinancialReasoningPipeline,
        )
        from parser.parser_service import ParserService

        document = ParserService().parse(pdf_path)
        FinancialIntelligencePipeline().run(document)
        FinancialReasoningPipeline().prepare()

        business_knowledge = read_generated_json(
            INTELLIGENCE_OUTPUT_DIR / "business_knowledge.json"
        )
        formula_registry = read_generated_json(
            INTELLIGENCE_OUTPUT_DIR / "formula_registry.json"
        )
        assumptions_filled = read_generated_json(ASSUMPTIONS_FILLED)
        internal_formulas = read_generated_json(INTERNAL_FORMULAS)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document analysis failed: {exc}",
        ) from exc

    financial_registry = {
        "company": project_name,
        "filename": filename,
        "business_knowledge": business_knowledge,
        "parameters": formula_registry.get("parameters", []),
    }
    resolved_business_parameters = {
        item["parameter"]: {"formula": item["formula"]}
        for item in internal_formulas.get("formulas", [])
        if "parameter" in item and "formula" in item
    }
    assumptions = {
        item["name"]: {
            "key": item["name"],
            "name": item["name"].replace("_", " "),
            "value": item.get("value"),
            "unit": item.get("unit", ""),
            "tag": item.get("tag", ""),
        }
        for item in assumptions_filled.get("assumptions", [])
        if "name" in item
    }

    save_json_file(pid, "financial_registry.json", financial_registry)
    save_json_file(pid, "resolved_business_parameters.json", resolved_business_parameters)
    save_json_file(pid, "assumptions.json", assumptions)

    return AnalyzeResponse(
        status="success",
        message=f"Document '{filename}' analyzed and project workspace '{pid}' created.",
        project_id=pid,
        financial_registry=financial_registry,
        resolved_business_parameters=resolved_business_parameters,
        assumptions=assumptions,
    )


@router.get(
    "/assumptions",
    response_model=AssumptionsResponse,
    summary="Get Project Assumptions",
    description="Returns assumptions directly from backend/financial_intelligence/assumptions.json.",
)
async def get_assumptions(project_id: str = Query("default")) -> AssumptionsResponse:
    """
    GET /api/assumptions
    Returns the exact keys and parameters from backend/financial_intelligence/assumptions.json.
    """
    assumptions = read_json_file(project_id, "assumptions.json", {})
    # The permanent-assumptions input file is authoritative and is refreshed
    # on every read, including for existing project workspaces.
    if PERMANENT_ASSUMPTIONS.exists():
        with open(PERMANENT_ASSUMPTIONS, "r", encoding="utf-8") as f:
            for item in json.load(f).get("assumptions", []):
                name = item.get("name")
                if name:
                    saved_item = assumptions.get(name, {})
                    assumptions[name] = {
                        "key": name,
                        "name": name.replace("_", " "),
                        "value": item.get("value"),
                        "unit": item.get("unit", ""),
                        "tag": "Permanent",
                        "isPermanent": True,
                        **(saved_item if isinstance(saved_item, dict) else {"value": saved_item}),
                    }
    print(f"Loaded {len(assumptions)} assumptions for {project_id}")
    return AssumptionsResponse(
        status="success",
        project_id=project_id,
        assumptions=assumptions,
    )


@router.post(
    "/assumptions",
    response_model=AssumptionsResponse,
    summary="Update Project Assumptions",
    description="Saves updated input assumptions to project workspace.",
)
async def save_assumptions(payload: AssumptionUpdateRequest) -> AssumptionsResponse:
    """
    POST /api/assumptions
    """
    # Persist exactly the active project's submitted assumptions; no global
    # defaults or another workspace are merged into this response.
    save_json_file(payload.project_id, "assumptions.json", payload.assumptions)
    _write_assumptions_filled(payload.assumptions, payload.project_id)

    return AssumptionsResponse(
        status="success",
        project_id=payload.project_id,
        assumptions=payload.assumptions,
    )


@router.get(
    "/formula-editor",
    response_model=FormulaResponse,
    summary="Get Project Formulas",
    description="Returns resolved business parameters and financial formulas from project workspace.",
)
async def get_formulas(project_id: str = Query("default")) -> FormulaResponse:
    """
    GET /api/formula-editor
    """
    business_params = read_json_file(project_id, "resolved_business_parameters.json", {})
    fin_formulas = read_json_file(project_id, "financial_formulas.json", {})

    return FormulaResponse(
        status="success",
        project_id=project_id,
        resolved_business_parameters=business_params,
        financial_formulas=fin_formulas,
    )


@router.post(
    "/formula-editor",
    response_model=FormulaResponse,
    summary="Update Formula in Project Workspace",
    description="Updates a specific business or financial formula inside the target project workspace.",
)
async def save_formula(payload: FormulaUpdateRequest) -> FormulaResponse:
    """
    POST /api/formula-editor
    """
    pid = payload.project_id
    if payload.category == "business":
        params = read_json_file(pid, "resolved_business_parameters.json", {})
        params[payload.variable_name] = {"formula": payload.formula}
        save_json_file(pid, "resolved_business_parameters.json", params)
    else:
        formulas = read_json_file(pid, "financial_formulas.json", {})
        formulas[payload.variable_name] = payload.formula
        save_json_file(pid, "financial_formulas.json", formulas)

    return FormulaResponse(
        status="success",
        project_id=pid,
        resolved_business_parameters=read_json_file(pid, "resolved_business_parameters.json", {}),
        financial_formulas=read_json_file(pid, "financial_formulas.json", {}),
    )


@router.post(
    "/calculate",
    response_model=FinancialStatementResponse,
    summary="Calculate Financial Statements for Project",
    description="Executes calculator for the specified project, saving calculated_business_parameters.json and calculated_financials.json in the project workspace.",
)
async def calculate_financials(payload: CalculateRequest) -> FinancialStatementResponse:
    """
    POST /api/calculate
    """
    pid = payload.project_id

    try:
        from financial_reasoning.pipeline import (
            ASSUMPTIONS_FILLED,
            FINANCIAL_STATEMENT_FORMULAS,
            FINANCIAL_STATEMENT_RESULTS,
            INTERNAL_FORMULAS,
            INTERNAL_RESULTS,
            FinancialReasoningPipeline,
        )

        workspace_assumptions = read_json_file(pid, "assumptions.json", {})
        if payload.assumptions:
            workspace_assumptions = payload.assumptions
            save_json_file(pid, "assumptions.json", workspace_assumptions)

        business_parameters = payload.resolved_business_parameters or read_json_file(
            pid, "resolved_business_parameters.json", {}
        )
        if payload.resolved_business_parameters:
            save_json_file(pid, "resolved_business_parameters.json", business_parameters)

        # formula_registry.json is the sole source for all internal formulas.
        # Replacing it here propagates edits, additions, and deletions together.
        _synchronize_formula_registry(business_parameters)
        financial_registry = read_json_file(pid, "financial_registry.json", {})
        financial_registry["parameters"] = read_generated_json(FORMULA_REGISTRY).get("parameters", [])
        save_json_file(pid, "financial_registry.json", financial_registry)
        FinancialReasoningPipeline().rebuild_formula_dependencies()
        workspace_assumptions = _regenerate_project_assumptions(pid, workspace_assumptions)
        _write_assumptions_filled(workspace_assumptions, pid)

        financial_formulas = payload.financial_formulas or read_json_file(
            pid, "financial_formulas.json", {}
        )
        if payload.financial_formulas:
            save_json_file(pid, "financial_formulas.json", financial_formulas)
        if financial_formulas:
            statement_parameters = [
                {
                    "parameter": name,
                    "formula": value.get("formula", "") if isinstance(value, dict) else value,
                }
                for name, value in financial_formulas.items()
            ]
            with open(FINANCIAL_STATEMENT_FORMULAS, "w", encoding="utf-8") as f:
                json.dump({"parameters": statement_parameters}, f, indent=4)

        # Use the same project-scoped authoritative evaluator as the Express API.
        # It atomically writes all project outputs only after complete success.
        from run_project_calculation import calculate
        calculate(Path(get_project_dir(pid)))
        calculated_business_parameters = read_json_file(pid, "calculated_business_parameters.json", {})
        calculated_financials = read_json_file(pid, "calculated_financials.json", {})

        return FinancialStatementResponse(
            status="success",
            project_id=pid,
            financials=calculated_financials,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Financial calculation failed: {exc}",
        ) from exc


@router.get(
    "/financials",
    response_model=FinancialStatementResponse,
    summary="Get Financial Statements for Project",
    description="Returns calculated_financials.json from target project workspace.",
)
async def get_financials(project_id: str = Query("default")) -> FinancialStatementResponse:
    """
    GET /api/financials
    """
    financials = read_json_file(project_id, "calculated_financials.json", {})
    return FinancialStatementResponse(
        status="success",
        project_id=project_id,
        financials=financials,
    )


@router.delete(
    "/projects/{project_id}",
    summary="Delete Project Workspace",
    description="Removes project folder and all associated files.",
)
async def delete_project_workspace(project_id: str) -> Dict[str, Any]:
    """
    DELETE /api/projects/{project_id}
    """
    project_dir = os.path.join(PROJECTS_BASE_DIR, project_id)
    if os.path.exists(project_dir):
        shutil.rmtree(project_dir)
    return {"status": "success", "message": f"Project workspace {project_id} deleted."}


@router.get(
    "/health",
    summary="Health Check Endpoint",
    description="Simple health check verifying API operational status.",
)
async def health_check() -> Dict[str, Any]:
    """
    GET /api/health
    """
    return {
        "status": "healthy",
        "service": "Financial Intelligence Backend API",
        "version": "1.0.0",
    }
