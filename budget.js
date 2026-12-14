/* budget.js — Budget management module */

function initBudget() {
  document.getElementById('setBudgetBtn').addEventListener('click', () => openModal('budgetModal'));
  document.getElementById('budgetForm').addEventListener('submit', onBudgetSubmit);
}

function onBudgetSubmit(e) {
  e.preventDefault();
  const category = document.getElementById('budgetCategory').value;
  const amount   = parseFloat(document.getElementById('budgetAmount').value);
  setBudget(category, amount);
  closeModal('budgetModal');
  document.getElementById('budgetForm').reset();
  renderBudgetList();
  showToast('Budget saved ✓');
}

function getMonthSpending(category) {
  const ym = currentYM();
  return getAllExpenses()
    .filter(e => e.category === category && e.date && e.date.startsWith(ym))
    .reduce((s, e) => s + e.amount, 0);
}

function renderBudgetList() {
  const container = document.getElementById('budgetList');
  const budgets   = getAllBudgets();
  if (!budgets.length) {
    container.innerHTML = emptyState('🎯', 'No budgets set. Click "+ Set Budget" to add one.');
    return;
  }

  container.innerHTML = budgets.map(b => {
    const spent = getMonthSpending(b.category);
    const pct   = Math.min((spent / b.amount) * 100, 100);
    const cls   = pct >= 100 ? 'over' : pct >= 80 ? 'warning' : 'safe';
    const statusMsg = pct >= 100
      ? `<span class="text-red">Over budget by ₹${fmt(spent - b.amount)}</span>`
      : pct >= 80
        ? `<span style="color:var(--orange)">₹${fmt(b.amount - spent)} remaining — getting close!</span>`
        : `<span class="text-green">₹${fmt(b.amount - spent)} remaining</span>`;

    return `
    <div class="budget-card">
      <div class="budget-header">
        <span class="budget-cat">${CATEGORY_ICONS[b.category] || '📦'} ${b.category}</span>
        <div style="display:flex;align-items:center;gap:.5rem;">
          <span class="budget-amounts">₹${fmt(spent)} / ₹${fmt(b.amount)}</span>
          <button class="btn-danger btn-sm del-budget" data-cat="${b.category}">Remove</button>
        </div>
      </div>
      <div class="progress-bar"><div class="progress-fill ${cls}" style="width:${pct}%"></div></div>
      <div class="budget-status">${statusMsg}</div>
    </div>`;
  }).join('');

  container.querySelectorAll('.del-budget').forEach(btn =>
    btn.addEventListener('click', () => {
      const list = getAllBudgets().filter(b => b.category !== btn.dataset.cat);
      saveBudgets(list);
      renderBudgetList();
      showToast('Budget removed');
    }));
}
