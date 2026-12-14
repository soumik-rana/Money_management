/* groups.js — Group management & bill splitting module */

function initGroups() {
  document.getElementById('createGroupBtn').addEventListener('click', () => openModal('groupModal'));
  document.getElementById('groupForm').addEventListener('submit', onGroupCreate);
  document.getElementById('groupExpenseForm').addEventListener('submit', onGroupExpenseAdd);
}

function onGroupCreate(e) {
  e.preventDefault();
  const name    = document.getElementById('groupName').value.trim();
  const members = document.getElementById('groupMembers').value
    .split(',').map(m => m.trim()).filter(Boolean);
  if (members.length < 2) { alert('Please add at least 2 members.'); return; }
  createGroup(name, members);
  document.getElementById('groupForm').reset();
  closeModal('groupModal');
  renderGroupList();
  showToast(`Group "${name}" created ✓`);
}

function renderGroupList() {
  const container = document.getElementById('groupList');
  const groups    = getAllGroups();
  if (!groups.length) {
    container.innerHTML = emptyState('👥', 'No groups yet. Create one to split bills!');
    document.getElementById('groupDetail').classList.add('hidden');
    return;
  }
  container.innerHTML = groups.map(g => {
    const total = g.expenses.reduce((s, e) => s + e.amount, 0);
    return `
    <div class="group-card" data-id="${g.id}">
      <div class="group-card-name">👥 ${escHtml(g.name)}</div>
      <div class="group-card-meta">${g.members.length} members · ${g.expenses.length} expenses</div>
      <div class="group-card-total">₹${fmt(total)} total</div>
    </div>`;
  }).join('');

  container.querySelectorAll('.group-card').forEach(card =>
    card.addEventListener('click', () => renderGroupDetail(card.dataset.id)));
}

function renderGroupDetail(groupId) {
  const g = getGroup(groupId);
  if (!g) return;
  const detail = document.getElementById('groupDetail');
  detail.classList.remove('hidden');

  const balances = computeBalances(g);
  const transactions = minimizeTransactions(balances);

  detail.innerHTML = `
  <div class="group-detail-header">
    <h2>👥 ${escHtml(g.name)}</h2>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap;">
      <button class="btn-primary" id="addGExpBtn">+ Add Expense</button>
      <button class="btn-danger btn-sm" id="delGroupBtn">Delete Group</button>
    </div>
  </div>

  <div class="members-row">
    ${g.members.map(m => `<span class="member-chip">${escHtml(m)}</span>`).join('')}
  </div>

  <h3 style="margin:.6rem 0 .5rem;font-size:.93rem;">Group Expenses</h3>
  ${g.expenses.length ? `
  <table class="balance-table">
    <thead><tr><th>Description</th><th>Amount</th><th>Paid By</th><th>Date</th></tr></thead>
    <tbody>
    ${g.expenses.map(exp => `
      <tr>
        <td>${escHtml(exp.description)}</td>
        <td>₹${fmt(exp.amount)}</td>
        <td>${escHtml(exp.paidBy)}</td>
        <td>${formatDate(exp.date)}</td>
      </tr>`).join('')}
    </tbody>
  </table>` : '<p class="text-muted" style="font-size:.85rem;margin:.4rem 0 .8rem;">No expenses yet.</p>'}

  <h3 style="margin:.8rem 0 .5rem;font-size:.93rem;">Member Balances</h3>
  <table class="balance-table">
    <thead><tr><th>Member</th><th>Paid</th><th>Share</th><th>Balance</th></tr></thead>
    <tbody>
    ${g.members.map(m => {
      const paid  = balances[m]?.paid || 0;
      const share = balances[m]?.share || 0;
      const bal   = paid - share;
      return `<tr>
        <td>${escHtml(m)}</td>
        <td>₹${fmt(paid)}</td>
        <td>₹${fmt(share)}</td>
        <td class="${bal >= 0 ? 'bal-positive' : 'bal-negative'}">${bal >= 0 ? '+' : ''}₹${fmt(Math.abs(bal))}</td>
      </tr>`;
    }).join('')}
    </tbody>
  </table>

  <h3 style="margin:.8rem 0 .5rem;font-size:.93rem;">Settlement Plan</h3>
  ${transactions.length
    ? transactions.map(t => `
      <div class="settlement-row" style="margin:.3rem 0;">
        <span>${escHtml(t.from)}</span>
        <span class="settle-arrow">→</span>
        <span>${escHtml(t.to)}</span>
        <span class="settle-amount">₹${fmt(t.amount)}</span>
        <button class="btn-secondary btn-sm mark-settled" data-from="${t.from}" data-to="${t.to}" data-gid="${g.id}">Mark Settled</button>
      </div>`).join('')
    : '<p class="text-green" style="font-size:.85rem;">✓ All settled!</p>'}
  `;

  detail.querySelector('#addGExpBtn').addEventListener('click', () => openGroupExpenseModal(groupId));
  detail.querySelector('#delGroupBtn').addEventListener('click', () => {
    if (confirm(`Delete group "${g.name}"? This cannot be undone.`)) {
      deleteGroup(groupId);
      detail.classList.add('hidden');
      renderGroupList();
      renderSettlements();
      showToast('Group deleted');
    }
  });
  detail.querySelectorAll('.mark-settled').forEach(btn =>
    btn.addEventListener('click', () => {
      markSettled(btn.dataset.gid, btn.dataset.from, btn.dataset.to);
      renderGroupDetail(btn.dataset.gid);
      renderSettlements();
      showToast('Marked as settled ✓');
    }));

  detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openGroupExpenseModal(groupId) {
  const g = getGroup(groupId);
  if (!g) return;
  document.getElementById('gExpGroupId').value = groupId;
  document.getElementById('gExpDate').value = todayISO();
  const sel = document.getElementById('gExpPaidBy');
  sel.innerHTML = g.members.map(m => `<option value="${escHtml(m)}">${escHtml(m)}</option>`).join('');
  document.getElementById('groupExpenseForm').reset();
  document.getElementById('gExpGroupId').value = groupId;
  document.getElementById('gExpDate').value = todayISO();
  sel.innerHTML = g.members.map(m => `<option value="${escHtml(m)}">${escHtml(m)}</option>`).join('');
  openModal('groupExpenseModal');
}

function onGroupExpenseAdd(e) {
  e.preventDefault();
  const groupId = document.getElementById('gExpGroupId').value;
  const exp = {
    description: document.getElementById('gExpDesc').value.trim(),
    amount: parseFloat(document.getElementById('gExpAmount').value),
    paidBy: document.getElementById('gExpPaidBy').value,
    date: document.getElementById('gExpDate').value,
  };
  addGroupExpense(groupId, exp);
  closeModal('groupExpenseModal');
  document.getElementById('groupExpenseForm').reset();
  renderGroupDetail(groupId);
  renderSettlements();
  showToast('Group expense added ✓');
}

/* ── Balance computation ── */
function computeBalances(group) {
  const n = group.members.length;
  const balances = {};
  group.members.forEach(m => { balances[m] = { paid: 0, share: 0 }; });
  group.expenses.forEach(exp => {
    balances[exp.paidBy].paid += exp.amount;
    const perPerson = exp.amount / n;
    group.members.forEach(m => { balances[m].share += perPerson; });
  });
  return balances;
}

/* Greedy debt minimization */
function minimizeTransactions(balances) {
  const credits = [], debts = [];
  for (const [person, bal] of Object.entries(balances)) {
    const net = bal.paid - bal.share;
    if (net > 0.005)       credits.push({ person, amount: net });
    else if (net < -0.005) debts.push({ person, amount: -net });
  }
  const txns = [];
  let ci = 0, di = 0;
  while (ci < credits.length && di < debts.length) {
    const c = credits[ci], d = debts[di];
    const amount = Math.min(c.amount, d.amount);
    txns.push({ from: d.person, to: c.person, amount: Math.round(amount * 100) / 100 });
    c.amount -= amount;
    d.amount -= amount;
    if (c.amount < 0.005) ci++;
    if (d.amount < 0.005) di++;
  }
  return txns;
}
