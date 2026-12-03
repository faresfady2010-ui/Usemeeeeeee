'use strict';

// Reliable formulas for common business calculations. Examples are not fabricated;
// the model must request actual inputs or label any demonstration as hypothetical.
const FORMULAS = {
  'break-even analysis': [
    'Contribution per unit = selling price per unit − variable cost per unit',
    'Break-even units = fixed costs ÷ contribution per unit',
    'Break-even sales revenue = fixed costs ÷ contribution margin ratio'
  ],
  contribution: ['Contribution = revenue − variable costs', 'Contribution per unit = unit selling price − unit variable cost', 'Contribution margin ratio = contribution ÷ revenue × 100%'],
  'gross profit': ['Gross profit = revenue − cost of sales', 'Gross margin = gross profit ÷ revenue × 100%'],
  'net profit': ['Net profit = total recognized income − total recognized expenses'],
  'profit margins': ['Profit margin (%) = relevant profit measure ÷ revenue × 100%'],
  revenue: ['Revenue = units sold × selling price per unit (for a single-price product; adjust for discounts, returns, and multiple products)'],
  'market share': ['Market share (%) = business sales ÷ total sales in the defined market × 100%'],
  productivity: ['Productivity = output ÷ input over the same period'],
  'capacity utilization': ['Capacity utilization (%) = actual output ÷ practical capacity × 100%'],
  'financial ratios': ['Current ratio = current assets ÷ current liabilities', 'Debt-to-equity = interest-bearing debt ÷ equity (definitions can vary)', 'Use consistent dates and accounting definitions when comparing ratios.'],
  'investment appraisal': ['Net present value (NPV) = sum of discounted future cash flows − initial investment', 'Payback period = time until cumulative net cash inflows recover the initial investment'],
  'cash flow': ['Net cash flow for a period = cash received − cash paid', 'Closing cash = opening cash + net cash flow'],
  'fixed and variable costs': ['Total cost = fixed costs + (variable cost per unit × units produced or sold)'],
  'profit and loss': ['Gross profit = revenue − cost of sales', 'Operating profit = gross profit − operating expenses (subject to the business’s accounting presentation)'],
  'economic growth': ['Real growth (%) = (real output this period − real output prior period) ÷ real output prior period × 100%']
};

function buildKnowledgeContext(knowledge) {
  if (!knowledge) return '';
  const lines = [
    `INTERNAL BUSINESS LEARNING NOTE (${knowledge.category}: ${knowledge.topic}; background guidance only, not an external citation).`,
    `Definition: ${knowledge.definition}`,
    `Practical application: ${knowledge.application}`
  ];
  const formulas = FORMULAS[knowledge.topic];
  if (formulas?.length) lines.push(`Relevant formula(s), use only when the user's question calls for them:\n${formulas.map(formula => `- ${formula}`).join('\n')}`);
  return `\n\n${lines.join('\n')}`;
}

module.exports = { FORMULAS, buildKnowledgeContext };
