/* ===== Manzil – All Logic (LocalStorage only) ===== */

// Settings (admin password, WhatsApp number, cards) are in config.js
const USERS_KEY = 'unlock_users';
const LINK_KEY = 'admin_redirect_link';
const SESSION_KEY = 'unlock_session';
const ADMIN_KEY = 'unlock_admin';

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const getUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; } catch { return {}; } };
const saveUsers = u => localStorage.setItem(USERS_KEY, JSON.stringify(u));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = name => `https://wa.me/${CFG.ADMIN_NUMBER}?text=${encodeURIComponent('Hello Admin, Please approve my ID: ' + name)}`;
const show = (...ids) => ids.forEach(i => $(i).classList.remove('hidden'));
const hide = (...ids) => ids.forEach(i => $(i).classList.add('hidden'));
const say = (id, text, ok) => { const e = $(id); e.textContent = text; e.className = 'msg ' + (ok ? 'ok' : 'err'); };

function createUser(username, password) {
  const users = getUsers();
  users[username] = { username, password, approved: false, status: 'pending', createdAt: Date.now(), requestSent: false };
  saveUsers(users);
}

// =====================================================
// HOME PAGE
// =====================================================
function initHome() {
  renderGrid();
  $('grid').addEventListener('click', onCardClick);
  setupMenu();
  const q = new URLSearchParams(location.search);

  // Shareable approval-request page: index.html?request=approve (or ?approve=true)
  if (q.get('request') === 'approve' || q.get('approve') === 'true') {
    hide('homeCard', 'dash'); show('requestCard');
    $('requestForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('reqUser').value.trim(), pass = $('reqPass').value;
      if (getUsers()[name]) return say('reqMsg', 'This username already exists. Pick another one.');
      createUser(name, pass);
      say('reqMsg', '✅ Request created. Status: Pending Approval.', true);
      $('reqResult').innerHTML = `<a class="btn wa" href="${waLink(name)}" target="_blank" rel="noopener">💬 Contact Admin on WhatsApp</a>`;
      $('requestForm').classList.add('hidden');
    });
    return;
  }

  // Already logged in this session
  const s = sessionStorage.getItem(SESSION_KEY);
  if (s && getUsers()[s]) return renderStatus(s);

  $('openLogin').addEventListener('click', () => { hide('homeCard', 'dash'); show('authCard'); $('username').focus(); });

  // Login
  $('authForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('username').value.trim(), pass = $('password').value;
    if (name === CFG.ADMIN_USER) {
      if (pass !== CFG.ADMIN_PASS) return say('authMsg', '❌ Wrong password.');
      sessionStorage.setItem(ADMIN_KEY, '1');
      return location.href = 'admin.html';
    }
    const u = getUsers()[name];
    if (!u) return say('authMsg', '❌ User not found. Tap Register to create an ID.');
    if (u.password !== pass) return say('authMsg', '❌ Wrong password.');
    sessionStorage.setItem(SESSION_KEY, name);
    renderStatus(name);
  });

  // Register
  $('registerBtn').addEventListener('click', () => {
    const name = $('username').value.trim(), pass = $('password').value;
    if (name.length < 3 || pass.length < 4) return say('authMsg', 'Username needs 3+ and password 4+ characters.');
    if (name === CFG.ADMIN_USER || getUsers()[name]) return say('authMsg', '❌ Username already exists.');
    createUser(name, pass);
    sessionStorage.setItem(SESSION_KEY, name);
    renderStatus(name);
  });
}

// Top-bar user chip
function setChip(name) {
  $('menuLogout').classList.remove('hidden'); $('chipName').textContent = '@' + name; $('chipAv').textContent = name[0].toUpperCase(); }

// Dropdown menu (☰)
function setupMenu() {
  const menu = $('menu');
  $('menuBtn').addEventListener('click', e => { e.stopPropagation(); menu.classList.toggle('hidden'); });
  document.addEventListener('click', () => menu.classList.add('hidden'));
  $('menuWa').href = `https://wa.me/${CFG.ADMIN_NUMBER}`;
  if (sessionStorage.getItem(SESSION_KEY)) $('menuLogout').classList.remove('hidden');
  $('menuLogout').addEventListener('click', () => { sessionStorage.removeItem(SESSION_KEY); location.href = 'index.html'; });
}

// Cards grid on the home screen
function isApproved() {
  const n = sessionStorage.getItem(SESSION_KEY), u = n && getUsers()[n];
  return !!(u && u.approved && u.status === 'approved');
}

function renderGrid() {
  const ok = isApproved();
  $('count').textContent = CFG.ITEMS.length + ' SERVICES';
  $('grid').innerHTML = CFG.ITEMS.map((i, n) => `<article class="pcard" data-i="${n}">
    ${i.tag ? `<span class="ribbon">🔥 ${esc(i.tag)}</span>` : ''}
    <div class="pc-top"><span class="vip">🔒 VIP</span><span class="live"><i></i>LIVE</span></div>
    <div class="pc-ico">${/\.(png|jpe?g|webp|svg|gif)$/i.test(i.icon) ? `<img src="${esc(i.icon)}" alt="${esc(i.name)}">` : esc(i.icon)}</div><h4>${esc(i.name)}</h4>
    <button class="explore">${ok ? 'OPEN' : 'EXPLORE PLANS'} ➜</button></article>`).join('');
}

// Card tap: approved users go to the card's link, everyone else gets the login form
function onCardClick(e) {
  const card = e.target.closest('.pcard'); if (!card) return;
  if (!isApproved()) return $('openLogin').click();
  const item = CFG.ITEMS[+card.dataset.i];
  const link = item.link || localStorage.getItem(LINK_KEY);   // config.js link first, admin-panel link as fallback
  if (link && /^https:\/\//i.test(link)) location.href = link;
  else toast('Link abhi set nahi hua. Admin se contact karein.');
}

function toast(msg) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

// Show pending / approved / blocked card
function renderStatus(name) {
  const u = getUsers()[name], card = $('statusCard');
  hide('homeCard', 'dash', 'authCard', 'requestCard'); show('statusCard'); setChip(name);
  const logout = '<button id="userLogout" class="btn ghost small">Logout</button>';

  if (u.status === 'approved' && u.approved) {
    // Approved: same home page (no Unlock button). Tapping a card opens its link.
    hide('statusCard'); show('homeCard', 'dash');
    $('homeCard').innerHTML = `<div class="promo-btn approved"><span class="p-ico">✅</span>
      <span class="p-txt"><b>Approved</b><small>Welcome, ${esc(name)}! Tap a service to open 🔑</small></span></div>`;
    renderGrid();
    return;
  } else if (u.status === 'blocked') {
    card.innerHTML = `<h2>⛔ Blocked</h2><p class="warn">Your ID has been blocked by the admin.</p>${logout}`;
  } else {
    // Pending: locked button + two approval options
    card.innerHTML = `<h2>⏳ Pending</h2><p class="warn">Your ID is Pending Approval</p>
      <button class="btn locked" disabled>🔒 Unlock PW (LOCKED)</button>
      <h3>Request Approval</h3>
      <div class="stack">
        <a class="btn wa" href="${waLink(name)}" target="_blank" rel="noopener">💬 WhatsApp Approval Link</a>
        ${u.requestSent
          ? '<div class="msg ok">✅ Request Sent to Admin</div>'
          : '<button id="reqBtn" class="btn ghost">📨 Send In-App Request</button>'}
      </div>${logout}`;
    const rb = $('reqBtn');
    if (rb) rb.addEventListener('click', () => {
      const users = getUsers(); users[name].requestSent = true; saveUsers(users); renderStatus(name);
    });
  }
  $('userLogout').addEventListener('click', () => { sessionStorage.removeItem(SESSION_KEY); location.href = 'index.html'; });
}

// =====================================================
// ADMIN PAGE
// =====================================================
function initAdmin() {
  // Protect page: only reachable after admin login
  if (sessionStorage.getItem(ADMIN_KEY) !== '1') return location.replace('index.html');

  $('logout').addEventListener('click', () => { sessionStorage.removeItem(ADMIN_KEY); location.href = 'index.html'; });

  // --- Redirect link manager ---
  const showLink = () => $('curLink').textContent = localStorage.getItem(LINK_KEY) || 'not set';
  showLink(); $('linkInput').value = localStorage.getItem(LINK_KEY) || '';
  $('saveLink').addEventListener('click', () => {
    const v = $('linkInput').value.trim();
    let valid = v.startsWith('https://');
    try { new URL(v); } catch { valid = false; }
    if (!valid) return say('linkMsg', '❌ Enter a valid link starting with https://');
    localStorage.setItem(LINK_KEY, v); showLink(); say('linkMsg', '✅ Link saved.', true);
  });

  // --- Approval request link generator ---
  $('reqLink').value = new URL('index.html?request=approve', location.href).href;
  $('copyLink').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('reqLink').value); }
    catch { $('reqLink').select(); document.execCommand('copy'); }
    say('copyMsg', '✅ Link copied.', true);
  });

  // --- User table ---
  $('search').addEventListener('input', renderUsers);
  $('userRows').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const users = getUsers(), name = b.dataset.u, act = b.dataset.act;
    if (!users[name]) return;
    if (act === 'approve') { users[name].approved = true; users[name].status = 'approved'; }
    if (act === 'block') { users[name].approved = false; users[name].status = 'blocked'; }
    if (act === 'delete') { if (!confirm(`Delete user "${name}"?`)) return; delete users[name]; }
    saveUsers(users); renderUsers();
  });
  renderUsers();
}

function renderUsers() {
  const users = Object.values(getUsers());
  $('sTotal').textContent = users.length;
  $('sPending').textContent = users.filter(u => u.status === 'pending').length;
  $('sApproved').textContent = users.filter(u => u.status === 'approved').length;

  const term = $('search').value.trim().toLowerCase();
  const rows = users.filter(u => u.username.toLowerCase().includes(term))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(u => `<tr>
      <td>${esc(u.username)} ${u.requestSent ? '<span title="Sent in-app request">📨</span>' : ''}</td>
      <td>${'•'.repeat(Math.min(u.password.length, 10))}</td>
      <td><span class="badge b-${esc(u.status)}">${esc(u.status)}</span></td>
      <td>${new Date(u.createdAt).toLocaleDateString()}</td>
      <td class="acts">
        <button class="a-ok" data-act="approve" data-u="${esc(u.username)}">Approve ✅</button>
        <button class="a-blk" data-act="block" data-u="${esc(u.username)}">Block</button>
        <button class="a-del" data-act="delete" data-u="${esc(u.username)}">Reject ❌</button>
      </td></tr>`).join('');
  $('userRows').innerHTML = rows || '<tr><td colspan="5" class="muted">No users found.</td></tr>';
}

// ---------- Boot ----------
document.addEventListener('DOMContentLoaded', () => {
  document.body.dataset.page === 'admin' ? initAdmin() : initHome();
});
