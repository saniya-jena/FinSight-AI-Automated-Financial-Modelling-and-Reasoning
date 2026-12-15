from __future__ import annotations

import json
import re
from pathlib import Path

# ============================================================
# OUTPUT DIRECTORY
# ============================================================

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "outputs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


# ============================================================
# EXTRACT JSON
# ============================================================

def extract_json(response: str) -> dict:
    """
    Extract the first valid JSON object from an LLM response.

    Supports:
    - Pure JSON responses
    - ```json ... ``` fenced blocks
    - JSON embedded within explanatory text
    """

    response = response.strip()

    # ------------------------------------------------------------
    # Case 1 : Entire response is valid JSON
    # ------------------------------------------------------------

    try:
        return json.loads(response)

    except json.JSONDecodeError:
        pass

    # ------------------------------------------------------------
    # Case 2 : JSON inside markdown code fences
    # ------------------------------------------------------------

    fenced = re.findall(
        r"```(?:json)?\s*(.*?)\s*```",
        response,
        flags=re.DOTALL | re.IGNORECASE,
    )

    for block in fenced:

        try:
            return json.loads(block)

        except json.JSONDecodeError:
            continue

    # ------------------------------------------------------------
    # Case 3 : First balanced JSON object
    # ------------------------------------------------------------

    start = response.find("{")

    while start != -1:

        depth = 0

        for i in range(start, len(response)):

            if response[i] == "{":
                depth += 1

            elif response[i] == "}":
                depth -= 1

                if depth == 0:

                    candidate = response[start:i + 1]

                    try:
                        return json.loads(candidate)

                    except json.JSONDecodeError:
                        break

        start = response.find("{", start + 1)

    # ------------------------------------------------------------
    # No JSON found
    # ------------------------------------------------------------

    raise ValueError(
        "No valid JSON object found in the LLM response."
    )