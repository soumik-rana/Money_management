/* app.js — Main application entry point, router, utilities */

/* ── Utilities ─────────────────────────────── */
function fmt(n) {
  return Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function todayISO() {
  return new Date().toISOString().split('T')[0];
}
function currentYM() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function emptyState(icon, msg) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><p>${msg}</p></div>`;
}

/* ── Toast ─────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2500);
}

/* ── Modal helpers ─────────────────────────── */
function openModal(id)  { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

/* ── Router ────────────────────────────────── */
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  const link = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (link) link.classList.add('active');

  // Render the target page
  switch (page) {
    case 'dashboard':   renderDashboard();   break;
    case 'expenses':    renderExpenseList(); break;
    case 'budget':      renderBudgetList();  break;
    case 'groups':      renderGroupList();   break;
    case 'settlements': renderSettlements(); break;
  }

  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
}

/* ── Close modal on overlay click / close btn ── */
document.addEventListener('click', e => {
  const closeTarget = e.target.dataset.close;
  if (closeTarget) { closeModal(closeTarget); return; }
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.add('hidden');
  }
});

/* ── Mobile menu toggle ─────────────────────── */
document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

/* ── Nav links ─────────────────────────────── */
document.querySelectorAll('.nav-item[data-page]').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(item.dataset.page);
  });
});

/* ── Bootstrap ─────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initAuth((_userId) => {
    /* Called once login/register succeeds — boot the full app */
    initExpenses();
    initBudget();
    initGroups();
    navigateTo('dashboard');
  });
});
