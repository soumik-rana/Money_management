/* dashboard.js — Dashboard stats + Chart.js charts */

let catChartInst   = null;
let monthChartInst = null;

const CAT_COLORS = {
  Food: '#f59e0b', Travel: '#3b82f6', Shopping: '#ec4899',
  Education: '#10b981', Entertainment: '#8b5cf6', Others: '#6b7280'
};

function renderDashboard() {
  renderStats();
  renderCategoryChart();
  renderMonthlyChart();
  renderRecentExpenses();
}

function renderStats() {
  const ym       = currentYM();
  const all      = getAllExpenses();
  const thisMonth = all.filter(e => e.date && e.date.startsWith(ym));
  const monthTotal = thisMonth.reduce((s, e) => s + e.amount, 0);
  const allTotal   = all.reduce((s, e) => s + e.amount, 0);
  const groups     = getAllGroups();
  const totalGroups = groups.length;

  // Budget utilisation
  const budgets    = getAllBudgets();
  const budgetUsed = budgets.length
    ? budgets.reduce((s, b) => {
        const spent = thisMonth.filter(e => e.category === b.category).reduce((a, e) => a + e.amount, 0);
        return s + Math.min(spent / b.amount, 1);
      }, 0) / budgets.length * 100
    : null;

  const stats = [
    { label: 'This Month', value: `₹${fmt(monthTotal)}`, sub: `${thisMonth.length} expenses`, cls: 'red' },
    { label: 'Total Spent', value: `₹${fmt(allTotal)}`, sub: `${all.length} records`, cls: 'accent' },
    { label: 'Active Groups', value: totalGroups, sub: 'groups created', cls: 'green' },
    { label: 'Budget Used', value: budgetUsed !== null ? `${Math.round(budgetUsed)}%` : 'N/A', sub: 'this month avg', cls: budgetUsed > 80 ? 'red' : 'orange' },
  ];

  document.getElementById('dashboardStats').innerHTML = stats.map(s => `
  <div class="stat-card ${s.cls}">
    <div class="stat-label">${s.label}</div>
    <div class="stat-value">${s.value}</div>
    <div class="stat-sub">${s.sub}</div>
  </div>`).join('');
}

function renderCategoryChart() {
  const all = getAllExpenses();
  const cats = Object.keys(CAT_COLORS);
  const data = cats.map(c => all.filter(e => e.category === c).reduce((s, e) => s + e.amount, 0));

  const ctx = document.getElementById('categoryChart').getContext('2d');
  if (catChartInst) catChartInst.destroy();

  catChartInst = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: cats,
      datasets: [{ data, backgroundColor: cats.map(c => CAT_COLORS[c]), borderWidth: 2, borderColor: '#fff' }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { font: { size: 11 }, boxWidth: 12 } },
        tooltip: { callbacks: { label: ctx => ` ₹${fmt(ctx.parsed)}` } }
      }
    }
  });
}

function renderMonthlyChart() {
  const months = [];
  const totals = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }));
    totals.push(getAllExpenses().filter(e => e.date && e.date.startsWith(ym)).reduce((s, e) => s + e.amount, 0));
  }

  const ctx = document.getElementById('monthlyChart').getContext('2d');
  if (monthChartInst) monthChartInst.destroy();

  monthChartInst = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [{
        label: 'Total (₹)',
        data: totals,
        backgroundColor: 'rgba(79,70,229,.75)',
        borderRadius: 5,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => '₹' + v } },
        x: { grid: { display: false } }
      }
    }
  });
}

function renderRecentExpenses() {
  const list = getAllExpenses().slice(0, 5);
  const container = document.getElementById('recentExpenses');
  if (!list.length) {
    container.innerHTML = '<p class="text-muted" style="font-size:.85rem;">No expenses yet.</p>';
    return;
  }
  container.innerHTML = list.map(exp => `
  <div class="expense-item">
    <div class="expense-cat-icon cat-${exp.category}">${CATEGORY_ICONS[exp.category] || '📦'}</div>
    <div class="expense-info">
      <div class="expense-desc">${escHtml(exp.description)}</div>
      <div class="expense-meta">${formatDate(exp.date)} · ${exp.category}</div>
    </div>
    <div class="expense-amount">-₹${fmt(exp.amount)}</div>
  </div>`).join('');
}
