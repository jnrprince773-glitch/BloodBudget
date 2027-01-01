export const CATEGORIES = [
  { id: 'food', name: 'Food & dining', symbol: '◉' },
  { id: 'transport', name: 'Transport', symbol: '↗' },
  { id: 'shopping', name: 'Shopping', symbol: '◇' },
  { id: 'bills', name: 'Bills & utilities', symbol: '▤' },
  { id: 'health', name: 'Health', symbol: '+' },
  { id: 'home', name: 'Home', symbol: '⌂' },
  { id: 'education', name: 'Education', symbol: '▱' },
  { id: 'entertainment', name: 'Entertainment', symbol: '▷' },
  { id: 'other', name: 'Other', symbol: '✦' }
];

export function parseAmountToMinorUnits(input) {
  const value = String(input ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw new Error('Enter a valid amount with up to two decimal places.');
  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Amount must be greater than zero and within the supported range.');
  return amount;
}

export function normalizeExpense(item) {
  if (!item || typeof item !== 'object') throw new Error('Invalid expense record.');
  const category = CATEGORIES.find(c => c.id === item.category);
  if (!category) throw new Error('Choose a valid category.');
  const amountMinor = Number(item.amountMinor);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error('Expense amount must be a positive whole number of cents.');
  if (typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) throw new Error('Expense date is invalid.');
  const [year, month, day] = item.date.split('-').map(Number);
  const checkedDate = new Date(year, month - 1, day);
  if (checkedDate.getFullYear() !== year || checkedDate.getMonth() !== month - 1 || checkedDate.getDate() !== day) throw new Error('Expense date is invalid.');
  return {
    id: String(item.id || makeId()),
    amountMinor,
    category: category.id,
    date: item.date,
    note: String(item.note ?? '').trim().slice(0, 80),
    createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now()
  };
}

export function totalMinor(expenses) {
  return expenses.reduce((sum, expense) => sum + expense.amountMinor, 0);
}

export function groupTotals(expenses) {
  const totals = new Map();
  for (const expense of expenses) totals.set(expense.category, (totals.get(expense.category) || 0) + expense.amountMinor);
  return [...totals.entries()].map(([category, amountMinor]) => ({ category, amountMinor })).sort((a, b) => b.amountMinor - a.amountMinor);
}

export function monthKey(date) { return String(date).slice(0, 7); }
export function makeId() { return globalThis.crypto?.randomUUID?.() || 'bb-' + Date.now() + '-' + Math.random().toString(16).slice(2); }
