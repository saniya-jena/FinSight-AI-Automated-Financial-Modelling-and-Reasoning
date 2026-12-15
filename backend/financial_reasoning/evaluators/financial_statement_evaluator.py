from __future__ import annotations

import json
import logging
from pathlib import Path

from financial_reasoning.formula_utils import dependencies, evaluate_formula
from financial_reasoning.output_utils import write_json_atomic


logger = logging.getLogger(__name__)


class FinancialStatementEvaluator:
    """Evaluate financial-statement formulas in the model's fixed stages."""

    # Stage 1 is calculated by InternalFormulaEvaluator before this evaluator
    # starts.  Keeping it here documents the complete calculation order and
    # ensures all later stages consume only those stored internal results.
    STAGES = (
        ("Revenue", "Total_Operating_Costs", "CAPEX", "Capitalised_Amount",
         "Asset_Disposals", "Debt_Drawdown", "Loan_Amount", "Interest_Paid",
         "Dividends_Paid", "Working_Capital_Changes", "Share_Capital"),
        ("EBITDA", "EBITDA_Margin", "Gross_Block", "Interest_Expense", "CWIP",
         "Principal_Repayment"),
        ("Depreciation", "EBIT", "Accumulated_Depreciation", "Current_Portion_of_Debt"),
        ("PBT", "Net_Block_Fixed_Assets", "Long_Term_Debt", "Unabsorbed_Depreciation_Pool"),
        ("Normal_Tax", "MAT", "Business_Loss_Pool"),
        ("Tax_Payable", "MAT_Credit_Created", "MAT_Credit_Utilised", "MAT_Year_Flag"),
        ("Tax", "Tax_Paid", "PAT", "MAT_Credit_Asset", "MAT_Credit_Asset_Closing"),
        ("Net_CFO", "Net_CFI", "Net_CFF"),
        ("Net_Change_in_Cash", "Closing_Cash", "Cash_Equivalents"),
        ("Retained_Earnings", "Total_Equity"),
        ("Total_Assets", "Total_Liabilities_Equity"),
        ("PAT_Margin",),
    )

    def __init__(self, model_inputs_file: Path, internal_results_file: Path,
                 formulas_file: Path, output_file: Path) -> None:
        self.model_inputs_file = model_inputs_file
        self.internal_results_file = internal_results_file
        self.formulas_file = formulas_file
        self.output_file = output_file

    def evaluate(self) -> dict:
        values = {**self._load_assumptions(), **self._load_internal_results()}
        pending = {item["parameter"]: item["formula"] for item in self._load_formulas()}
        results, trace = {}, []

        for stage_number, stage_parameters in enumerate(self.STAGES, start=1):
            stage_complete = self._evaluate_stage(
                stage_number, stage_parameters, pending, values, results, trace
            )
            if not stage_complete:
                # Later stages must not consume a partially completed stage.
                break

        if pending:
            unresolved = []
            for parameter, formula in pending.items():
                formula_dependencies = self._dependencies(formula)
                missing = sorted(name for name in formula_dependencies if name not in values or values[name] is None)
                resolved_values = self._resolved_values(formula_dependencies, values)
                logger.debug(
                    "Formula %s unresolved; values=%s; missing=%s; stored=False",
                    parameter, resolved_values, missing,
                )
                unresolved.append({"parameter": parameter, "formula": formula,
                    "dependencies": self._dependency_trace(formula_dependencies, values),
                    "resolved_values": resolved_values, "status": "unresolved",
                    "missing": missing, "stored": False,
                    "reason": "missing input, invalid expression, circular dependency, or parameter is not assigned to a stage"})
            raise RuntimeError({"unresolved_financial_formulas": unresolved})
        self._save(results, trace)
        print(f"Calculated {len(results)} financial statement parameters.")
        return results

    def _evaluate_stage(self, stage_number: int, stage_parameters: tuple[str, ...],
                        pending: dict, values: dict, results: dict, trace: list) -> bool:
        """Resolve a stage fully before exposing values to the next stage."""
        stage_pending = {
            parameter: pending[parameter]
            for parameter in stage_parameters if parameter in pending
        }

        while stage_pending:
            progressed = False
            for parameter, formula in list(stage_pending.items()):
                formula_dependencies = self._dependencies(formula)
                missing = sorted(name for name in formula_dependencies
                                 if name not in values or values[name] is None)
                if missing:
                    logger.debug(
                        "Formula %s deferred in stage %s; values=%s; missing=%s",
                        parameter, stage_number,
                        self._resolved_values(formula_dependencies, values), missing,
                    )
                    continue
                resolved_values = self._resolved_values(formula_dependencies, values)
                try:
                    value = self._evaluate_formula(formula, values)
                except (SyntaxError, TypeError, ValueError, NameError, ZeroDivisionError) as exc:
                    logger.debug(
                        "Formula %s failed in stage %s; values=%s; error=%s; stored=False",
                        parameter, stage_number, resolved_values, exc,
                    )
                    trace.append({"stage": stage_number, "parameter": parameter,
                                  "formula": formula,
                                  "dependencies": self._dependency_trace(formula_dependencies, values),
                                  "resolved_values": resolved_values,
                                  "status": "error", "error": str(exc), "stored": False})
                    raise RuntimeError({"stage": stage_number, "parameter": parameter,
                                        "formula": formula, "dependencies": formula_dependencies,
                                        "resolved_values": resolved_values,
                                        "exception": str(exc)}) from exc

                values[parameter] = value
                results[parameter] = value
                logger.debug(
                    "Formula %s calculated in stage %s; values=%s; result=%r; stored=%s",
                    parameter, stage_number, resolved_values, value,
                    values.get(parameter) == value,
                )
                trace.append({"stage": stage_number, "parameter": parameter,
                              "formula": formula,
                              "dependencies": self._dependency_trace(formula_dependencies, values),
                              "resolved_values": resolved_values, "status": "calculated",
                              "result": value, "stored": values.get(parameter) == value})
                del stage_pending[parameter]
                del pending[parameter]
                progressed = True

            if not progressed:
                # Later stages are blocked so they cannot consume a partially
                # resolved stage. Remaining items are reported below.
                return False
        return True

    def _load_assumptions(self) -> dict:
        with open(self.model_inputs_file, encoding="utf-8") as f:
            return {item["name"]: item["value"] for item in json.load(f)["assumptions"]}

    def _load_internal_results(self) -> dict:
        with open(self.internal_results_file, encoding="utf-8") as f:
            return {item["parameter"]: item["value"] for item in json.load(f)["parameters"]}

    def _load_formulas(self) -> list:
        with open(self.formulas_file, encoding="utf-8") as f:
            return json.load(f)["parameters"]

    def _dependencies(self, formula: str) -> list[str]:
        return dependencies(formula)

    def _evaluate_formula(self, formula: str, values: dict):
        return evaluate_formula(formula, values)

    @staticmethod
    def _dependency_trace(dependencies: list[str], values: dict) -> list[dict]:
        return [{"name": name, "available": name in values and values[name] is not None,
                 "source": "assumption, internal formula, or earlier financial-statement formula"}
                for name in dependencies]

    @staticmethod
    def _resolved_values(dependencies: list[str], values: dict) -> dict:
        return {name: values.get(name) for name in dependencies}

    def _save(self, results: dict, trace: list) -> None:
        write_json_atomic(self.output_file, results)
        write_json_atomic(self.output_file.with_name("financial_statement_trace.json"), trace)
