from __future__ import annotations

import json
import logging
from pathlib import Path

from financial_reasoning.formula_utils import dependencies, evaluate_formula
from financial_reasoning.output_utils import write_json_atomic


logger = logging.getLogger(__name__)


class InternalFormulaEvaluator:
    """Evaluates project internal formulas in dependency order, over multiple passes."""

    def __init__(self, assumptions_file: Path, formulas_file: Path, output_file: Path) -> None:
        self.assumptions_file = assumptions_file
        self.formulas_file = formulas_file
        self.output_file = output_file

    def evaluate(self) -> None:
        values = self._load_assumptions()
        pending = {item["parameter"]: item["formula"] for item in self._load_formulas()}
        results, trace = [], []
        while pending:
            progressed = False
            for parameter, formula in list(pending.items()):
                formula_dependencies = self._dependencies(formula)
                missing = sorted(name for name in formula_dependencies if name not in values or values[name] is None)
                if missing:
                    logger.debug(
                        "Internal formula %s deferred; values=%s; missing=%s",
                        parameter, self._resolved_values(formula_dependencies, values), missing,
                    )
                    continue
                resolved_values = self._resolved_values(formula_dependencies, values)
                try:
                    value = self._evaluate_formula(formula, values)
                except (SyntaxError, TypeError, ValueError, NameError, ZeroDivisionError) as exc:
                    logger.debug(
                        "Internal formula %s failed; values=%s; error=%s; stored=False",
                        parameter, resolved_values, exc,
                    )
                    trace.append({"parameter": parameter, "formula": formula,
                                  "dependencies": self._dependency_trace(formula_dependencies, values),
                                  "resolved_values": resolved_values,
                                  "status": "error", "error": str(exc), "stored": False})
                    raise RuntimeError({"parameter": parameter, "formula": formula,
                                        "dependencies": formula_dependencies,
                                        "resolved_values": resolved_values,
                                        "exception": str(exc)}) from exc
                values[parameter] = value
                results.append({"parameter": parameter, "value": value})
                logger.debug(
                    "Internal formula %s calculated; values=%s; result=%r; stored=%s",
                    parameter, resolved_values, value, values.get(parameter) == value,
                )
                trace.append({"parameter": parameter, "formula": formula,
                              "dependencies": self._dependency_trace(formula_dependencies, values),
                              "resolved_values": resolved_values, "status": "calculated",
                              "result": value, "stored": values.get(parameter) == value})
                del pending[parameter]
                progressed = True
            if not progressed:
                break
        if pending:
            unresolved = []
            for parameter, formula in pending.items():
                formula_dependencies = self._dependencies(formula)
                missing = sorted(name for name in formula_dependencies if name not in values or values[name] is None)
                resolved_values = self._resolved_values(formula_dependencies, values)
                logger.debug(
                    "Internal formula %s unresolved; values=%s; missing=%s; stored=False",
                    parameter, resolved_values, missing,
                )
                unresolved.append({"parameter": parameter, "formula": formula,
                    "dependencies": self._dependency_trace(formula_dependencies, values),
                    "resolved_values": resolved_values, "status": "unresolved",
                    "missing": missing, "stored": False,
                    "reason": "missing input or circular dependency"})
            raise RuntimeError({"unresolved_internal_formulas": unresolved})
        self._save(results, trace)
        print(f"Calculated {len(results)} parameters.")

    def _load_assumptions(self) -> dict:
        with open(self.assumptions_file, encoding="utf-8") as f:
            return {item["name"]: item["value"] for item in json.load(f)["assumptions"]}

    def _load_formulas(self) -> list:
        with open(self.formulas_file, encoding="utf-8") as f:
            return json.load(f)["formulas"]

    def _dependencies(self, formula: str) -> list[str]:
        return dependencies(formula)

    def _evaluate_formula(self, formula: str, values: dict):
        return evaluate_formula(formula, values)

    @staticmethod
    def _dependency_trace(dependencies: list[str], values: dict) -> list[dict]:
        return [{"name": name, "available": name in values and values[name] is not None,
                 "source": "assumption or earlier internal formula"}
                for name in dependencies]

    @staticmethod
    def _resolved_values(dependencies: list[str], values: dict) -> dict:
        return {name: values.get(name) for name in dependencies}

    def _save(self, results: list, trace: list) -> None:
        write_json_atomic(self.output_file, {"parameters": results})
        write_json_atomic(self.output_file.with_name("internal_formula_trace.json"), trace)
