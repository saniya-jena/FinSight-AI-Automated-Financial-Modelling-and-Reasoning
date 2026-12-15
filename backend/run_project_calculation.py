"""Project-scoped bridge to the authoritative Python financial reasoning engine."""
from __future__ import annotations

import argparse
import json
import sys
import tempfile
import traceback
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from financial_reasoning.evaluators.internal_formula_evaluator import InternalFormulaEvaluator
from financial_reasoning.evaluators.financial_statement_evaluator import FinancialStatementEvaluator
from financial_reasoning.output_utils import write_json_atomic


def load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def assumptions_payload(source: dict) -> dict:
    return {"assumptions": [
        {"name": name, "value": value.get("value") if isinstance(value, dict) else value}
        for name, value in source.items()
    ]}


def formula_payload(source: dict, key: str) -> dict:
    return {key: [
        {"parameter": name, "formula": value.get("formula", "") if isinstance(value, dict) else value}
        for name, value in source.items()
    ]}


def calculate(project_dir: Path) -> None:
    assumptions = load_json(project_dir / "assumptions.json")
    internal_formulas = load_json(project_dir / "resolved_business_parameters.json")
    statement_formulas = load_json(project_dir / "financial_formulas.json")

    with tempfile.TemporaryDirectory(prefix=".calculation-", dir=project_dir) as raw_tmp:
        tmp = Path(raw_tmp)
        assumptions_file = tmp / "assumptions.json"
        internal_formulas_file = tmp / "internal_formulas.json"
        statement_formulas_file = tmp / "financial_formulas.json"
        internal_results_file = tmp / "internal_results.json"
        statement_results_file = tmp / "financial_statement_results.json"
        write_json_atomic(assumptions_file, assumptions_payload(assumptions))
        write_json_atomic(internal_formulas_file, formula_payload(internal_formulas, "formulas"))
        write_json_atomic(statement_formulas_file, formula_payload(statement_formulas, "parameters"))

        InternalFormulaEvaluator(assumptions_file, internal_formulas_file, internal_results_file).evaluate()
        FinancialStatementEvaluator(assumptions_file, internal_results_file, statement_formulas_file, statement_results_file).evaluate()

        internal = load_json(internal_results_file)
        statement = load_json(statement_results_file)
        internal_trace = load_json(internal_results_file.with_name("internal_formula_trace.json"))
        statement_trace = load_json(statement_results_file.with_name("financial_statement_trace.json"))

        # Commit the project artifacts only after both evaluators and all reads succeed.
        internal_parameters = {
            item["parameter"]: item["value"] for item in internal["parameters"]
        }
        resolved_assumptions = {
            name: value.get("value") if isinstance(value, dict) else value
            for name, value in assumptions.items()
        }
        # Single source of truth: all resolved assumption, internal, and
        # statement values are held under their canonical parameter name.
        parameter_store = {**resolved_assumptions, **internal_parameters, **statement}
        # Compatibility artifact only; application rendering reads parameter_store.
        write_json_atomic(project_dir / "calculated_business_parameters.json", internal_parameters)
        write_json_atomic(project_dir / "calculated_financials.json", {"parameters": parameter_store})
        write_json_atomic(project_dir / "calculation_trace.json", {
            "internal_formulas": internal_trace,
            "financial_statement_formulas": statement_trace,
        })


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-dir", required=True)
    args = parser.parse_args()
    try:
        calculate(Path(args.project_dir).resolve())
    except Exception as exc:
        diagnostic = {"error": str(exc), "type": type(exc).__name__, "traceback": traceback.format_exc()}
        print(json.dumps(diagnostic), file=sys.stderr)
        raise


if __name__ == "__main__":
    main()
