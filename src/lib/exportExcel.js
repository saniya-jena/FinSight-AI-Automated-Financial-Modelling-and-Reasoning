import * as XLSX from 'xlsx';
import { getMetricValue, formatValue } from './financialMapping';

export function exportFinancialsToExcel(projectName, financials) {
  if (!financials) return;

  const workbook = XLSX.utils.book_new();

  // 1. Income Statement Sheet
  const incData = financials.income_statement || financials.IncomeStatement || financials.incomeStatement || financials;
  const incRows = [
    { 'LINE ITEM': 'Revenue', 'VALUE': getMetricValue(incData, ['Revenue', 'revenue', 'total_revenue']) },
    { 'LINE ITEM': 'Total Operating Costs', 'VALUE': getMetricValue(incData, ['Total_Operating_Costs', 'operating_costs', 'costs']) },
    { 'LINE ITEM': 'EBITDA', 'VALUE': getMetricValue(incData, ['EBITDA', 'ebitda']) },
    { 'LINE ITEM': 'EBITDA Margin', 'VALUE': formatValue(getMetricValue(incData, ['EBITDA_Margin', 'ebitda_margin']), true) },
    { 'LINE ITEM': '--- PROFIT WATERFALL ---', 'VALUE': '' },
    { 'LINE ITEM': 'Depreciation', 'VALUE': getMetricValue(incData, ['Depreciation', 'depreciation']) },
    { 'LINE ITEM': 'EBIT', 'VALUE': getMetricValue(incData, ['EBIT', 'ebit']) },
    { 'LINE ITEM': 'Interest Expense', 'VALUE': getMetricValue(incData, ['Interest_Expense', 'interest_expense', 'finance_costs']) },
    { 'LINE ITEM': 'PBT', 'VALUE': getMetricValue(incData, ['PBT', 'pbt', 'profit_before_tax']) },
    { 'LINE ITEM': 'Tax', 'VALUE': getMetricValue(incData, ['Tax', 'tax', 'tax_expense']) },
    { 'LINE ITEM': 'PAT', 'VALUE': getMetricValue(incData, ['PAT', 'pat', 'profit_after_tax', 'net_profit']) },
    { 'LINE ITEM': 'PAT Margin', 'VALUE': formatValue(getMetricValue(incData, ['PAT_Margin', 'pat_margin', 'net_margin']), true) }
  ];
  const wsInc = XLSX.utils.json_to_sheet(incRows);
  XLSX.utils.book_append_sheet(workbook, wsInc, 'Income Statement');

  // 2. Balance Sheet
  const bsData = financials.balance_sheet || financials.BalanceSheet || financials.balanceSheet || financials;
  const bsRows = [
    { 'LINE ITEM': '--- ASSETS ---', 'VALUE': '' },
    { 'LINE ITEM': 'Gross Block', 'VALUE': getMetricValue(bsData, ['Gross_Block', 'gross_block']) },
    { 'LINE ITEM': 'Accumulated Depreciation', 'VALUE': getMetricValue(bsData, ['Accumulated_Depreciation', 'accumulated_depreciation']) },
    { 'LINE ITEM': 'Net Block (Fixed Assets)', 'VALUE': getMetricValue(bsData, ['Net_Block', 'net_block', 'fixed_assets']) },
    { 'LINE ITEM': 'CWIP', 'VALUE': getMetricValue(bsData, ['CWIP', 'cwip', 'capital_work_in_progress']) },
    { 'LINE ITEM': 'MAT Credit Asset', 'VALUE': getMetricValue(bsData, ['MAT_Credit_Asset', 'mat_credit_asset']) },
    { 'LINE ITEM': 'Cash & Equivalents', 'VALUE': getMetricValue(bsData, ['Cash_Equivalents', 'cash_equivalents', 'cash']) },
    { 'LINE ITEM': 'Total Assets', 'VALUE': getMetricValue(bsData, ['Total_Assets', 'total_assets']) },

    { 'LINE ITEM': '--- EQUITY & LIABILITIES ---', 'VALUE': '' },
    { 'LINE ITEM': 'Share Capital', 'VALUE': getMetricValue(bsData, ['Share_Capital', 'share_capital']) },
    { 'LINE ITEM': 'Retained Earnings', 'VALUE': getMetricValue(bsData, ['Retained_Earnings', 'retained_earnings']) },
    { 'LINE ITEM': 'Total Equity', 'VALUE': getMetricValue(bsData, ['Total_Equity', 'total_equity']) },
    { 'LINE ITEM': 'Long-Term Debt', 'VALUE': getMetricValue(bsData, ['Long_Term_Debt', 'long_term_debt']) },
    { 'LINE ITEM': 'Current Portion of Debt', 'VALUE': getMetricValue(bsData, ['Current_Portion_Debt', 'current_portion_debt']) },
    { 'LINE ITEM': 'Total Liabilities & Equity', 'VALUE': getMetricValue(bsData, ['Total_Liabilities_Equity', 'total_liabilities_equity']) }
  ];
  const wsBs = XLSX.utils.json_to_sheet(bsRows);
  XLSX.utils.book_append_sheet(workbook, wsBs, 'Balance Sheet');

  // 3. Cash Flow
  const cfData = financials.cash_flow || financials.CashFlow || financials.cashFlow || financials;
  const cfRows = [
    { 'LINE ITEM': '--- A – OPERATING ACTIVITIES ---', 'VALUE': '' },
    { 'LINE ITEM': 'EBITDA', 'VALUE': getMetricValue(cfData, ['EBITDA', 'ebitda']) },
    { 'LINE ITEM': '(Less) Tax Paid', 'VALUE': getMetricValue(cfData, ['Tax_Paid', 'tax_paid', 'tax']) },
    { 'LINE ITEM': 'Net CFO', 'VALUE': getMetricValue(cfData, ['Net_CFO', 'net_cfo', 'cfo']) },

    { 'LINE ITEM': '--- B – INVESTING ACTIVITIES ---', 'VALUE': '' },
    { 'LINE ITEM': 'CAPEX', 'VALUE': getMetricValue(cfData, ['CAPEX', 'capex']) },
    { 'LINE ITEM': 'Net CFI', 'VALUE': getMetricValue(cfData, ['Net_CFI', 'net_cfi', 'cfi']) },

    { 'LINE ITEM': '--- C – FINANCING ACTIVITIES ---', 'VALUE': '' },
    { 'LINE ITEM': 'Equity Injections', 'VALUE': getMetricValue(cfData, ['Equity_Injections', 'equity_injections', 'share_capital_raised']) },
    { 'LINE ITEM': 'Debt Drawdowns', 'VALUE': getMetricValue(cfData, ['Debt_Drawdowns', 'debt_drawdowns']) },
    { 'LINE ITEM': 'Interest Paid', 'VALUE': getMetricValue(cfData, ['Interest_Paid', 'interest_paid']) },
    { 'LINE ITEM': 'Principal Repayment', 'VALUE': getMetricValue(cfData, ['Principal_Repayment', 'principal_repayment']) },
    { 'LINE ITEM': 'Dividends Paid', 'VALUE': getMetricValue(cfData, ['Dividends_Paid', 'dividends_paid']) },
    { 'LINE ITEM': 'Net CFF', 'VALUE': getMetricValue(cfData, ['Net_CFF', 'net_cff', 'cff']) },

    { 'LINE ITEM': '--- D – CASH POSITION ---', 'VALUE': '' },
    { 'LINE ITEM': 'Net Change in Cash', 'VALUE': getMetricValue(cfData, ['Net_Change_Cash', 'net_change_cash']) },
    { 'LINE ITEM': 'Opening Cash', 'VALUE': getMetricValue(cfData, ['Opening_Cash', 'opening_cash']) },
    { 'LINE ITEM': 'Closing Cash', 'VALUE': getMetricValue(cfData, ['Closing_Cash', 'closing_cash']) }
  ];
  const wsCf = XLSX.utils.json_to_sheet(cfRows);
  XLSX.utils.book_append_sheet(workbook, wsCf, 'Cash Flow');

  // 4. Tax Schedule
  const taxData = financials.tax_schedule || financials.TaxSchedule || financials.taxSchedule || financials;
  const taxRows = [
    { 'LINE ITEM': '--- TAXABLE INCOME COMPUTATION ---', 'VALUE': '' },
    { 'LINE ITEM': 'Profit Before Tax (PBT)', 'VALUE': getMetricValue(taxData, ['pbt', 'PBT']) },
    { 'LINE ITEM': '(Less) Unabsorbed Depreciation S/O', 'VALUE': getMetricValue(taxData, ['unabsorbed_dep_so', 'unabsorbed_depreciation_so']) },
    { 'LINE ITEM': '(Less) Brought-Forward Business Loss', 'VALUE': getMetricValue(taxData, ['brought_forward_loss', 'brought_forward_business_loss']) },

    { 'LINE ITEM': '--- TAX CHARGE ---', 'VALUE': '' },
    { 'LINE ITEM': 'Normal Tax (net taxable × corp rate)', 'VALUE': getMetricValue(taxData, ['normal_tax', 'normal_tax_charge']) },
    { 'LINE ITEM': 'MAT (book profit × MAT rate)', 'VALUE': getMetricValue(taxData, ['mat_tax', 'mat']) },
    { 'LINE ITEM': 'Tax Payable (higher of above)', 'VALUE': getMetricValue(taxData, ['tax_payable', 'tax_payable_higher']) },
    { 'LINE ITEM': 'Tax Paid', 'VALUE': getMetricValue(taxData, ['tax_paid']) },

    { 'LINE ITEM': '--- LOSS CARRY-FORWARD POOLS (CLOSING BALANCE) ---', 'VALUE': '' },
    { 'LINE ITEM': 'Unabsorbed Depreciation Pool', 'VALUE': getMetricValue(taxData, ['unabsorbed_dep_pool', 'unabsorbed_depreciation_pool']) },
    { 'LINE ITEM': 'Business Loss Pool (8-yr limit)', 'VALUE': getMetricValue(taxData, ['business_loss_pool']) },

    { 'LINE ITEM': '--- MAT CREDIT MECHANISM ---', 'VALUE': '' },
    { 'LINE ITEM': 'MAT Credit Created this year', 'VALUE': getMetricValue(taxData, ['mat_credit_created']) },
    { 'LINE ITEM': 'MAT Credit Utilised this year', 'VALUE': getMetricValue(taxData, ['mat_credit_utilised']) },
    { 'LINE ITEM': 'MAT Credit Asset (closing)', 'VALUE': getMetricValue(taxData, ['mat_credit_asset_closing', 'mat_credit_asset']) },

    { 'LINE ITEM': '--- MAT YEAR FLAG ---', 'VALUE': '' },
    { 'LINE ITEM': 'MAT Year? (1 = yes)', 'VALUE': Number(getMetricValue(taxData, ['mat_year_flag', 'mat_flag'])) === 1 ? 'Yes' : 'No' }
  ];
  const wsTax = XLSX.utils.json_to_sheet(taxRows);
  XLSX.utils.book_append_sheet(workbook, wsTax, 'Tax Schedule');

  // Trigger file download
  const sanitizedName = (projectName || 'Financials').replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(workbook, `${sanitizedName}_Financial_Statements.xlsx`);
}
