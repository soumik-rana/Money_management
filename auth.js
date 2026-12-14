/* auth.js — Login / Register / Logout
 *
 * Credential rules:
 *  • Users are stored as an array in localStorage key "mw_users".
 *  • The FIRST password a user registers with is permanent —
 *    it can never be changed through the UI (by design).
 *  • Current session is kept in sessionStorage key "mw_session"
 *    so it clears automatically when the browser tab is closed.
 */

const AUTH_USERS_KEY   = 'mw_users';
const AUTH_SESSION_KEY = 'mw_session';

/* ── Low-level helpers ─────────────────────── */
function authGetUsers() {
  try { return JSON.parse(localStorage.getItem(AUTH_USERS_KEY)) || []; }
  catch { return []; }
}
function authSaveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

/** Very simple hash — keeps plain-text passwords off localStorage */
function simpleHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16);
}

/* ── Public API ────────────────────────────── */

/**
 * Register a new user.
 * Returns { ok: true } or { ok: false, msg: '...' }.
 * If the userId already exists the ORIGINAL password is kept — no overwrite.
 */
function authRegister(userId, password) {
  const users = authGetUsers();
  const existing = users.find(u => u.id.toLowerCase() === userId.toLowerCase());
  if (existing) {
    return { ok: false, msg: 'User ID already taken. Please choose another.' };
  }
  users.push({ id: userId, hash: simpleHash(password) });
  authSaveUsers(users);
  return { ok: true };
}

/**
 * Login.
 * Returns { ok: true } or { ok: false, msg: '...' }.
 */
function authLogin(userId, password) {
  const users = authGetUsers();
  const user  = users.find(u => u.id.toLowerCase() === userId.toLowerCase());
  if (!user) {
    return { ok: false, msg: 'User ID not found. Please register first.' };
  }
  if (user.hash !== simpleHash(password)) {
    return { ok: false, msg: 'Incorrect password. Please try again.' };
  }
  sessionStorage.setItem(AUTH_SESSION_KEY, user.id);
  return { ok: true, userId: user.id };
}

/** Returns the currently logged-in user ID, or null. */
function authCurrentUser() {
  return sessionStorage.getItem(AUTH_SESSION_KEY) || null;
}

/** Log out the current user. */
function authLogout() {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

/* ── UI Controller ─────────────────────────── */
function initAuth(onLoginSuccess) {
  const screen      = document.getElementById('authScreen');
  const appRoot     = document.getElementById('appRoot');
  const tabs        = document.querySelectorAll('.auth-tab');
  const loginForm   = document.getElementById('loginForm');
  const registerForm= document.getElementById('registerForm');
  const loginErr    = document.getElementById('loginError');
  const registerErr = document.getElementById('registerError');

  /* If already logged in (same tab session), skip straight to app */
  if (authCurrentUser()) {
    showApp(authCurrentUser(), screen, appRoot, onLoginSuccess);
    return;
  }

  /* Tab switching */
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      loginForm.classList.toggle('hidden',    target !== 'login');
      registerForm.classList.toggle('hidden', target !== 'register');
      loginErr.classList.add('hidden');
      registerErr.classList.add('hidden');
    });
  });

  /* Password visibility toggles */
  document.querySelectorAll('.pw-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      inp.type  = inp.type === 'password' ? 'text' : 'password';
      btn.textContent = inp.type === 'password' ? '👁' : '🙈';
    });
  });

  /* Login submit */
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    loginErr.classList.add('hidden');
    const userId   = document.getElementById('loginUserId').value.trim();
    const password = document.getElementById('loginPassword').value;
    const result   = authLogin(userId, password);
    if (!result.ok) {
      loginErr.textContent = result.msg;
      loginErr.classList.remove('hidden');
      return;
    }
    showApp(result.userId, screen, appRoot, onLoginSuccess);
  });

  /* Register submit */
  registerForm.addEventListener('submit', e => {
    e.preventDefault();
    registerErr.classList.add('hidden');
    const userId   = document.getElementById('regUserId').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm  = document.getElementById('regConfirm').value;

    if (userId.length < 3) {
      registerErr.textContent = 'User ID must be at least 3 characters.';
      registerErr.classList.remove('hidden');
      return;
    }
    if (password !== confirm) {
      registerErr.textContent = 'Passwords do not match.';
      registerErr.classList.remove('hidden');
      return;
    }

    const result = authRegister(userId, password);
    if (!result.ok) {
      registerErr.textContent = result.msg;
      registerErr.classList.remove('hidden');
      return;
    }

    /* Auto-login after register */
    authLogin(userId, password);
    showApp(userId, screen, appRoot, onLoginSuccess);
  });
}

/** Hide auth screen, show app, inject user badge + logout button. */
function showApp(userId, screen, appRoot, onLoginSuccess) {
  screen.classList.add('hidden');
  appRoot.classList.remove('hidden');

  /* Show user name + logout in sidebar footer */
  const footer = document.getElementById('sidebarFooter');
  if (footer) {
    footer.innerHTML = `
      <div class="auth-user-badge">
        <span class="auth-user-name">👤 ${escHtml(userId)}</span>
        <button class="btn-logout" id="logoutBtn">Logout</button>
      </div>`;
    document.getElementById('logoutBtn').addEventListener('click', () => {
      if (confirm('Log out of MoneyWise?')) {
        authLogout();
        location.reload();
      }
    });
  }

  if (typeof onLoginSuccess === 'function') onLoginSuccess(userId);
}
