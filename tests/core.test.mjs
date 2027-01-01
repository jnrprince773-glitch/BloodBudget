import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, parseAmountToMinorUnits, normalizeExpense, totalMinor, groupTotals, monthKey } from '../core.js';

test('converts Kenyan shilling decimals to integer minor units', () => {
  assert.equal(parseAmountToMinorUnits('125'), 12500);
  assert.equal(parseAmountToMinorUnits('99.5'), 9950);
  assert.equal(parseAmountToMinorUnits('0.01'), 1);
});

test('rejects zero, negatives, malformed amounts and more than two decimals', () => {
  for (const value of ['0','-2','1.234','1,200','abc','']) assert.throws(() => parseAmountToMinorUnits(value));
});

test('normalizes valid expenses and rejects invalid category or amount', () => {
  const expense = normalizeExpense({ id:'x1', amountMinor: 5000, category:'food', date:'2027-01-01', note:' lunch ' });
  assert.equal(expense.note, 'lunch');
  assert.throws(() => normalizeExpense({ amountMinor:5000, category:'unknown', date:'2027-01-01' }));
  assert.throws(() => normalizeExpense({ amountMinor:0, category:'food', date:'2027-01-01' }));
});

test('computes exact totals and groups by category', () => {
  const items = [
    normalizeExpense({id:'a',amountMinor:1000,category:'food',date:'2027-01-01'}),
    normalizeExpense({id:'b',amountMinor:2500,category:'transport',date:'2027-01-02'}),
    normalizeExpense({id:'c',amountMinor:500,category:'food',date:'2027-01-02'})
  ];
  assert.equal(totalMinor(items), 4000);
  assert.deepEqual(groupTotals(items), [{category:'food',amountMinor:1500},{category:'transport',amountMinor:2500}].sort((a,b)=>b.amountMinor-a.amountMinor));
  assert.equal(monthKey('2027-01-09'),'2027-01');
});

test('all category ids are unique', () => {
  assert.equal(new Set(CATEGORIES.map(c=>c.id)).size, CATEGORIES.length);
});

test('rejects impossible calendar dates', () => {
  assert.throws(() => normalizeExpense({id:'bad-date',amountMinor:100,category:'food',date:'2027-02-31'}));
});
