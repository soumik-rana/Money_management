/* expenses.js — Personal expense tracking module */

const CATEGORY_ICONS = {
  Food: '🍔', Travel: '✈️', Shopping: '🛍️',
  Education: '📚', Entertainment: '🎬', Others: '📦'
};

function initExpenses() {
  document.getElementById('addExpenseBtn').addEventListener('click', openAddExpense);
  document.getElementById('expenseForm').addEventListener('submit', onExpenseSubmit);
  document.getElementById('filterCategory').addEventListener('change', renderExpenseList);
  document.getElementById('filterMonth').addEventListener('change', renderExpenseList);
  document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterMonth').value = '';
    renderExpenseList();
  });
}

function openAddExpense() {
  document.getElementById('expenseModalTitle').textContent = 'Add Expense';
  document.getElementById('expenseId').value = '';
  document.getElementById('expenseForm').reset();
  document.getElementById('expenseDate').value = todayISO();
  openModal('expenseModal');
}

function openEditExpense(id) {
  const exp = getAllExpenses().find(e => e.id === id);
  if (!exp) return;
  document.getElementById('expenseModalTitle').textContent = 'Edit Expense';
  document.getElementById('expenseId').value = exp.id;
  document.getElementById('expenseDesc').value = exp.description;
  document.getElementById('expenseAmount').value = exp.amount;
  document.getElementById('expenseCategory').value = exp.category;
  document.getElementById('expenseDate').value = exp.date;
  document.getElementById('expenseNotes').value = exp.notes || '';
  openModal('expenseModal');
}

function onExpenseSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('expenseId').value;
  const exp = {
    description: document.getElementById('expenseDesc').value.trim(),
    amount: parseFloat(document.getElementById('expenseAmount').value),
    category: document.getElementById('expenseCategory').value,
    date: document.getElementById('expenseDate').value,
    notes: document.getElementById('expenseNotes').value.trim(),
  };
  if (id) {
    exp.id = id;
    updateExpense(exp);
    showToast('Expense updated ✓');
  } else {
    addExpense(exp);
    showToast('Expense added ✓');
  }
  closeModal('expenseModal');
  renderExpenseList();
  renderDashboard();
}

function getFilteredExpenses() {
  let list = getAllExpenses();
  const cat   = document.getElementById('filterCategory').value;
  const month = document.getElementById('filterMonth').value;
  if (cat)   list = list.filter(e => e.category === cat);
  if (month) list = list.filter(e => e.date && e.date.startsWith(month));
  return list;
}

function renderExpenseList() {
  const container = document.getElementById('expenseList');
  const list = getFilteredExpenses();
  if (!list.length) {
    container.innerHTML = emptyState('🧾', 'No expenses yet. Click "+ Add Expense" to get started.');
    return;
  }
  container.innerHTML = list.map(exp => expenseItemHTML(exp)).join('');
  container.querySelectorAll('.edit-exp').forEach(btn =>
    btn.addEventListener('click', () => openEditExpense(btn.dataset.id)));
  container.querySelectorAll('.del-exp').forEach(btn =>
    btn.addEventListener('click', () => {
      if (confirm('Delete this expense?')) {
        deleteExpense(btn.dataset.id);
        renderExpenseList();
        renderDashboard();
        showToast('Expense deleted');
      }
    }));
}

function expenseItemHTML(exp) {
  const icon = CATEGORY_ICONS[exp.category] || '📦';
  return `
  <div class="expense-item">
    <div class="expense-cat-icon cat-${exp.category}">${icon}</div>
    <div class="expense-info">
      <div class="expense-desc">${escHtml(exp.description)}</div>
      <div class="expense-meta">${formatDate(exp.date)} · ${exp.category}${exp.notes ? ' · ' + escHtml(exp.notes) : ''}</div>
    </div>
    <div class="expense-amount">-₹${fmt(exp.amount)}</div>
    <div class="expense-actions">
      <button class="btn-secondary btn-sm edit-exp" data-id="${exp.id}">Edit</button>
      <button class="btn-danger btn-sm del-exp" data-id="${exp.id}">Del</button>
    </div>
  </div>`;
}
