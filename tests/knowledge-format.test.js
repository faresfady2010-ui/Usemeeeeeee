'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { FORMULAS, buildKnowledgeContext } = require('../knowledge-format');

test('knowledge context has clear structure and adds relevant formulas', () => {
  const context = buildKnowledgeContext({
    topic: 'break-even analysis', category: 'Finance and accounting',
    definition: 'Break-even is the activity level where operating profit is zero.',
    application: 'Check the period and unit assumptions.'
  });
  assert.match(context, /Definition:/);
  assert.match(context, /Practical application:/);
  assert.match(context, /Break-even units = fixed costs/);
  assert.match(context, /not an external citation/);
});

test('non-calculation topics do not receive irrelevant formulas', () => {
  const context = buildKnowledgeContext({ topic: 'branding', category: 'Marketing', definition: 'A brand is a set of associations.', application: 'Be consistent.' });
  assert.match(context, /Definition:/);
  assert.doesNotMatch(context, /Relevant formula/);
});

test('formula library provides comparison-safe financial formulas', () => {
  assert.ok(FORMULAS['financial ratios'].length >= 2);
  assert.match(FORMULAS['profit margins'][0], /profit measure.*revenue/i);
});
