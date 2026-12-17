const STORAGE_KEY = 'pennywise-transactions-v1';
const THEME_KEY = 'pennywise-theme-v1';
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const categoryIcons = { 'Food & Dining': '🍲', Transport: '🚗', Shopping: '🛍️', 'Bills & Utilities': '💡', Health: '🌿', Education: '📚', Entertainment: '🎟️', Salary: '💼', Freelance: '✨', Gift: '🎁', Other: '🪴' };
const elements = Object.fromEntries(['balance-value','income-value','expense-value','transaction-list','empty-state','count-all','list-footnote','category-list','category-empty','transaction-dialog','transaction-form','description','amount','category','date','form-message','search-input','toast','today-label','theme-toggle'].map(id => [id, document.getElementById(id)]));

let transactions = loadTransactions();
let currentFilter = 'all';
let toastTimer;

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(item => item && typeof item.id === 'string' && typeof item.description === 'string' && Number.isFinite(Number(item.amount)) && ['income','expense'].includes(item.type)) : [];
  } catch { return []; }
}

function saveTransactions() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
  catch { showToast('Could not save data in this browser.'); }
}

function formatMoney(value) { return currency.format(value); }
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function formattedDate(value) { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.valueOf()) ? 'Date unavailable' : dateFormatter.format(date); }

function render() {
  const income = transactions.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = transactions.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
  elements['balance-value'].textContent = formatMoney(income - expenses);
  elements['income-value'].textContent = formatMoney(income);
  elements['expense-value'].textContent = formatMoney(expenses);
  elements['count-all'].textContent = transactions.length;

  const query = elements['search-input'].value.trim().toLocaleLowerCase();
  const filtered = [...transactions].filter(item => (currentFilter === 'all' || item.type === currentFilter) && (!query || `${item.description} ${item.category}`.toLocaleLowerCase().includes(query))).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  elements['transaction-list'].innerHTML = filtered.map(item => `<article class="transaction-row"><div class="transaction-main"><span class="transaction-emoji" aria-hidden="true">${categoryIcons[item.category] || '🪴'}</span><div><div class="transaction-name">${escapeHTML(item.description)}</div><div class="transaction-date">${formattedDate(item.date)}</div></div></div><span class="category-tag">${escapeHTML(item.category)}</span><span class="transaction-amount ${item.type}">${item.type === 'income' ? '+' : '−'}${formatMoney(Number(item.amount))}</span><button class="delete-button" type="button" data-delete="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.description)}" title="Delete transaction">×</button></article>`).join('');
  elements['empty-state'].classList.toggle('visible', transactions.length === 0);
  elements['transaction-list'].hidden = transactions.length === 0;
  elements['list-footnote'].textContent = transactions.length && filtered.length === 0 ? 'No transactions match your search.' : filtered.length ? `Showing ${filtered.length} of ${transactions.length} transaction${transactions.length === 1 ? '' : 's'}` : '';
  renderCategories();
}

function renderCategories() {
  const totals = transactions.filter(item => item.type === 'expense').reduce((result, item) => { result[item.category] = (result[item.category] || 0) + Number(item.amount); return result; }, {});
  const entries = Object.entries(totals).sort((a,b) => b[1] - a[1]);
  const max = entries[0]?.[1] || 1;
  elements['category-list'].innerHTML = entries.slice(0,5).map(([name,total]) => `<div class="category-item"><div class="category-item-top"><span class="category-name"><i class="category-bullet" aria-hidden="true"></i>${escapeHTML(name)}</span><span class="category-total">${formatMoney(total)}</span></div><div class="category-track"><div class="category-fill" style="width:${Math.max(5, total / max * 100)}%"></div></div></div>`).join('');
  elements['category-empty'].hidden = entries.length > 0;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('show'), 2600);
}

function openDialog() {
  elements['transaction-form'].reset();
  elements.date.value = new Date().toISOString().slice(0,10);
  document.querySelectorAll('.field-error').forEach(field => field.textContent = '');
  document.querySelectorAll('.invalid').forEach(field => field.classList.remove('invalid'));
  elements['form-message'].textContent = '';
  elements['transaction-dialog'].showModal();
  requestAnimationFrame(() => elements.description.focus());
}

function validateForm() {
  const fields = [elements.description, elements.amount, elements.category, elements.date];
  const errors = { description: '', amount: '', category: '', date: '' };
  if (!elements.description.value.trim()) errors.description = 'Add a short description.';
  const amount = Number(elements.amount.value);
  if (!elements.amount.value || !Number.isFinite(amount) || amount <= 0) errors.amount = 'Enter an amount greater than zero.';
  if (!elements.category.value) errors.category = 'Choose a category.';
  if (!elements.date.value) errors.date = 'Choose a date.';
  for (const field of fields) field.classList.toggle('invalid', Boolean(errors[field.name]));
  for (const [name, message] of Object.entries(errors)) document.getElementById(`${name}-error`).textContent = message;
  const firstInvalid = fields.find(field => errors[field.name]);
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

elements['transaction-form'].addEventListener('submit', event => {
  event.preventDefault();
  if (!validateForm()) return;
  const data = new FormData(elements['transaction-form']);
  transactions.push({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`, description: String(data.get('description')).trim(), amount: Math.round(Number(data.get('amount')) * 100) / 100, type: String(data.get('type')), category: String(data.get('category')), date: String(data.get('date')) });
  saveTransactions(); render(); elements['transaction-dialog'].close(); showToast('Transaction added. Nice and easy.');
});

document.getElementById('dialog-close').addEventListener('click', () => elements['transaction-dialog'].close());
document.getElementById('cancel-button').addEventListener('click', () => elements['transaction-dialog'].close());
elements['transaction-dialog'].addEventListener('click', event => { if (event.target === elements['transaction-dialog']) elements['transaction-dialog'].close(); });
for (const id of ['add-shortcut','empty-add','quick-add']) document.getElementById(id).addEventListener('click', openDialog);
elements['search-input'].addEventListener('input', render);
document.querySelectorAll('.filter-tab').forEach(button => button.addEventListener('click', () => {
  currentFilter = button.dataset.filter;
  document.querySelectorAll('.filter-tab').forEach(tab => { const selected = tab === button; tab.classList.toggle('selected', selected); tab.setAttribute('aria-pressed', String(selected)); });
  render();
}));
elements['transaction-list'].addEventListener('click', event => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  transactions = transactions.filter(item => item.id !== button.dataset.delete);
  saveTransactions(); render(); showToast('Transaction removed.');
});

document.getElementById('export-button').addEventListener('click', () => {
  if (!transactions.length) { showToast('Add a transaction before exporting.'); return; }
  const header = ['Description','Amount (INR)','Type','Category','Date'];
  const rows = transactions.map(item => [item.description, Number(item.amount).toFixed(2), item.type, item.category, item.date]);
  const csv = [header, ...rows].map(row => row.map(value => `"${String(value).replaceAll('"','""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF',csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `pennywise-transactions-${new Date().toISOString().slice(0,10)}.csv`; link.click(); URL.revokeObjectURL(url); showToast('Your CSV is ready.');
});

function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  elements['theme-toggle'].setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* Theme still works for this session. */ }
}
elements['theme-toggle'].addEventListener('click', () => applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark'));
try { if (localStorage.getItem(THEME_KEY) === 'dark') applyTheme('dark'); } catch { /* Use the light theme when storage is unavailable. */ }

elements['today-label'].textContent = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
render();
