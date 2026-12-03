'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { TOPICS, findBusinessKnowledge, getKnowledgeCategories } = require('../business-knowledge');

test('business knowledge spans all requested curriculum areas', () => {
  assert.ok(TOPICS.length >= 70, `expected broad coverage, found ${TOPICS.length}`);
  assert.equal(getKnowledgeCategories().length, 8);
});

test('topic matching recognizes paraphrased questions across categories', () => {
  for (const [question, expected] of [
    ['when will my sales cover rent and other fixed expenses?', 'break-even analysis'],
    ['how do I find the right group of customers to focus on?', 'target market'],
    ['what are the main threats from buyers and suppliers in my industry?', 'porter five forces'],
    ['how do we plan the number and skills of employees we need?', 'workforce planning'],
    ['how much output are we getting for each hour of labor?', 'productivity'],
    ['what does a chief executive do?', 'ceo responsibilities'],
    ['why are prices going up across the economy?', 'inflation']
  ]) {
    assert.equal(findBusinessKnowledge(question)?.topic, expected, question);
  }
});

test('knowledge notes include practical application and avoid fabricated statistics', () => {
  for (const item of TOPICS) {
    assert.ok(item.definition.length > 50, item.topic);
    assert.ok(item.application.length > 30, item.topic);
    assert.doesNotMatch(`${item.definition} ${item.application}`, /\b\d{1,3}%\b/);
  }
});

test('unrelated or empty questions do not receive a forced topic match', () => {
  assert.equal(findBusinessKnowledge(''), null);
  assert.equal(findBusinessKnowledge('what is the weather on Mars today?'), null);
});
