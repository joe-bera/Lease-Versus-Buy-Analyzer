import { useState, useMemo, useCallback } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  Building2,
  Calculator,
  TrendingUp,
  DollarSign,
  FileText,
  RotateCcw,
  Info,
  ChevronDown,
} from 'lucide-react';
import {
  generateAnnualAnalysis,
  calculateSBA504LoanAmounts,
  calculateMonthlyPayment,
  findBreakevenYear,
  formatCurrency,
  formatCompactCurrency,
  type SBA504LoanStructure,
  type LeaseScenario,
  type OwnershipCosts,
} from '../lib/calculations';

// =============================================================================
// TYPES
// =============================================================================

interface CalculatorInputs {
  // Property Details
  propertyAddress: string;
  purchasePrice: number;
  improvementCosts: number;
  squareFootage: number;

  // Lease Scenario
  monthlyRent: number;
  annualRentEscalation: number;
  leaseTermYears: number;
  nnnExpensesPerSF: number;

  // Purchase Scenario (SBA 504)
  downPaymentPercent: number;
  bankLoanRate: number;
  bankLoanTermYears: number;
  cdcLoanRate: number;
  cdcLoanTermYears: number;

  // Ownership Costs
  propertyTaxRate: number;
  maintenanceRate: number;
  annualInsurance: number;
  appreciationRate: number;
  marginalTaxBracket: number;
}

// =============================================================================
// DEFAULT VALUES
// =============================================================================

const DEFAULT_INPUTS: CalculatorInputs = {
  propertyAddress: '',
  purchasePrice: 1500000,
  improvementCosts: 100000,
  squareFootage: 5000,

  monthlyRent: 12000,
  annualRentEscalation: 3,
  leaseTermYears: 20,
  nnnExpensesPerSF: 3.5,

  downPaymentPercent: 10,
  bankLoanRate: 7.5,
  bankLoanTermYears: 10,
  cdcLoanRate: 6.5,
  cdcLoanTermYears: 20,

  propertyTaxRate: 1.1,
  maintenanceRate: 0.5,
  annualInsurance: 8000,
  appreciationRate: 3,
  marginalTaxBracket: 32,
};

// =============================================================================
// CHART COLORS
// =============================================================================

const COLORS = {
  loss: '#EF4444',
  lossLight: '#FEE2E2',
  growth: '#10B981',
  growthSecondary: '#22C55E',
  growthLight: '#D1FAE5',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  navy: '#1E3A5A',
  gray: '#64748B',
  grayLight: '#E2E8F0',
};

const PIE_COLORS = ['#1E3A5A', '#3B82F6', '#64748B', '#94A3B8', '#CBD5E1'];

// =============================================================================
// CUSTOM INPUT COMPONENTS
// =============================================================================

interface InputFieldProps {
  label: string;
  value: number | string;
  onChange: (value: number | string) => void;
  type?: 'currency' | 'percent' | 'number' | 'text';
  min?: number;
  max?: number;
  step?: number;
  tooltip?: string;
}

function InputField({
  label,
  value,
  onChange,
  type = 'number',
  min,
  max,
  step = 1,
  tooltip,
}: InputFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (type === 'text') {
      onChange(e.target.value);
    } else {
      const numValue = parseFloat(e.target.value) || 0;
      onChange(numValue);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
        {label}
        {tooltip && (
          <span className="group relative">
            <Info className="h-3.5 w-3.5 text-slate-400 cursor-help" />
            <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-2 py-1 text-xs text-white bg-slate-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              {tooltip}
            </span>
          </span>
        )}
      </label>
      <div className="relative">
        {type === 'currency' && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
        )}
        <input
          type={type === 'text' ? 'text' : 'number'}
          value={value}
          onChange={handleChange}
          min={min}
          max={max}
          step={step}
          className={`
            w-full px-3 py-2 text-sm border border-slate-200 rounded-md
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            ${type === 'currency' ? 'pl-7' : ''}
            ${type === 'percent' ? 'pr-7' : ''}
          `}
        />
        {type === 'percent' && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">%</span>
        )}
      </div>
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  options: { value: number; label: string }[];
  tooltip?: string;
}

function SelectField({ label, value, onChange, options, tooltip }: SelectFieldProps) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
        {label}
        {tooltip && (
          <span className="group relative">
            <Info className="h-3.5 w-3.5 text-slate-400 cursor-help" />
            <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-2 py-1 text-xs text-white bg-slate-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              {tooltip}
            </span>
          </span>
        )}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-8"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
      </div>
    </div>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

function SliderField({ label, value, onChange, min, max, step = 1, unit = '' }: SliderFieldProps) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-sm font-medium text-slate-700">{label}</label>
        <span className="text-sm font-semibold text-slate-900">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        min={min}
        max={max}
        step={step}
        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
      <div className="flex justify-between text-xs text-slate-400">
        <span>
          {min}
          {unit}
        </span>
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// METRIC CARD COMPONENT
// =============================================================================

interface MetricCardProps {
  label: string;
  value: string;
  subValue?: string;
  trend?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
}

function MetricCard({ label, value, subValue, trend = 'neutral', icon }: MetricCardProps) {
  const trendColors = {
    positive: 'text-emerald-600',
    negative: 'text-red-500',
    neutral: 'text-blue-600',
  };

  return (
    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div className={`text-2xl font-bold font-mono ${trendColors[trend]}`}>{value}</div>
      {subValue && <div className="text-xs text-slate-500 mt-1">{subValue}</div>}
    </div>
  );
}

// =============================================================================
// SECTION CARD COMPONENT
// =============================================================================

interface SectionCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  collapsible?: boolean;
}

function SectionCard({ title, icon, children, collapsible = false }: SectionCardProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
      <div
        className={`flex items-center gap-2 px-4 py-3 border-b border-slate-100 ${collapsible ? 'cursor-pointer hover:bg-slate-50' : ''}`}
        onClick={() => collapsible && setIsOpen(!isOpen)}
      >
        <span className="text-slate-600">{icon}</span>
        <h3 className="text-sm font-semibold text-slate-800 tracking-tight">{title}</h3>
        {collapsible && (
          <ChevronDown
            className={`ml-auto h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        )}
      </div>
      {isOpen && <div className="p-4 space-y-4">{children}</div>}
    </div>
  );
}

// =============================================================================
// CUSTOM TOOLTIP FOR CHARTS
// =============================================================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey: string;
  }>;
  label?: string;
}

function CustomChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-slate-700 mb-2">Year {label}</p>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-slate-600">{entry.name}:</span>
          <span className="font-mono font-semibold">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// MAIN CALCULATOR COMPONENT
// =============================================================================

export default function SBA504Calculator() {
  // State for all inputs
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);

  // Update a single input field
  const updateInput = useCallback(<K extends keyof CalculatorInputs>(
    key: K,
    value: CalculatorInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Reset to defaults
  const resetToDefaults = useCallback(() => {
    setInputs(DEFAULT_INPUTS);
  }, []);

  // Memoized calculations
  const analysis = useMemo(() => {
    const loanStructure: SBA504LoanStructure = {
      purchasePrice: inputs.purchasePrice,
      improvementCosts: inputs.improvementCosts,
      softCostPercent: 0.03,
      downPaymentPercent: inputs.downPaymentPercent / 100,
      bankLoanRate: inputs.bankLoanRate / 100,
      bankLoanTermYears: inputs.bankLoanTermYears,
      cdcLoanRate: inputs.cdcLoanRate / 100,
      cdcLoanTermYears: inputs.cdcLoanTermYears,
    };

    const leaseScenario: LeaseScenario = {
      monthlyRent: inputs.monthlyRent,
      annualEscalation: inputs.annualRentEscalation / 100,
      termYears: inputs.leaseTermYears,
      nnnExpensesPerSF: inputs.nnnExpensesPerSF,
      squareFootage: inputs.squareFootage,
    };

    const ownershipCosts: OwnershipCosts = {
      propertyTaxRate: inputs.propertyTaxRate / 100,
      annualMaintenanceRate: inputs.maintenanceRate / 100,
      annualInsurance: inputs.annualInsurance,
      appreciationRate: inputs.appreciationRate / 100,
      marginalTaxBracket: inputs.marginalTaxBracket / 100,
    };

    const loanAmounts = calculateSBA504LoanAmounts(loanStructure);
    const annualSummaries = generateAnnualAnalysis(
      loanStructure,
      leaseScenario,
      ownershipCosts,
      25
    );
    const breakevenYear = findBreakevenYear(annualSummaries);

    // Calculate monthly payments
    const bankMonthlyPayment = calculateMonthlyPayment(
      loanAmounts.bankLoanAmount,
      inputs.bankLoanRate / 100,
      inputs.bankLoanTermYears
    );
    const cdcMonthlyPayment = calculateMonthlyPayment(
      loanAmounts.cdcLoanAmount,
      inputs.cdcLoanRate / 100,
      inputs.cdcLoanTermYears
    );
    const totalMonthlyPayment = bankMonthlyPayment + cdcMonthlyPayment;

    // Monthly ownership costs breakdown
    const monthlyPropertyTax = (inputs.purchasePrice * (inputs.propertyTaxRate / 100)) / 12;
    const monthlyInsurance = inputs.annualInsurance / 12;
    const monthlyMaintenance = (inputs.purchasePrice * (inputs.maintenanceRate / 100)) / 12;

    // Effective monthly cost (first year)
    const firstYearSummary = annualSummaries[0];
    const monthlyTaxBenefit = firstYearSummary ? firstYearSummary.taxBenefit / 12 : 0;
    const effectiveMonthlyCost =
      totalMonthlyPayment + monthlyPropertyTax + monthlyInsurance + monthlyMaintenance - monthlyTaxBenefit;

    // 20-year metrics
    const year20Summary = annualSummaries[19];
    const twentyYearEquity = year20Summary ? year20Summary.totalEquity : 0;
    const twentyYearLeaseCost = year20Summary ? year20Summary.cumulativeRent : 0;

    return {
      loanAmounts,
      annualSummaries,
      breakevenYear,
      bankMonthlyPayment,
      cdcMonthlyPayment,
      totalMonthlyPayment,
      monthlyPropertyTax,
      monthlyInsurance,
      monthlyMaintenance,
      monthlyTaxBenefit,
      effectiveMonthlyCost,
      twentyYearEquity,
      twentyYearLeaseCost,
    };
  }, [inputs]);

  // Chart data preparation
  const crossoverChartData = useMemo(() => {
    return analysis.annualSummaries.slice(0, inputs.leaseTermYears).map((summary) => ({
      year: summary.year,
      leaseCost: summary.cumulativeRent,
      ownershipCost: summary.cumulativeNetOwnershipCost,
    }));
  }, [analysis.annualSummaries, inputs.leaseTermYears]);

  const equityChartData = useMemo(() => {
    const years = [5, 10, 15, 20];
    return years.map((year) => {
      const summary = analysis.annualSummaries[year - 1];
      return {
        year: `Year ${year}`,
        principalEquity: summary ? summary.equityFromPrincipal : 0,
        appreciationEquity: summary ? summary.equityFromAppreciation : 0,
        totalEquity: summary ? summary.totalEquity : 0,
        leaseWealth: 0,
      };
    });
  }, [analysis.annualSummaries]);

  const paymentBreakdownData = useMemo(() => {
    return [
      { name: 'Bank Loan', value: analysis.bankMonthlyPayment },
      { name: 'CDC Loan', value: analysis.cdcMonthlyPayment },
      { name: 'Property Tax', value: analysis.monthlyPropertyTax },
      { name: 'Insurance', value: analysis.monthlyInsurance },
      { name: 'Maintenance', value: analysis.monthlyMaintenance },
    ];
  }, [analysis]);

  // PDF Export handler
  const handleExportPDF = useCallback(() => {
    window.print();
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-slate-900 text-white py-4 px-6 no-print">
        <div className="max-w-[1800px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="h-7 w-7 text-blue-400" />
            <div>
              <h1 className="text-lg font-bold tracking-tight">SBA 504 Lease vs. Own Calculator</h1>
              <p className="text-xs text-slate-400">Commercial Property Investment Analysis</p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Powered by Apex Real Estate Services
          </div>
        </div>
      </header>

      {/* Main Content - Split Screen */}
      <div className="max-w-[1800px] mx-auto flex flex-col lg:flex-row">
        {/* Left Panel - Inputs (40% width on large screens) */}
        <div className="w-full lg:w-[40%] p-4 lg:p-6 border-r border-slate-200 overflow-y-auto lg:max-h-[calc(100vh-64px)] no-print">
          <div className="space-y-4">
            {/* Property Details */}
            <SectionCard
              title="Property Details"
              icon={<Building2 className="h-4 w-4" />}
            >
              <InputField
                label="Property Address"
                value={inputs.propertyAddress}
                onChange={(v) => updateInput('propertyAddress', v as string)}
                type="text"
                tooltip="Optional - for PDF export"
              />
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Purchase Price"
                  value={inputs.purchasePrice}
                  onChange={(v) => updateInput('purchasePrice', v as number)}
                  type="currency"
                  min={0}
                  step={10000}
                />
                <InputField
                  label="Improvement Costs"
                  value={inputs.improvementCosts}
                  onChange={(v) => updateInput('improvementCosts', v as number)}
                  type="currency"
                  min={0}
                  step={5000}
                  tooltip="Buildout and renovation"
                />
              </div>
              <InputField
                label="Square Footage"
                value={inputs.squareFootage}
                onChange={(v) => updateInput('squareFootage', v as number)}
                type="number"
                min={100}
                step={100}
              />

              {/* Loan Structure Summary */}
              <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-xs font-semibold text-blue-800 mb-2">SBA 504 Loan Structure</p>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Project Cost:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {formatCurrency(analysis.loanAmounts.totalProjectCost)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Bank Loan (50%):</span>
                    <span className="font-mono text-slate-700">
                      {formatCurrency(analysis.loanAmounts.bankLoanAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">CDC/SBA Loan ({100 - inputs.downPaymentPercent - 50}%):</span>
                    <span className="font-mono text-slate-700">
                      {formatCurrency(analysis.loanAmounts.cdcLoanAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Down Payment ({inputs.downPaymentPercent}%):</span>
                    <span className="font-mono text-slate-700">
                      {formatCurrency(analysis.loanAmounts.downPayment)}
                    </span>
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Lease Scenario */}
            <SectionCard
              title="Lease Scenario"
              icon={<FileText className="h-4 w-4" />}
            >
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Monthly Rent"
                  value={inputs.monthlyRent}
                  onChange={(v) => updateInput('monthlyRent', v as number)}
                  type="currency"
                  min={0}
                  step={500}
                />
                <InputField
                  label="Annual Escalation"
                  value={inputs.annualRentEscalation}
                  onChange={(v) => updateInput('annualRentEscalation', v as number)}
                  type="percent"
                  min={0}
                  max={10}
                  step={0.5}
                />
              </div>
              <SliderField
                label="Comparison Period"
                value={inputs.leaseTermYears}
                onChange={(v) => updateInput('leaseTermYears', v)}
                min={5}
                max={25}
                unit=" years"
              />
              <InputField
                label="NNN Expenses"
                value={inputs.nnnExpensesPerSF}
                onChange={(v) => updateInput('nnnExpensesPerSF', v as number)}
                type="number"
                min={0}
                step={0.25}
                tooltip="$/SF/year - Owner pays either way"
              />
            </SectionCard>

            {/* Purchase Scenario */}
            <SectionCard
              title="Purchase Scenario (SBA 504)"
              icon={<Calculator className="h-4 w-4" />}
            >
              <SelectField
                label="Down Payment"
                value={inputs.downPaymentPercent}
                onChange={(v) => updateInput('downPaymentPercent', v)}
                options={[
                  { value: 10, label: '10% - Standard' },
                  { value: 15, label: '15% - Startup/Special Use' },
                  { value: 20, label: '20% - Higher Equity' },
                ]}
                tooltip="10% standard, 15% for startups"
              />
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Bank Loan Rate"
                  value={inputs.bankLoanRate}
                  onChange={(v) => updateInput('bankLoanRate', v as number)}
                  type="percent"
                  min={3}
                  max={12}
                  step={0.125}
                />
                <SelectField
                  label="Bank Loan Term"
                  value={inputs.bankLoanTermYears}
                  onChange={(v) => updateInput('bankLoanTermYears', v)}
                  options={[
                    { value: 10, label: '10 years' },
                    { value: 15, label: '15 years' },
                    { value: 20, label: '20 years' },
                  ]}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="CDC/SBA Rate"
                  value={inputs.cdcLoanRate}
                  onChange={(v) => updateInput('cdcLoanRate', v as number)}
                  type="percent"
                  min={3}
                  max={10}
                  step={0.125}
                  tooltip="Current CDC debenture rate"
                />
                <SelectField
                  label="CDC Loan Term"
                  value={inputs.cdcLoanTermYears}
                  onChange={(v) => updateInput('cdcLoanTermYears', v)}
                  options={[
                    { value: 20, label: '20 years' },
                    { value: 25, label: '25 years' },
                  ]}
                />
              </div>
            </SectionCard>

            {/* Ownership Costs */}
            <SectionCard
              title="Ownership Assumptions"
              icon={<TrendingUp className="h-4 w-4" />}
              collapsible
            >
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Property Tax Rate"
                  value={inputs.propertyTaxRate}
                  onChange={(v) => updateInput('propertyTaxRate', v as number)}
                  type="percent"
                  min={0}
                  max={3}
                  step={0.1}
                  tooltip="1.1% typical for CA"
                />
                <InputField
                  label="Maintenance Reserve"
                  value={inputs.maintenanceRate}
                  onChange={(v) => updateInput('maintenanceRate', v as number)}
                  type="percent"
                  min={0}
                  max={2}
                  step={0.1}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Annual Insurance"
                  value={inputs.annualInsurance}
                  onChange={(v) => updateInput('annualInsurance', v as number)}
                  type="currency"
                  min={0}
                  step={500}
                />
                <InputField
                  label="Appreciation Rate"
                  value={inputs.appreciationRate}
                  onChange={(v) => updateInput('appreciationRate', v as number)}
                  type="percent"
                  min={0}
                  max={8}
                  step={0.5}
                  tooltip="Conservative: 3%"
                />
              </div>
              <InputField
                label="Marginal Tax Bracket"
                value={inputs.marginalTaxBracket}
                onChange={(v) => updateInput('marginalTaxBracket', v as number)}
                type="percent"
                min={10}
                max={50}
                step={1}
                tooltip="For tax benefit calculations"
              />
            </SectionCard>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={resetToDefaults}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              <button
                onClick={handleExportPDF}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors"
              >
                <FileText className="h-4 w-4" />
                Export PDF
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel - Visualizations (60% width on large screens) */}
        <div className="w-full lg:w-[60%] p-4 lg:p-6 bg-slate-50 overflow-y-auto lg:max-h-[calc(100vh-64px)]">
          <div className="space-y-6">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MetricCard
                label="Monthly Payment"
                value={formatCurrency(analysis.totalMonthlyPayment)}
                subValue="P&I (Both Loans)"
                trend="neutral"
                icon={<DollarSign className="h-4 w-4" />}
              />
              <MetricCard
                label="Effective Monthly"
                value={formatCurrency(analysis.effectiveMonthlyCost)}
                subValue="After Tax Benefits"
                trend="neutral"
                icon={<Calculator className="h-4 w-4" />}
              />
              <MetricCard
                label="20-Year Equity"
                value={formatCompactCurrency(analysis.twentyYearEquity)}
                subValue="Principal + Appreciation"
                trend="positive"
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <MetricCard
                label="20-Year Lease Cost"
                value={formatCompactCurrency(analysis.twentyYearLeaseCost)}
                subValue="Total Rent Paid"
                trend="negative"
                icon={<FileText className="h-4 w-4" />}
              />
            </div>

            {/* Breakeven Banner */}
            {analysis.breakevenYear && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-emerald-800">
                    Ownership becomes more cost-effective in Year {analysis.breakevenYear}
                  </p>
                  <p className="text-xs text-emerald-600">
                    After the breakeven point, every dollar spent builds equity instead of going to a landlord.
                  </p>
                </div>
              </div>
            )}

            {/* Cumulative Cost Crossover Chart */}
            <div className="bg-white rounded-lg border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Cumulative Cost Comparison
              </h3>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={crossoverChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={{ stroke: '#E2E8F0' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    label={{ value: 'Year', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={{ stroke: '#E2E8F0' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickFormatter={(value) => formatCompactCurrency(value)}
                    width={70}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: '12px' }}
                    iconType="line"
                  />
                  {analysis.breakevenYear && (
                    <ReferenceLine
                      x={analysis.breakevenYear}
                      stroke="#10B981"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                      label={{
                        value: `Breakeven Year ${analysis.breakevenYear}`,
                        position: 'top',
                        fontSize: 11,
                        fill: '#10B981',
                        fontWeight: 600,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="leaseCost"
                    name="Cost of Leasing"
                    stroke={COLORS.loss}
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ownershipCost"
                    name="Net Cost of Owning"
                    stroke={COLORS.info}
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6, strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Equity Building Chart */}
            <div className="bg-white rounded-lg border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Wealth Accumulation: Ownership vs. Leasing
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={equityChartData} barCategoryGap="20%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={{ stroke: '#E2E8F0' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickFormatter={(value) => formatCompactCurrency(value)}
                    width={70}
                  />
                  <Tooltip content={<CustomChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="principalEquity"
                    name="Principal Paid"
                    stackId="equity"
                    fill={COLORS.growth}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="appreciationEquity"
                    name="Appreciation Gain"
                    stackId="equity"
                    fill={COLORS.growthSecondary}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="leaseWealth"
                    name="Wealth from Leasing"
                    fill={COLORS.grayLight}
                    radius={[4, 4, 4, 4]}
                  />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-xs text-slate-500 mt-3 text-center">
                Leasing builds $0 in equity. Every rent payment is a 100% expense.
              </p>
            </div>

            {/* Monthly Payment Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-600" />
                  Monthly Payment Breakdown
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={paymentBreakdownData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={{ stroke: '#64748B', strokeWidth: 1 }}
                    >
                      {paymentBreakdownData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Detailed Monthly Numbers */}
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">Monthly Cost Details</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Bank Loan Payment</span>
                    <span className="font-mono font-medium">{formatCurrency(analysis.bankMonthlyPayment)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">CDC Loan Payment</span>
                    <span className="font-mono font-medium">{formatCurrency(analysis.cdcMonthlyPayment)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Property Tax</span>
                    <span className="font-mono font-medium">{formatCurrency(analysis.monthlyPropertyTax)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Insurance</span>
                    <span className="font-mono font-medium">{formatCurrency(analysis.monthlyInsurance)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Maintenance</span>
                    <span className="font-mono font-medium">{formatCurrency(analysis.monthlyMaintenance)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 text-emerald-600">
                    <span>Tax Benefit (Monthly)</span>
                    <span className="font-mono font-medium">-{formatCurrency(analysis.monthlyTaxBenefit)}</span>
                  </div>
                  <div className="flex justify-between py-2 font-semibold text-slate-800">
                    <span>Net Monthly Cost</span>
                    <span className="font-mono">{formatCurrency(analysis.effectiveMonthlyCost)}</span>
                  </div>
                  <div className="flex justify-between py-2 mt-2 pt-2 border-t-2 border-slate-200">
                    <span className="text-red-500">vs. Monthly Rent</span>
                    <span className="font-mono font-medium text-red-500">{formatCurrency(inputs.monthlyRent)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tax Benefits Detail */}
            <div className="bg-white rounded-lg border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                First Year Tax Benefits
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <p className="text-xs text-emerald-600 mb-1">Mortgage Interest</p>
                  <p className="font-mono font-semibold text-emerald-700">
                    {formatCurrency(analysis.annualSummaries[0]?.mortgageInterestDeduction || 0)}
                  </p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <p className="text-xs text-emerald-600 mb-1">Property Tax</p>
                  <p className="font-mono font-semibold text-emerald-700">
                    {formatCurrency(analysis.annualSummaries[0]?.propertyTaxDeduction || 0)}
                  </p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <p className="text-xs text-emerald-600 mb-1">Depreciation</p>
                  <p className="font-mono font-semibold text-emerald-700">
                    {formatCurrency(analysis.annualSummaries[0]?.depreciationDeduction || 0)}
                  </p>
                </div>
                <div className="p-3 bg-emerald-100 rounded-lg">
                  <p className="text-xs text-emerald-700 font-medium mb-1">Total Tax Savings</p>
                  <p className="font-mono font-bold text-emerald-800">
                    {formatCurrency(analysis.annualSummaries[0]?.taxBenefit || 0)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                * Tax deductions calculated at {inputs.marginalTaxBracket}% marginal rate. Depreciation is a non-cash deduction based on 39-year straight-line schedule. Property tax deduction may be subject to $10,000 SALT cap for personal returns.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-4 px-6 text-center text-xs mt-auto">
        <p>
          Analysis provided by <span className="text-white font-medium">Apex Real Estate Services</span> | For illustration purposes only
        </p>
        <p className="mt-1">
          SBA 504 loans are subject to eligibility requirements and lender approval. Consult with a qualified financial advisor.
        </p>
      </footer>
    </div>
  );
}
