import React from 'react';
import { formatValue, getMetricValue } from '../lib/financialMapping';

export default function FinancialTable({ type, data }) {
  if (!data) {
    return <div style={{ padding: '24px', color: '#64748b' }}>No financial data available.</div>;
  }

  // Canonical pipeline output is a complete parameter map.  Legacy sectional
  // payloads remain accepted for projects calculated by prior releases.
  const canonical = data.parameters || data;

  // Income Statement
  if (type === 'income_statement') {
    const inc = canonical;

    const rows = [
      {
        label: 'Revenue',
        value: getMetricValue(inc, ['Revenue', 'revenue', 'total_revenue']),
        isTotal: true
      },
      {
        label: 'Total Operating Costs',
        value: getMetricValue(inc, ['Total_Operating_Costs', 'operating_costs', 'costs'])
      },
      {
        label: 'EBITDA',
        value: getMetricValue(inc, ['EBITDA', 'ebitda']),
        isTotal: true,
        isKey: true
      },
      {
        label: 'EBITDA Margin',
        value: getMetricValue(inc, ['EBITDA_Margin', 'ebitda_margin']),
        isPercent: true
      },
      {
        label: 'PROFIT WATERFALL',
        isSection: true
      },
      {
        label: 'Depreciation',
        value: getMetricValue(inc, ['Depreciation', 'depreciation'])
      },
      {
        label: 'EBIT',
        value: getMetricValue(inc, ['EBIT', 'ebit']),
        isTotal: true
      },
      {
        label: 'Interest Expense',
        value: getMetricValue(inc, ['Interest_Expense', 'interest_expense', 'finance_costs'])
      },
      {
        label: 'PBT',
        value: getMetricValue(inc, ['PBT', 'pbt', 'profit_before_tax']),
        isTotal: true
      },
      {
        label: 'Tax',
        value: getMetricValue(inc, ['Tax', 'tax', 'tax_expense'])
      },
      {
        label: 'PAT',
        value: getMetricValue(inc, ['PAT', 'pat', 'profit_after_tax', 'net_profit']),
        isTotal: true,
        isKey: true
      },
      {
        label: 'PAT Margin',
        value: getMetricValue(inc, ['PAT_Margin', 'pat_margin', 'net_margin']),
        isPercent: true
      }
    ];

    return renderTable(rows);
  }

  // Balance Sheet
  if (type === 'balance_sheet') {
    const bs = canonical;

    const rows = [
      { label: 'ASSETS', isSection: true },
      { label: 'Gross Block', value: getMetricValue(bs, ['Gross_Block', 'gross_block']) },
      { label: 'Accumulated Depreciation', value: getMetricValue(bs, ['Accumulated_Depreciation', 'accumulated_depreciation']) },
      { label: 'Net Block (Fixed Assets)', value: getMetricValue(bs, ['Net_Block', 'net_block', 'fixed_assets', 'Net_Block_Fixed_Assets', 'net_block_fixed_assets']), isTotal: true },
      { label: 'CWIP', value: getMetricValue(bs, ['CWIP', 'cwip', 'capital_work_in_progress']) },
      { label: 'MAT Credit Asset', value: getMetricValue(bs, ['MAT_Credit_Asset', 'mat_credit_asset']) },
      { label: 'Cash & Equivalents', value: getMetricValue(bs, ['Cash_Equivalents', 'cash_equivalents', 'cash', 'Closing_Cash', 'closing_cash']) },
      { label: 'Total Assets', value: getMetricValue(bs, ['Total_Assets', 'total_assets']), isTotal: true, isKey: true },

      { label: 'EQUITY & LIABILITIES', isSection: true },
      { label: 'Share Capital', value: getMetricValue(bs, ['Share_Capital', 'share_capital']) },
      { label: 'Retained Earnings', value: getMetricValue(bs, ['Retained_Earnings', 'retained_earnings']) },
      { label: 'Total Equity', value: getMetricValue(bs, ['Total_Equity', 'total_equity']), isTotal: true },
      { label: 'Long-Term Debt', value: getMetricValue(bs, ['Long_Term_Debt', 'long_term_debt']) },
      { label: 'Current Portion of Debt', value: getMetricValue(bs, ['Current_Portion_Debt', 'current_portion_debt', 'Current_Portion_of_Debt', 'current_portion_of_debt']) },
      { label: 'Total Liabilities & Equity', value: getMetricValue(bs, ['Total_Liabilities_Equity', 'total_liabilities_equity']), isTotal: true, isKey: true }
    ];

    return renderTable(rows);
  }

  // Cash Flow
  if (type === 'cash_flow') {
    const cf = canonical;

    const rows = [
      { label: 'A – OPERATING ACTIVITIES', isSection: true },
      { label: 'EBITDA', value: getMetricValue(cf, ['EBITDA', 'ebitda']) },
      { label: '(Less) Tax Paid', value: getMetricValue(cf, ['Tax_Paid', 'tax_paid', 'tax', 'Tax_Payable']) },
      { label: 'Net CFO', value: getMetricValue(cf, ['Net_CFO', 'net_cfo', 'cfo']), isTotal: true, isKey: true },

      { label: 'B – INVESTING ACTIVITIES', isSection: true },
      { label: 'CAPEX', value: getMetricValue(cf, ['CAPEX', 'capex']) },
      { label: 'Net CFI', value: getMetricValue(cf, ['Net_CFI', 'net_cfi', 'cfi']), isTotal: true, isKey: true },

      { label: 'C – FINANCING ACTIVITIES', isSection: true },
      { label: 'Equity Injections', value: getMetricValue(cf, ['Equity_Injections', 'equity_injections', 'share_capital_raised', 'Equity_Injection', 'equity_injection']) },
      { label: 'Debt Drawdowns', value: getMetricValue(cf, ['Debt_Drawdowns', 'debt_drawdowns', 'Debt_Drawdown', 'debt_drawdown']) },
      { label: 'Interest Paid', value: getMetricValue(cf, ['Interest_Paid', 'interest_paid', 'Interest_Expense', 'interest_expense']) },
      { label: 'Principal Repayment', value: getMetricValue(cf, ['Principal_Repayment', 'principal_repayment']) },
      { label: 'Dividends Paid', value: getMetricValue(cf, ['Dividends_Paid', 'dividends_paid']) },
      { label: 'Net CFF', value: getMetricValue(cf, ['Net_CFF', 'net_cff', 'cff']), isTotal: true, isKey: true },

      { label: 'D – CASH POSITION', isSection: true },
      { label: 'Net Change in Cash', value: getMetricValue(cf, ['Net_Change_Cash', 'net_change_cash', 'Net_Change_in_Cash', 'net_change_in_cash']) },
      { label: 'Opening Cash', value: getMetricValue(cf, ['Opening_Cash', 'opening_cash']) },
      { label: 'Closing Cash', value: getMetricValue(cf, ['Closing_Cash', 'closing_cash', 'Cash_Equivalents']) },
      { label: 'Cash Equivalents', value: getMetricValue(cf, ['Cash_Equivalents', 'cash_equivalents']) }
    ];

    return renderTable(rows);
  }

  // Tax Schedule
  if (type === 'tax_schedule') {
    const tax = canonical;

    const rows = [
      { label: 'TAXABLE INCOME COMPUTATION', isSection: true },
      { label: 'Profit Before Tax (PBT)', value: getMetricValue(tax, ['pbt', 'PBT']), isTotal: true },
      { label: '(Less) Unabsorbed Depreciation S/O', value: getMetricValue(tax, ['unabsorbed_dep_so', 'unabsorbed_depreciation_so', 'Unabsorbed_Depreciation_BF', 'unabsorbed_depreciation_bf']) },
      { label: '(Less) Brought-Forward Business Loss', value: getMetricValue(tax, ['brought_forward_loss', 'brought_forward_business_loss', 'Brought_Forward_Business_Loss']) },

      { label: 'TAX CHARGE', isSection: true },
      { label: 'Normal Tax (net taxable × corp rate)', value: getMetricValue(tax, ['normal_tax', 'normal_tax_charge', 'Normal_Tax']) },
      { label: 'MAT (book profit × MAT rate)', value: getMetricValue(tax, ['mat_tax', 'mat', 'MAT']) },
      { label: 'Tax Payable (higher of above)', value: getMetricValue(tax, ['tax_payable', 'tax_payable_higher', 'Tax_Payable']), isTotal: true, isKey: true },
      { label: 'Tax Paid', value: getMetricValue(tax, ['tax_paid', 'Tax_Paid']) },

      { label: 'LOSS CARRY-FORWARD POOLS (CLOSING BALANCE)', isSection: true },
      { label: 'Unabsorbed Depreciation Pool', value: getMetricValue(tax, ['unabsorbed_dep_pool', 'unabsorbed_depreciation_pool', 'Unabsorbed_Depreciation_Pool']) },
      { label: 'Business Loss Pool (8-yr limit)', value: getMetricValue(tax, ['business_loss_pool', 'Business_Loss_Pool']) },

      { label: 'MAT CREDIT MECHANISM', isSection: true },
      { label: 'MAT Credit Created this year', value: getMetricValue(tax, ['mat_credit_created', 'MAT_Credit_Created']) },
      { label: 'MAT Credit Utilised this year', value: getMetricValue(tax, ['mat_credit_utilised', 'MAT_Credit_Utilised']) },
      { label: 'MAT Credit Asset (closing)', value: getMetricValue(tax, ['mat_credit_asset_closing', 'mat_credit_asset', 'MAT_Credit_Asset_Closing', 'MAT_Credit_Asset']), isTotal: true },

      { label: 'MAT YEAR FLAG', isSection: true },
      {
        label: 'MAT Year? (1 = yes, 0 = no)',
        value: getMetricValue(tax, ['mat_year_flag', 'mat_flag', 'MAT_Year_Flag']),
        isFlag: true
      }
    ];

    return renderTable(rows);
  }

  return <div style={{ padding: '24px' }}>Invalid statement type.</div>;
}

function renderTable(rows) {
  return (
    <div className="table-wrapper">
      <table className="financial-table">
        <thead>
          <tr>
            <th className="col-line-item">LINE ITEM</th>
            <th style={{ textAlign: 'right', paddingRight: '24px', width: '220px' }}>VALUE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            if (row.isSection) {
              return (
                <tr key={idx} className="section-header-row">
                  <td colSpan={2}>{row.label}</td>
                </tr>
              );
            }

            let trClass = '';
            if (row.isKey) {
              trClass = 'key-metric-row';
            } else if (row.isTotal) {
              trClass = 'total-row';
            }

            let formatted = formatValue(row.value, row.isPercent);
            if (row.isFlag) {
              formatted = Number(row.value) === 1 || row.value === true ? '1' : '0';
            }

            return (
              <tr key={idx} className={trClass}>
                <td className="col-line-item">{row.label}</td>
                <td className="col-num">
                  <span className={Number(row.value) < 0 ? 'neg-val' : ''}>
                    {formatted}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
