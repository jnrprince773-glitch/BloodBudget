import { CATEGORIES, parseAmountToMinorUnits, normalizeExpense, totalMinor, groupTotals, monthKey, makeId } from './core.js';

const STORAGE_KEY = 'bloodbudget.expenses.v1';
const BUDGET_KEY = 'bloodbudget.monthly-budget.v1';
const $ = id => document.getElementById(id);
const today = new Date();
let selectedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let expenses = loadExpenses();
let budgetMinor = loadBudget();
let toastTimer;

const money = minor => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format((minor || 0) / 100);
const isoToday = () => `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
const selectedKey = () => `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth()+1).padStart(2,'0')}`;
const monthExpenses = () => expenses.filter(e => monthKey(e.date) === selectedKey());
const categoryInfo = id => CATEGORIES.find(c => c.id === id) || CATEGORIES.at(-1);

function loadExpenses() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(normalizeExpense) : [];
  } catch { return []; }
}
function loadBudget() {
  try { const n = Number(localStorage.getItem(BUDGET_KEY) || 0); return Number.isSafeInteger(n) && n >= 0 ? n : 0; }
  catch { return 0; }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); localStorage.setItem(BUDGET_KEY, String(budgetMinor)); }
  catch { showToast('Could not save. Check your browser storage space.'); }
}
function showToast(message) {
  const node = $('toast'); node.textContent = message; node.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 2500);
}
function monthLabel(date) { return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(date); }
function dateLabel(iso) { return new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${iso}T00:00:00`)); }
function safeText(value) { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function render() {
  const monthItems = monthExpenses();
  const monthTotal = totalMinor(monthItems);
  const todayItems = expenses.filter(e => e.date === isoToday());
  $('todayLabel').textContent = new Intl.DateTimeFormat('en-KE', { weekday:'short', day:'numeric', month:'short' }).format(today);
  $('monthTitle').textContent = monthLabel(selectedMonth);
  $('categoryPeriod').textContent = selectedKey().toUpperCase();
  $('monthSpent').textContent = money(monthTotal);
  $('monthCount').textContent = `${monthItems.length} ${monthItems.length === 1 ? 'expense' : 'expenses'} recorded`;
  $('todaySpent').textContent = money(totalMinor(todayItems));
  $('todayCount').textContent = todayItems.length ? `${todayItems.length} ${todayItems.length === 1 ? 'expense' : 'expenses'} today` : 'No expenses today';
  const days = selectedMonth.getFullYear() === today.getFullYear() && selectedMonth.getMonth() === today.getMonth() ? today.getDate() : new Date(selectedMonth.getFullYear(), selectedMonth.getMonth()+1, 0).getDate();
  $('dailyAverage').textContent = money(Math.round(monthTotal / Math.max(1, days)));
  $('averageCaption').textContent = `Average per day · ${days} days elapsed`;
  renderCategories(monthItems, monthTotal);
  renderBudget(monthTotal);
  renderTransactions();
}
function renderCategories(items, total) {
  const groups = groupTotals(items);
  if (!groups.length) { $('categoryChart').innerHTML = '<div class="empty-state small-empty">Add your first expense to see your breakdown.</div>'; return; }
  $('categoryChart').innerHTML = groups.map(g => {
    const cat = categoryInfo(g.category); const pct = total ? Math.round(g.amountMinor / total * 100) : 0;
    return `<div class="category-row"><div class="category-name"><span class="category-symbol">${cat.symbol}</span><span>${cat.name}</span></div><div class="bar-track" aria-label="${pct}%"><div class="bar-fill" style="width:${pct}%"></div></div><div class="category-amount">${money(g.amountMinor)}</div></div>`;
  }).join('');
}
function renderBudget(monthTotal) {
  $('budgetSpent').textContent = money(monthTotal);
  $('budgetLimit').textContent = budgetMinor ? `of ${money(budgetMinor)}` : 'No limit set';
  const pct = budgetMinor ? Math.round(monthTotal / budgetMinor * 100) : 0;
  $('budgetProgress').style.width = `${Math.min(100,pct)}%`;
  $('budgetProgress').classList.toggle('over', pct > 100);
  $('budgetPercent').textContent = budgetMinor ? `${pct}%` : '—';
  if (!budgetMinor) { $('budgetStatus').textContent = 'Set a limit to track your pace.'; $('budgetTip').textContent = 'A small habit today can make next month easier.'; }
  else if (pct > 100) { $('budgetStatus').textContent = `${money(monthTotal-budgetMinor)} over your limit`; $('budgetTip').textContent = 'You have passed this month’s budget. Review the category breakdown before your next purchase.'; }
  else { $('budgetStatus').textContent = `${money(budgetMinor-monthTotal)} left this month`; $('budgetTip').textContent = pct >= 80 ? 'You are getting close to your limit. Keep an eye on the remaining days.' : 'You are within your limit. Keep tracking the little things.'; }
}
function renderTransactions() {
  const query = $('searchInput').value.trim().toLowerCase();
  const cat = $('categoryFilter').value;
  const range = $('rangeFilter').value;
  let rows = [...expenses];
  if (range === 'month') rows = rows.filter(e => monthKey(e.date) === selectedKey());
  else if (range === '7' || range === '30') {
    const start = new Date(today); start.setDate(start.getDate() - Number(range) + 1); const cutoff = `${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}`;
    rows = rows.filter(e => e.date >= cutoff && e.date <= isoToday());
  }
  if (cat !== 'all') rows = rows.filter(e => e.category === cat);
  if (query) rows = rows.filter(e => `${e.note} ${categoryInfo(e.category).name} ${e.date}`.toLowerCase().includes(query));
  rows.sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt);
  const list = $('transactionList');
  if (!rows.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-art">⌕</div><strong>${expenses.length ? 'No matching transactions' : 'No expenses yet'}</strong><p>${expenses.length ? 'Try another search or clear your filters.' : 'Add an expense to start seeing your money clearly.'}</p>${expenses.length ? '' : '<button class="button primary" id="emptyAddDynamic" type="button">＋ Add your first expense</button>'}</div>`;
    $('emptyAddDynamic')?.addEventListener('click', () => openExpense());
  } else {
    list.innerHTML = rows.map(e => {
      const catInfo = categoryInfo(e.category); const title = e.note || catInfo.name;
      return `<article class="transaction-item"><div class="transaction-main"><div class="transaction-symbol">${catInfo.symbol}</div><div style="min-width:0"><div class="transaction-title">${safeText(title)}</div><div class="transaction-meta">${catInfo.name} · ${dateLabel(e.date)}</div></div></div><div class="transaction-amount">− ${money(e.amountMinor)}</div><div class="transaction-actions"><button class="mini-action" data-edit="${safeText(e.id)}" aria-label="Edit ${safeText(title)}">Edit</button><button class="mini-action" data-delete="${safeText(e.id)}" aria-label="Delete ${safeText(title)}">Delete</button></div></article>`;
    }).join('');
  }
  $('resultCount').textContent = `Showing ${rows.length} of ${expenses.length} ${expenses.length === 1 ? 'transaction' : 'transactions'}`;
}
function openExpense(expense = null) {
  $('expenseForm').reset(); $('formError').textContent = '';
  $('dialogTitle').textContent = expense ? 'Edit expense' : 'Add an expense';
  $('expenseId').value = expense?.id || '';
  $('expenseAmount').value = expense ? (expense.amountMinor / 100).toFixed(2) : '';
  $('expenseCategory').value = expense?.category || 'food';
  $('expenseDate').value = expense?.date || isoToday();
  $('expenseNote').value = expense?.note || '';
  $('expenseDialog').showModal(); $('expenseAmount').focus();
}
function populateCategories() {
  const options = CATEGORIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  $('expenseCategory').innerHTML = options;
  $('categoryFilter').insertAdjacentHTML('beforeend', options);
}
function download(name, content, type) {
  const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function exportCsv() {
  const header = ['date','amount_kes','category','note'];
  const rows = [...expenses].sort((a,b)=>a.date.localeCompare(b.date)).map(e => [e.date,(e.amountMinor/100).toFixed(2),categoryInfo(e.category).name,e.note]);
  const csv = [header,...rows].map(row => row.map(v => `"${String(v).replaceAll('"','""')}"`).join(',')).join('\r\n');
  download(`bloodbudget-${isoToday()}.csv`, '\ufeff'+csv, 'text/csv;charset=utf-8'); showToast('CSV export ready.');
}
function exportJson() {
  const data = { format: 'bloodbudget-backup', version: 1, exportedAt: new Date().toISOString(), budgetMinor, expenses };
  download(`bloodbudget-backup-${isoToday()}.json`, JSON.stringify(data,null,2), 'application/json'); showToast('Backup downloaded. Keep it somewhere safe.');
}
function openImport() { $('importError').textContent=''; $('backupFile').value=''; $('importDialog').showModal(); }

populateCategories(); render();
$('openAdd').addEventListener('click', () => openExpense()); $('openAddTop').addEventListener('click', () => openExpense()); $('emptyAdd')?.addEventListener('click', () => openExpense());
$('expenseForm').addEventListener('submit', event => {
  event.preventDefault(); $('formError').textContent='';
  try {
    const amountMinor = parseAmountToMinorUnits($('expenseAmount').value);
    const record = normalizeExpense({ id: $('expenseId').value || makeId(), amountMinor, category: $('expenseCategory').value, date: $('expenseDate').value, note: $('expenseNote').value, createdAt: Date.now() });
    const index = expenses.findIndex(e => e.id === record.id);
    if (index >= 0) expenses[index] = record; else expenses.push(record);
    save(); $('expenseDialog').close(); render(); showToast(index >= 0 ? 'Expense updated.' : 'Expense saved.');
  } catch (error) { $('formError').textContent = error.message || 'Could not save this expense.'; }
});
$('transactionList').addEventListener('click', event => {
  const editButton = event.target.closest('[data-edit]'); const deleteButton = event.target.closest('[data-delete]');
  if (editButton) { const item = expenses.find(e => e.id === editButton.dataset.edit); if (item) openExpense(item); }
  if (deleteButton) { const item = expenses.find(e => e.id === deleteButton.dataset.delete); if (item && confirm(`Delete this ${money(item.amountMinor)} expense? This cannot be undone.`)) { expenses = expenses.filter(e => e.id !== item.id); save(); render(); showToast('Expense deleted.'); } }
});
$('editBudget').addEventListener('click', () => { $('budgetError').textContent=''; $('budgetInput').value = budgetMinor ? String(budgetMinor/100) : ''; $('budgetDialog').showModal(); });
$('budgetForm').addEventListener('submit', event => { event.preventDefault(); const value = $('budgetInput').value.trim(); if (value && !/^\d+(?:\.\d{1,2})?$/.test(value)) { $('budgetError').textContent='Enter a valid budget amount.'; return; } try { budgetMinor = value ? Math.round(Number(value)*100) : 0; if (!Number.isSafeInteger(budgetMinor) || budgetMinor < 0) throw new Error(); save(); $('budgetDialog').close(); render(); showToast(budgetMinor ? 'Monthly budget saved.' : 'Monthly budget removed.'); } catch { $('budgetError').textContent='That amount is too large. Try a smaller value.'; } });
$('prevMonth').addEventListener('click', () => { selectedMonth = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()-1,1); $('rangeFilter').value='month'; render(); });
$('nextMonth').addEventListener('click', () => { selectedMonth = new Date(selectedMonth.getFullYear(),selectedMonth.getMonth()+1,1); $('rangeFilter').value='month'; render(); });
$('thisMonth').addEventListener('click', () => { selectedMonth = new Date(today.getFullYear(),today.getMonth(),1); $('rangeFilter').value='month'; render(); });
['searchInput','categoryFilter','rangeFilter'].forEach(id => $(id).addEventListener(id==='searchInput'?'input':'change',renderTransactions));
$('clearFilters').addEventListener('click',()=>{$('searchInput').value='';$('categoryFilter').value='all';$('rangeFilter').value='month';renderTransactions();});
$('exportCsv').addEventListener('click',exportCsv); $('exportJson').addEventListener('click',exportJson); $('importJson').addEventListener('click',openImport);
$('backupFile').addEventListener('change',()=>{});
$('importForm').addEventListener('submit',async event=>{event.preventDefault();const file=$('backupFile').files?.[0];if(!file){$('importError').textContent='Choose a backup file first.';return;}try{const data=JSON.parse(await file.text());const incoming=Array.isArray(data)?data:data.expenses;if(!Array.isArray(incoming))throw new Error('This file does not contain a BloodBudget expense list.');const valid=incoming.map(normalizeExpense);const ids=new Set(expenses.map(e=>e.id));let added=0;for(const item of valid){if(!ids.has(item.id)){expenses.push(item);ids.add(item.id);added++;}}if(!Array.isArray(data)&&Number.isSafeInteger(data.budgetMinor)&&data.budgetMinor>=0)budgetMinor=data.budgetMinor;save();$('importDialog').close();render();showToast(`${added} expense${added===1?'':'s'} imported.`);}catch(error){$('importError').textContent=error.message||'Could not import this backup.';}});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.nav-link').forEach(item=>item.classList.toggle('active',item===link));}));

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('/sw.js').catch(()=>{});
