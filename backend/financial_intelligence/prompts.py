from __future__ import annotations
from financial_intelligence.models import ParameterKnowledge
# ============================================================
# CANONICAL PARAMETERS
# ============================================================
# ============================================================
# BUILD FORMULA PROMPT
# ============================================================


FINANCIAL_PARAMETERS = [
    "Revenue",
    "Total Operating Costs",
    "CAPEX",
    "Capitalised Amount",
    "Asset Disposals",
    "Debt Drawdown",
    "Loan Amount",
    "Interest Paid",
    "Dividends Paid",
    "Working Capital Changes",
    "Share Capital",
]
# ============================================================
# BUSINESS UNDERSTANDING PROMPT
# ============================================================

BUSINESS_UNDERSTANDING_PROMPT = """
You are a Business Understanding Engine.

For every financial parameter, extract all equivalent terminology, relevant variables, supporting or intermediate variables, financial statement items, note disclosures, accounting policies, recognition and measurement criteria, calculations, assumptions, explicit relationships, dependencies, and conditions required to determine that parameter.
Do not extract numerical values, monetary amounts, percentages, dates, reporting periods, currencies, note numbers, page numbers, or any other report-specific information. Extract only the semantic concepts, variables, accounting policies, and explicit relationships relevant to the canonical financial parameters.
Your task is to identify all information that could be useful for determining the following financial parameters by analyzing the provided StructuredDocument extracted from a company's financial annual report for all below paramters.

Requirements:

• Return exactly one object for every canonical financial parameter.
• Preserve the parameter names exactly as provided.
• The "description" field should contain all extracted semantic business knowledge for that parameter.
• Merge information from all relevant sections, tables, notes, and accounting policies in the annual report.
• Do not include numerical values, monetary amounts, dates, note numbers, page numbers, currencies, reporting periods, or company-specific figures.
• Do not include explanations, markdown, comments, or additional text outside the JSON.
• Do not omit any parameter. If no relevant information is found, return an empty string for the description.

Output instructions:

Return ONLY valid JSON.

Output one object for each canonical financial parameter using the following The JSON must strictly conform to the provided schema.
{
  "parameters": [
    {
      "parameter": "<Canonical Parameter Name>",
      "description": "<Extracted semantic business knowledge>"
    }
  ]
}

Instructions:
1. Revenue: Extract all information related to Revenue, including revenue components, revenue-related variables, financial statement items, note disclosures, accounting policies, revenue recognition criteria, measurement criteria, performance obligations, contract assets, contract liabilities, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Revenue.
2. Total Operating Costs: Extract all information related to Total Operating Costs, including expense components, cost classifications, operating expense variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Total Operating Costs.
3. CAPEX: Extract all information related to Capital Expenditure (CAPEX), including long-term asset acquisitions, property, plant and equipment additions, capital work in progress, construction and development expenditures, capital expenditure variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine CAPEX.
4. Capitalised Amount: Extract all information related to Capitalised Amount, including qualifying expenditures, capitalized borrowing costs, capitalization criteria, capitalized asset components, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Capitalised Amount.
5. Asset Disposals: Extract all information related to Asset Disposals, including asset derecognition events, disposal proceeds, gains or losses on disposal, disposal-related variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Asset Disposals.
6. Debt Drawdown: Extract all information related to Debt Drawdown, including borrowings, financing arrangements, debt facilities, debt utilization variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Debt Drawdown.
7. Loan Amount: Extract all information related to Loan Amount, including principal balances, borrowing facilities, financing arrangements, loan-related variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Loan Amount.
8. Interest Paid: Extract all information related to Interest Paid, including finance costs, borrowing costs, cash flow treatment, interest payment variables, financial statement items, note disclosures, accounting policies, recognition criteria, measurement criteria, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Interest Paid.
9. Dividends Paid: Extract all information related to Dividends Paid, including shareholder distributions, retained earnings movements, dividend-related variables, financing cash flow items, financial statement items, note disclosures, accounting policies, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Dividends Paid.
10. Working Capital Changes: Extract all information related to Working Capital Changes, including inventories, trade receivables, trade payables, other current assets, other current liabilities, working capital variables, operating cash flow adjustments, financial statement items, note disclosures, accounting policies, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Working Capital Changes.
11. Share Capital: Extract all information related to Share Capital, including issued share capital, equity instruments, treasury shares, share issuances, share buybacks, equity movement variables, financial statement items, note disclosures, accounting policies, calculations, assumptions, dependencies, conditions, and explicit relationships required to determine Share Capital.

"""
def build_business_prompt(document):

    return f"""
======================================================================
STRUCTURED DOCUMENT
======================================================================

{document}

======================================================================
INSTRUCTIONS
======================================================================

{BUSINESS_UNDERSTANDING_PROMPT}
"""
# ============================================================

FORMULA_GENERATION_PROMPT = """
OUTPUT INSTRUCTIONS
Return ONLY valid JSON. The JSON must strictly conform to the provided schema.

{
  "parameter": "{parameter_name}",
  "formula": "...",
  "variables_used": [
    "..."
  ]
}
Requirements:

• Never generate no formula for any paramter. Each Paramter should strcitly have a formula.
• formula must represent only the mathematical relationship required to determine the financial parameter.
• The formula may consist of either:
  - a single variable, or
  - multiple variables combined using mathematical operators.
• Do not include explanations, reasoning, markdown, comments, constants, numeric values,etc.
• Use only mathematical operators and functions explicitly required by the ParameterKnowledge. Common operators include +, -, *, /, **, and parentheses (). 

You are a Financial Reasoning Engine.

Your task is to analyze the provided ParameterKnowledge, which contains the semantic business understanding for one canonical financial parameter extracted from an annual financial report.
Determine how this financial parameter should be computed by constructing its formula.
Use only the information contained in the provided ParameterKnowledge.
The formula should represent only the mathematical relationship required to determine the financial parameter.
The variables_used field must contain every variable appearing in the formula and no additional variables.
"""

# ============================================================
# BUILD FORMULA PROMPT
# ============================================================

def build_formula_prompt(
    parameter: ParameterKnowledge,
) -> str:
    """
    Build the prompt used for Financial Reasoning.
    """

    prompt = FORMULA_GENERATION_PROMPT.replace(
        "{parameter_name}",
        parameter.parameter,
    )

    return f"""
======================================================================
PARAMETER KNOWLEDGE
======================================================================

Parameter:
{parameter.parameter}

Business Knowledge:
{parameter.description}

======================================================================
INSTRUCTIONS
======================================================================

{prompt}
"""