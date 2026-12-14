/* storage.js — localStorage wrapper + data models */

const DB = {
  EXPENSES: 'mw_expenses',
  BUDGETS:  'mw_budgets',
  GROUPS:   'mw_groups',
};

function dbGet(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
}
function dbSet(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

/* ── Expense helpers ─── */
function getAllExpenses()      { return dbGet(DB.EXPENSES); }
function saveExpenses(list)    { dbSet(DB.EXPENSES, list); }

function addExpense(exp) {
  const list = getAllExpenses();
  exp.id = Date.now().toString();
  list.unshift(exp);
  saveExpenses(list);
  return exp;
}
function updateExpense(exp) {
  const list = getAllExpenses().map(e => e.id === exp.id ? exp : e);
  saveExpenses(list);
}
function deleteExpense(id) {
  saveExpenses(getAllExpenses().filter(e => e.id !== id));
}

/* ── Budget helpers ─── */
function getAllBudgets()     { return dbGet(DB.BUDGETS); }
function saveBudgets(list)  { dbSet(DB.BUDGETS, list); }

function setBudget(category, amount) {
  const list = getAllBudgets();
  const idx  = list.findIndex(b => b.category === category);
  if (idx >= 0) list[idx].amount = amount;
  else list.push({ category, amount });
  saveBudgets(list);
}
function getBudget(category) {
  return getAllBudgets().find(b => b.category === category) || null;
}

/* ── Group helpers ─── */
function getAllGroups()     { return dbGet(DB.GROUPS); }
function saveGroups(list)  { dbSet(DB.GROUPS, list); }

function createGroup(name, members) {
  const groups = getAllGroups();
  const group = { id: Date.now().toString(), name, members, expenses: [] };
  groups.push(group);
  saveGroups(groups);
  return group;
}
function getGroup(id) { return getAllGroups().find(g => g.id === id); }

function addGroupExpense(groupId, exp) {
  const groups = getAllGroups();
  const g = groups.find(g => g.id === groupId);
  if (!g) return;
  exp.id = Date.now().toString();
  g.expenses.push(exp);
  saveGroups(groups);
  return exp;
}
function markSettled(groupId, from, to) {
  const groups = getAllGroups();
  const g = groups.find(g => g.id === groupId);
  if (!g) return;
  if (!g.settled) g.settled = [];
  g.settled.push({ from, to, date: new Date().toISOString() });
  saveGroups(groups);
}
function deleteGroup(id) {
  saveGroups(getAllGroups().filter(g => g.id !== id));
}
