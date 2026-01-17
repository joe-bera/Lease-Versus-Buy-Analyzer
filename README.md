# SBA 504 Lease vs. Own Calculator

A professional decision-support tool for commercial real estate analysis, specifically designed for SBA 504 loan financing scenarios. Built for Apex Real Estate Services to help business owners evaluate whether to lease or purchase their commercial property.

## Features

### SBA 504 Loan Structure (Hardcoded Rules)
- **First Mortgage (Bank):** 50% of project cost
- **Second Mortgage (CDC/SBA):** 40% of project cost (or remaining after down payment)
- **Down Payment:** 10% standard, 15% for startups/special-use, 20% option
- **Eligible Costs:** Purchase price + Improvements + Soft costs (3%)

### Input Sections
1. **Property Details:** Address, purchase price, improvement costs, square footage
2. **Lease Scenario:** Monthly rent, annual escalation, lease term, NNN expenses
3. **Purchase Scenario:** Down payment %, bank/CDC loan rates and terms
4. **Ownership Assumptions:** Property tax, maintenance, insurance, appreciation, tax bracket

### Visualizations
1. **Cumulative Cost Crossover Chart:** Shows when ownership becomes cheaper than leasing
2. **Wealth Accumulation Chart:** Compares equity building (ownership) vs. $0 (leasing)
3. **Summary Metrics Cards:** Monthly payment, effective cost, 20-year equity, 20-year lease cost
4. **Monthly Payment Breakdown:** Pie chart showing all ownership cost components

### Calculations Include
- Proper amortization schedules (not straight-line)
- Tax benefits: mortgage interest deduction, property tax deduction, depreciation
- Commercial depreciation (39-year straight-line, 80% building value)
- Property appreciation
- Rent escalation over time

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Tech Stack

- **React 19** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS 4** for styling
- **Recharts** for data visualization
- **Lucide React** for icons
- **Radix UI** primitives

## Project Structure

```
src/
├── components/
│   └── SBA504Calculator.tsx   # Main calculator component
├── lib/
│   ├── calculations.ts        # Financial calculation utilities
│   └── utils.ts               # Styling utilities
├── App.tsx                    # App entry point
├── main.tsx                   # React DOM entry
└── index.css                  # Global styles & Tailwind
```

## Design System

- **Background:** Clean white (#FFFFFF)
- **Cards:** Subtle gray (#F8FAFC)
- **Text:** Slate gray spectrum
- **Loss/Lease:** Red spectrum (#EF4444)
- **Growth/Ownership:** Green spectrum (#10B981, #22C55E)
- **Informational:** Blue (#3B82F6)
- **SBA Navy accent:** (#1E3A5A)

## Key Calculation Notes

1. **Blended Rate:** Each loan payment calculated separately, then summed
2. **Principal Paydown:** Uses actual amortization (more interest early)
3. **Tax Benefits:** Mortgage interest + property tax + depreciation × tax bracket
4. **Conservative Defaults:** 3% appreciation to maintain credibility

## License

For illustration purposes only. Analysis provided by Apex Real Estate Services.

---

*SBA 504 loans are subject to eligibility requirements and lender approval. Consult with a qualified financial advisor.*
