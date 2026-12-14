/* settlements.js — Settlement tracking module */

function renderSettlements() {
  const container = document.getElementById('settlementList');
  const groups    = getAllGroups();

  const cards = groups.map(g => {
    const balances     = computeBalances(g);
    const transactions = minimizeTransactions(balances);
    if (!transactions.length) return '';
    const settled = g.settled || [];

    const rows = transactions.map(t => {
      const isSettled = settled.some(s => s.from === t.from && s.to === t.to);
      return `
      <div class="settlement-row">
        <span>${escHtml(t.from)}</span>
        <span class="settle-arrow">→</span>
        <span>${escHtml(t.to)}</span>
        <span class="settle-amount">₹${fmt(t.amount)}</span>
        ${isSettled
          ? '<span class="settled-badge">Settled</span>'
          : `<span class="pending-badge">Pending</span>
             <button class="btn-secondary btn-sm mark-stl"
               data-gid="${g.id}" data-from="${t.from}" data-to="${t.to}">Settle</button>`}
      </div>`;
    }).join('');

    return `
    <div class="settlement-card">
      <div class="settlement-group">Group: <strong>${escHtml(g.name)}</strong></div>
      <div class="settlement-items">${rows}</div>
    </div>`;
  }).filter(Boolean).join('');

  container.innerHTML = cards || emptyState('🤝', 'No pending settlements across all groups.');

  container.querySelectorAll('.mark-stl').forEach(btn =>
    btn.addEventListener('click', () => {
      markSettled(btn.dataset.gid, btn.dataset.from, btn.dataset.to);
      renderSettlements();
      showToast('Marked as settled ✓');
    }));
}
