/**
 * SBA 504 Loan Calculator - Financial Calculation Utilities
 *
 * This module contains all the core financial calculations for comparing
 * lease vs. buy scenarios using SBA 504 loan structures.
 */

export interface SBA504LoanStructure {
  purchasePrice: number;
  improvementCosts: number;
  softCostPercent: number; // Default 3%
  downPaymentPercent: number; // 10%, 15%, or 20%
  bankLoanRate: number; // Annual rate as decimal (e.g., 0.075 for 7.5%)
  bankLoanTermYears: number;
  cdcLoanRate: number; // Annual rate as decimal
  cdcLoanTermYears: number;
}

export interface LeaseScenario {
  monthlyRent: number;
  annualEscalation: number; // As decimal (e.g., 0.03 for 3%)
  termYears: number;
  nnnExpensesPerSF: number;
  squareFootage: number;
}

export interface OwnershipCosts {
  propertyTaxRate: number; // As decimal (e.g., 0.011 for 1.1%)
  annualMaintenanceRate: number; // As decimal (e.g., 0.005 for 0.5%)
  annualInsurance: number;
  appreciationRate: number; // As decimal (e.g., 0.03 for 3%)
  marginalTaxBracket: number; // As decimal (e.g., 0.32 for 32%)
}

export interface AmortizationEntry {
  year: number;
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

export interface AnnualSummary {
  year: number;
  // Lease metrics
  annualRent: number;
  cumulativeRent: number;
  // Ownership metrics
  bankPayment: number;
  cdcPayment: number;
  totalMortgagePayment: number;
  propertyTax: number;
  insurance: number;
  maintenance: number;
  totalOwnershipCost: number;
  cumulativeOwnershipCost: number;
  // Principal paydown
  bankPrincipalPaid: number;
  cdcPrincipalPaid: number;
  totalPrincipalPaid: number;
  cumulativePrincipalPaid: number;
  // Interest
  bankInterestPaid: number;
  cdcInterestPaid: number;
  totalInterestPaid: number;
  // Tax benefits
  mortgageInterestDeduction: number;
  propertyTaxDeduction: number;
  depreciationDeduction: number;
  totalTaxDeduction: number;
  taxBenefit: number; // Actual dollar savings
  cumulativeTaxBenefit: number;
  // Net costs
  netOwnershipCost: number; // After tax benefits
  cumulativeNetOwnershipCost: number;
  // Equity
  propertyValue: number;
  loanBalance: number;
  equityFromPrincipal: number;
  equityFromAppreciation: number;
  totalEquity: number;
}

/**
 * Calculate monthly payment using standard amortization formula
 * PMT = P * [r(1+r)^n] / [(1+r)^n - 1]
 */
export function calculateMonthlyPayment(
  principal: number,
  annualRate: number,
  termYears: number
): number {
  if (principal <= 0 || termYears <= 0) return 0;
  if (annualRate <= 0) return principal / (termYears * 12);

  const monthlyRate = annualRate / 12;
  const numPayments = termYears * 12;
  const factor = Math.pow(1 + monthlyRate, numPayments);

  return principal * (monthlyRate * factor) / (factor - 1);
}

/**
 * Generate full amortization schedule for a loan
 */
export function calculateAmortizationSchedule(
  principal: number,
  annualRate: number,
  termYears: number
): AmortizationEntry[] {
  const schedule: AmortizationEntry[] = [];
  const monthlyRate = annualRate / 12;
  const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termYears);

  let balance = principal;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;

  for (let month = 1; month <= termYears * 12; month++) {
    const interest = balance * monthlyRate;
    const principalPayment = monthlyPayment - interest;
    balance = Math.max(0, balance - principalPayment);

    cumulativePrincipal += principalPayment;
    cumulativeInterest += interest;

    schedule.push({
      year: Math.ceil(month / 12),
      month,
      payment: monthlyPayment,
      principal: principalPayment,
      interest,
      balance,
      cumulativePrincipal,
      cumulativeInterest,
    });
  }

  return schedule;
}

/**
 * Calculate cumulative lease cost over time with annual escalation
 */
export function calculateCumulativeLeaseCost(
  monthlyRent: number,
  annualEscalation: number,
  years: number
): number[] {
  const cumulativeCosts: number[] = [];
  let cumulative = 0;

  for (let year = 1; year <= years; year++) {
    const escalationFactor = Math.pow(1 + annualEscalation, year - 1);
    const annualRent = monthlyRent * 12 * escalationFactor;
    cumulative += annualRent;
    cumulativeCosts.push(cumulative);
  }

  return cumulativeCosts;
}

/**
 * Calculate annual rent for a specific year
 */
export function calculateAnnualRent(
  monthlyRent: number,
  annualEscalation: number,
  year: number
): number {
  const escalationFactor = Math.pow(1 + annualEscalation, year - 1);
  return monthlyRent * 12 * escalationFactor;
}

/**
 * Calculate tax benefits from ownership
 * Includes mortgage interest, property tax, and depreciation deductions
 */
export function calculateTaxBenefits(
  mortgageInterest: number,
  propertyTax: number,
  depreciation: number,
  taxBracket: number
): number {
  // Note: Property tax deduction is subject to $10,000 SALT cap
  // For commercial properties, this typically isn't a limitation
  // but we'll note it in the UI
  const totalDeductions = mortgageInterest + propertyTax + depreciation;
  return totalDeductions * taxBracket;
}

/**
 * Calculate annual depreciation for commercial property
 * Commercial buildings depreciate over 39 years (straight-line)
 * Only building value depreciates, not land (assume 80% building, 20% land)
 */
export function calculateAnnualDepreciation(
  purchasePrice: number,
  buildingPercentage: number = 0.8
): number {
  const buildingValue = purchasePrice * buildingPercentage;
  return buildingValue / 39;
}

/**
 * Calculate SBA 504 loan structure amounts
 */
export function calculateSBA504LoanAmounts(loan: SBA504LoanStructure) {
  const softCosts = loan.purchasePrice * loan.softCostPercent;
  const totalProjectCost = loan.purchasePrice + loan.improvementCosts + softCosts;

  const downPayment = totalProjectCost * loan.downPaymentPercent;
  const bankLoanAmount = totalProjectCost * 0.5; // Always 50% for bank
  const cdcLoanAmount = totalProjectCost * (1 - loan.downPaymentPercent - 0.5); // Remainder after down payment and bank

  return {
    purchasePrice: loan.purchasePrice,
    improvementCosts: loan.improvementCosts,
    softCosts,
    totalProjectCost,
    downPayment,
    bankLoanAmount,
    cdcLoanAmount,
  };
}

/**
 * Generate comprehensive annual summary comparing lease vs. own
 */
export function generateAnnualAnalysis(
  loan: SBA504LoanStructure,
  lease: LeaseScenario,
  ownership: OwnershipCosts,
  analysisYears: number = 25
): AnnualSummary[] {
  const loanAmounts = calculateSBA504LoanAmounts(loan);

  // Generate amortization schedules for both loans
  const bankSchedule = calculateAmortizationSchedule(
    loanAmounts.bankLoanAmount,
    loan.bankLoanRate,
    loan.bankLoanTermYears
  );

  const cdcSchedule = calculateAmortizationSchedule(
    loanAmounts.cdcLoanAmount,
    loan.cdcLoanRate,
    loan.cdcLoanTermYears
  );

  // Group by year
  const bankByYear = groupAmortizationByYear(bankSchedule);
  const cdcByYear = groupAmortizationByYear(cdcSchedule);

  const annualDepreciation = calculateAnnualDepreciation(loan.purchasePrice);

  const summaries: AnnualSummary[] = [];
  let cumulativeRent = 0;
  let cumulativeOwnershipCost = 0;
  let cumulativePrincipalPaid = 0;
  let cumulativeTaxBenefit = 0;
  let cumulativeNetOwnershipCost = 0;

  for (let year = 1; year <= analysisYears; year++) {
    // Lease calculations
    const annualRent = calculateAnnualRent(lease.monthlyRent, lease.annualEscalation, year);
    cumulativeRent += annualRent;

    // Property value with appreciation
    const propertyValue = loan.purchasePrice * Math.pow(1 + ownership.appreciationRate, year);

    // Ownership costs
    const propertyTax = propertyValue * ownership.propertyTaxRate;
    const insurance = ownership.annualInsurance;
    const maintenance = propertyValue * ownership.annualMaintenanceRate;

    // Mortgage payments and principal/interest breakdown
    const bankYear = bankByYear.get(year);
    const cdcYear = cdcByYear.get(year);

    const bankPayment = bankYear ? bankYear.totalPayments : 0;
    const cdcPayment = cdcYear ? cdcYear.totalPayments : 0;
    const totalMortgagePayment = bankPayment + cdcPayment;

    const bankPrincipalPaid = bankYear ? bankYear.totalPrincipal : 0;
    const cdcPrincipalPaid = cdcYear ? cdcYear.totalPrincipal : 0;
    const totalPrincipalPaid = bankPrincipalPaid + cdcPrincipalPaid;
    cumulativePrincipalPaid += totalPrincipalPaid;

    const bankInterestPaid = bankYear ? bankYear.totalInterest : 0;
    const cdcInterestPaid = cdcYear ? cdcYear.totalInterest : 0;
    const totalInterestPaid = bankInterestPaid + cdcInterestPaid;

    // Total ownership costs
    const totalOwnershipCost = totalMortgagePayment + propertyTax + insurance + maintenance;
    cumulativeOwnershipCost += totalOwnershipCost;

    // Tax benefits (depreciation continues for 39 years)
    const mortgageInterestDeduction = totalInterestPaid;
    const propertyTaxDeduction = propertyTax;
    const depreciationDeduction = year <= 39 ? annualDepreciation : 0;
    const totalTaxDeduction = mortgageInterestDeduction + propertyTaxDeduction + depreciationDeduction;
    const taxBenefit = totalTaxDeduction * ownership.marginalTaxBracket;
    cumulativeTaxBenefit += taxBenefit;

    // Net ownership cost
    const netOwnershipCost = totalOwnershipCost - taxBenefit;
    cumulativeNetOwnershipCost += netOwnershipCost;

    // Loan balances
    const bankBalance = bankYear ? bankYear.endingBalance : 0;
    const cdcBalance = cdcYear ? cdcYear.endingBalance : 0;
    const loanBalance = bankBalance + cdcBalance;

    // Equity calculations
    const equityFromPrincipal = cumulativePrincipalPaid + loanAmounts.downPayment;
    const equityFromAppreciation = propertyValue - loan.purchasePrice;
    const totalEquity = propertyValue - loanBalance;

    summaries.push({
      year,
      annualRent,
      cumulativeRent,
      bankPayment,
      cdcPayment,
      totalMortgagePayment,
      propertyTax,
      insurance,
      maintenance,
      totalOwnershipCost,
      cumulativeOwnershipCost,
      bankPrincipalPaid,
      cdcPrincipalPaid,
      totalPrincipalPaid,
      cumulativePrincipalPaid,
      bankInterestPaid,
      cdcInterestPaid,
      totalInterestPaid,
      mortgageInterestDeduction,
      propertyTaxDeduction,
      depreciationDeduction,
      totalTaxDeduction,
      taxBenefit,
      cumulativeTaxBenefit,
      netOwnershipCost,
      cumulativeNetOwnershipCost,
      propertyValue,
      loanBalance,
      equityFromPrincipal,
      equityFromAppreciation,
      totalEquity,
    });
  }

  return summaries;
}

/**
 * Helper to group amortization entries by year
 */
function groupAmortizationByYear(schedule: AmortizationEntry[]): Map<number, {
  totalPayments: number;
  totalPrincipal: number;
  totalInterest: number;
  endingBalance: number;
}> {
  const byYear = new Map<number, {
    totalPayments: number;
    totalPrincipal: number;
    totalInterest: number;
    endingBalance: number;
  }>();

  for (const entry of schedule) {
    const existing = byYear.get(entry.year);
    if (existing) {
      existing.totalPayments += entry.payment;
      existing.totalPrincipal += entry.principal;
      existing.totalInterest += entry.interest;
      existing.endingBalance = entry.balance;
    } else {
      byYear.set(entry.year, {
        totalPayments: entry.payment,
        totalPrincipal: entry.principal,
        totalInterest: entry.interest,
        endingBalance: entry.balance,
      });
    }
  }

  return byYear;
}

/**
 * Find the breakeven year where ownership becomes cheaper than leasing
 */
export function findBreakevenYear(summaries: AnnualSummary[]): number | null {
  for (const summary of summaries) {
    if (summary.cumulativeNetOwnershipCost < summary.cumulativeRent) {
      return summary.year;
    }
  }
  return null;
}

/**
 * Format currency for display
 */
export function formatCurrency(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format percentage for display
 */
export function formatPercent(value: number, decimals: number = 1): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format large numbers with abbreviations
 */
export function formatCompactCurrency(value: number): string {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return formatCurrency(value);
}
