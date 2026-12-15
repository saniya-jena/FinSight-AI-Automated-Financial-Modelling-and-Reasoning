"""Shared parsing and evaluation helpers for stored financial formulas.

Formulas remain stored exactly as entered.  Normalisation happens only in
memory so the evaluator can accept the small expression dialect used by the
Formula Editor as well as valid Python expressions.
"""

from __future__ import annotations

import ast
import re
from collections.abc import Iterable


_FUNCTIONS = {"max", "min", "Sum", "sum", "sum_scalar", "abs", "round"}


def normalize_formula(formula: str) -> str:
    """Convert supported editor notation into a Python expression."""
    expression = formula.strip()
    expression = expression.replace("&&", " and ").replace("||", " or ")
    expression = re.sub(r">\s*=", ">=", expression)
    expression = re.sub(r"<\s*=", "<=", expression)
    expression = re.sub(r"\bSum\s*\(", "sum_scalar(", expression)

    # The editor emits simple JavaScript-style ternaries.  Python conditional
    # expressions are already accepted unchanged.
    ternary = re.fullmatch(r"(.+?)\?\s*(.+?)\s*:\s*(.+)", expression, re.DOTALL)
    if ternary:
        condition, when_true, when_false = ternary.groups()
        return f"({when_true} if {condition} else {when_false})"
    return expression


def dependencies(formula: str) -> list[str]:
    """Return exact internal identifiers referenced by a formula."""
    tree = ast.parse(normalize_formula(formula), mode="eval")
    called = {
        node.func.id
        for node in ast.walk(tree)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
    }
    return sorted({
        node.id for node in ast.walk(tree)
        if isinstance(node, ast.Name) and node.id not in called and node.id not in _FUNCTIONS
    })


def sum_scalar(value):
    """Sum a collection, or return a scalar unchanged for ``Sum(x)`` formulas."""
    if isinstance(value, Iterable) and not isinstance(value, (str, bytes, dict)):
        return sum(value)
    return value


def evaluate_formula(formula: str, values: dict):
    expression = normalize_formula(formula)
    return eval(
        compile(ast.parse(expression, mode="eval"), "", "eval"),
        {"__builtins__": {}, "max": max, "min": min, "abs": abs,
         "round": round, "sum_scalar": sum_scalar},
        values,
    )
