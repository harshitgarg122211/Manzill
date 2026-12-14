/* ===== Manzil – All Logic (Firebase Auth + Firestore) =====
   Settings are in config.js. Login = Firebase Auth (username -> username@manzil.app).
   Data: Firestore  users/{uid}  and  links/all  (links readable only by approved users). */
const FB_URL = 'https://www.gstatic.com/firebasejs/10.14.1/';

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tgLink = () => CFG.ADMIN_TELEGRAM || 'https://t.me/Hellskings';   // admin support (Telegram)
const approvalMsg = name => 'Hello Admin, Please approve my ID: ' + name;
const show = (...ids) => ids.forEach(i => $(i).classList.remove('hidden'));
const hide = (...ids) => ids.forEach(i => $(i).classList.add('hidden'));
const say = (id, text, ok) => { const e = $(id); e.textContent = text; e.className = 'msg ' + (ok ? 'ok' : 'err'); };
const mail = n => `${n}@manzil.app`;
const okName = n => /^[a-z0-9_.]{3,30}$/.test(n);
const isHttps = v => { try { return new URL(v).protocol === 'https:'; } catch { return false; } };
const ERR = {
  'auth/email-already-in-use': '❌ Username already exists.',
  'auth/requires-recent-login': '⚠️ Logout karke dobara login karo, phir try karo.',
  'auth/weak-password': '❌ Password kam se kam 6 characters ka rakho.',
  'auth/invalid-credential': '❌ Wrong username or password.',
  'auth/wrong-password': '❌ Wrong password.',
  'auth/user-not-found': '❌ User not found. Register karo.',
  'auth/too-many-requests': '⏳ Bahut attempts. Thodi der baad try karo.',
  'auth/network-request-failed': '📶 Internet check karo.',
  'auth/operation-not-allowed': '⚠️ Firebase mein Email/Password sign-in on karo.',
  'permission-denied': '❌ Permission denied. Firestore rules check karo.'
};
const errMsg = e => ERR[e.code] || '❌ ' + (e.code || e.message);

let tick = 0, fb, me = null, links = {}, unsub = null, goAdmin = false, started = false;

function toast(msg) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function banner(text) {
  const d = document.createElement('div'); d.className = 'warn'; d.textContent = text;
  document.querySelector('main').prepend(d);
}

// ---------- Firebase ----------
async function initFirebase() {
  const c = CFG.FIREBASE;
  if (!c || !c.apiKey || /PASTE/i.test(c.apiKey)) throw new Error('Firebase setup baaki hai: config.js mein firebaseConfig paste karo.');
  const [app, A, F] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${FB_URL}firebase-${m}.js`)));
  const a = app.initializeApp(c);
  fb = { app, A, F, auth: A.getAuth(a), db: F.getFirestore(a) };
}
// Admin = the main admin account OR anyone listed in the "admins" collection
async function isAdminUser(user) {
  if (user.email === CFG.ADMIN_EMAIL) return true;
  try { return (await fb.F.getDoc(fb.F.doc(fb.db, 'admins', user.uid))).exists(); } catch { return false; }
}
async function logout() { try { await fb.A.signOut(fb.auth); } catch {} location.href = 'index.html'; }

// =====================================================
// HOME PAGE
// =====================================================
async function initHome() {
  renderGrid(); $('grid').addEventListener('click', onCardClick); setupMenu();
  const q = new URLSearchParams(location.search);

  if (q.get('request') === 'approve' || q.get('approve') === 'true') {   // shareable request page
    hide('homeCard', 'dash'); show('requestCard');
    $('requestForm').addEventListener('submit', e => { e.preventDefault(); submitAuth('create', 'reqUser', 'reqPass', 'reqMsg'); });
  } else {
    $('openLogin').addEventListener('click', () => { hide('homeCard', 'dash'); show('authCard'); $('username').focus(); });
    $('authForm').addEventListener('submit', e => { e.preventDefault(); submitAuth('login', 'username', 'password', 'authMsg'); });
    $('registerBtn').addEventListener('click', () => submitAuth('create', 'username', 'password', 'authMsg'));
  }
  try { await initFirebase(); } catch (e) { return banner('⚠️ ' + e.message); }
  fb.A.onAuthStateChanged(fb.auth, onUser);
}

async function submitAuth(kind, uId, pId, msgId) {
  if (!fb) return say(msgId, '⏳ Thoda ruko, load ho raha hai...');
  const n = $(uId).value.trim().toLowerCase(), p = $(pId).value;
  if (!okName(n)) return say(msgId, '❌ Username: 3-30 characters, sirf a-z 0-9 _ .');
  goAdmin = true;   // only matters if this login turns out to be an admin
  try {
    const f = kind === 'login' ? fb.A.signInWithEmailAndPassword : fb.A.createUserWithEmailAndPassword;
    await f(fb.auth, mail(n), p);          // onUser() takes over after success
  } catch (e) { say(msgId, errMsg(e)); }
}

// Runs whenever login state changes
async function onUser(user) {
  const t = ++tick;
  if (unsub) { unsub(); unsub = null; }
  me = null;
  if (!user) return;
  const admin = await isAdminUser(user);
  if (t !== tick) return;
  if (admin) {
    if (goAdmin) return location.href = 'admin.html';
    setChip('admin'); hide('authCard', 'requestCard', 'statusCard'); show('homeCard', 'dash');
    $('homeCard').innerHTML = `<a class="promo-btn" href="admin.html"><span class="p-ico">🛠️</span>
      <span class="p-txt"><b>Admin Panel</b><small>Manage users & links</small></span><span class="p-go">➜</span></a>`;
    return;
  }
  const ref = fb.F.doc(fb.db, 'users', user.uid);
  unsub = fb.F.onSnapshot(ref, snap => {      // live: admin's approve shows up instantly
    if (!snap.exists()) {                     // new (or rejected & returning) user -> pending
      fb.F.setDoc(ref, { username: user.email.split('@')[0], approved: false, status: 'pending', createdAt: Date.now(), requestSent: false })
        .catch(e => toast(errMsg(e)));
      return;
    }
    me = snap.data(); renderStatus();
  }, e => toast(errMsg(e)));
}

function isApproved() { return !!(me && me.approved && me.status === 'approved'); }
function setChip(name) { $('chipName').textContent = '@' + name; $('chipAv').textContent = name[0].toUpperCase(); $('menuLogout').classList.remove('hidden'); }

function renderStatus() {
  const card = $('statusCard'), name = me.username;
  setChip(name); hide('homeCard', 'dash', 'authCard', 'requestCard'); show('statusCard');
  const out = '<button id="userLogout" class="btn ghost small">Logout</button>';

  if (isApproved()) {                          // same home page, cards now open their links
    hide('statusCard'); show('homeCard', 'dash');
    $('homeCard').innerHTML = `<div class="promo-btn approved"><span class="p-ico">✅</span>
      <span class="p-txt"><b>Approved</b><small>Welcome, ${esc(name)}! Tap a service to open 🔑</small></span></div>`;
    renderGrid();
    fb.F.getDoc(fb.F.doc(fb.db, 'links', 'all')).then(s => { links = s.exists() ? s.data() : {}; }).catch(() => {});
    return;
  }
  if (me.status === 'blocked') {
    card.innerHTML = `<h2>⛔ Blocked</h2><p class="warn">Your ID has been blocked by the admin.</p>${out}`;
  } else {                                     // pending
    card.innerHTML = `<h2>⏳ Pending</h2><p class="warn">Your ID is Pending Approval</p>
      <button class="btn locked" disabled>🔒 Unlock PW (LOCKED)</button>
      <h3>Request Approval</h3>
      <div class="stack">
        <a id="tgBtn" class="btn tg" href="${tgLink()}" target="_blank" rel="noopener">✈️ Telegram Approval Link</a>
        <p class="muted">Button dabane par message copy ho jayega. Telegram mein paste karke bhej do.</p>
        ${me.requestSent ? '<div class="msg ok">✅ Request Sent to Admin</div>' : '<button id="reqBtn" class="btn ghost">📨 Send In-App Request</button>'}
      </div>${out}`;
  }
  $('userLogout').onclick = logout;
  const tb = $('tgBtn');
  if (tb) tb.onclick = () => { navigator.clipboard?.writeText(approvalMsg(name)).then(() => toast('✅ Message copy ho gaya. Telegram mein paste karo.')).catch(() => {}); };
  const rb = $('reqBtn');
  if (rb) rb.onclick = () => fb.F.updateDoc(fb.F.doc(fb.db, 'users', fb.auth.currentUser.uid), { requestSent: true }).catch(e => toast(errMsg(e)));
}

// Dropdown menu (☰)
function setupMenu() {
  const m = $('menu');
  $('menuBtn').addEventListener('click', e => { e.stopPropagation(); m.classList.toggle('hidden'); });
  document.addEventListener('click', () => m.classList.add('hidden'));
  $('menuWa').href = tgLink();
  $('menuLogout').addEventListener('click', () => fb && logout());
}

// Cards grid
function renderGrid() {
  const ok = isApproved();
  $('count').textContent = CFG.ITEMS.length + ' SERVICES';
  $('grid').innerHTML = CFG.ITEMS.map((i, n) => `<article class="pcard" data-i="${n}">
    ${i.tag ? `<span class="ribbon">🔥 ${esc(i.tag)}</span>` : ''}
    <div class="pc-top"><span class="vip">🔒 VIP</span><span class="live"><i></i>LIVE</span></div>
    <div class="pc-ico">${/\.(png|jpe?g|webp|svg|gif)$/i.test(i.icon) ? `<img src="${esc(i.icon)}" alt="${esc(i.name)}">` : esc(i.icon)}</div><h4>${esc(i.name)}</h4>
    <button class="explore">${ok ? 'OPEN' : 'EXPLORE PLANS'} ➜</button></article>`).join('');
}
function onCardClick(e) {
  const card = e.target.closest('.pcard'); if (!card) return;
  if (!isApproved()) { const b = $('openLogin'); return b && b.click(); }
  const link = links['l' + card.dataset.i];
  if (isHttps(link)) location.href = link; else toast('Link abhi set nahi hua. Admin se contact karein.');
}

// =====================================================
// ADMIN PAGE
// =====================================================
let all = [];
async function initAdmin() {
  try { await initFirebase(); } catch (e) { return banner('⚠️ ' + e.message); }
  fb.A.onAuthStateChanged(fb.auth, async user => {
    if (!user || !(await isAdminUser(user))) return location.replace('index.html');   // admins only
    startAdmin(user.email === CFG.ADMIN_EMAIL);
  });
}

function startAdmin(isSuper) {
  if (started) return; started = true;
  $('logout').addEventListener('click', logout);
  setupPwChange();
  if (isSuper) setupAdmins();   // only the main admin can add/remove admins

  // Service links (stored in Firestore, readable only by approved users)
  $('linkList').innerHTML = CFG.ITEMS.map((it, i) => `<label>Service ${i + 1}: ${esc(it.name)}</label><input data-k="l${i}" placeholder="https://...">`).join('');
  const lref = fb.F.doc(fb.db, 'links', 'all');
  fb.F.onSnapshot(lref, s => {
    const d = s.exists() ? s.data() : {};
    document.querySelectorAll('#linkList input').forEach(i => { if (document.activeElement !== i) i.value = d[i.dataset.k] || ''; });
  });
  $('saveLink').addEventListener('click', async () => {
    const o = {}; let bad = false;
    document.querySelectorAll('#linkList input').forEach(i => { const v = i.value.trim(); if (v && !isHttps(v)) bad = true; if (v) o[i.dataset.k] = v; });
    if (bad) return say('linkMsg', '❌ Har link https:// se shuru hona chahiye.');
    try { await fb.F.setDoc(lref, o); say('linkMsg', '✅ Links saved.', true); } catch (e) { say('linkMsg', errMsg(e)); }
  });

  // Approval request link
  $('reqLink').value = new URL('index.html?request=approve', location.href).href;
  $('copyLink').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('reqLink').value); } catch { $('reqLink').select(); document.execCommand('copy'); }
    say('copyMsg', '✅ Link copied.', true);
  });

  // Users (live)
  fb.F.onSnapshot(fb.F.collection(fb.db, 'users'), snap => { all = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderUsers(); }, e => banner(errMsg(e)));
  $('search').addEventListener('input', renderUsers);
  $('userRows').addEventListener('click', async e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const ref = fb.F.doc(fb.db, 'users', b.dataset.id), act = b.dataset.act;
    try {
      if (act === 'approve') await fb.F.updateDoc(ref, { approved: true, status: 'approved' });
      if (act === 'block') await fb.F.updateDoc(ref, { approved: false, status: 'blocked' });
      if (act === 'delete' && confirm(`Delete user "${b.dataset.u}"?`)) await fb.F.deleteDoc(ref);
    } catch (err) { toast(errMsg(err)); }
  });
}

// Change my own password (every admin)
function setupPwChange() {
  $('pwForm').addEventListener('submit', async e => {
    e.preventDefault();
    const user = fb.auth.currentUser;
    try {
      await fb.A.reauthenticateWithCredential(user, fb.A.EmailAuthProvider.credential(user.email, $('oldPass').value));
      await fb.A.updatePassword(user, $('newPass').value);
      say('pwMsg', '✅ Password badal gaya. Agli baar naye password se login karo.', true);
      $('pwForm').reset();
    } catch (err) { say('pwMsg', err.code === 'auth/invalid-credential' ? '❌ Purana password galat hai.' : errMsg(err)); }
  });
}

// Admin accounts (main admin only)
function setupAdmins() {
  show('adminsCard');
  fb.F.onSnapshot(fb.F.collection(fb.db, 'admins'), snap => {
    $('adminRows').innerHTML = snap.docs.map(d => { const a = d.data(); return `<tr><td>${esc(a.username)}</td><td>${new Date(a.createdAt).toLocaleDateString()}</td>
      <td class="acts"><button class="a-del" data-id="${esc(d.id)}" data-u="${esc(a.username)}">Remove</button></td></tr>`; }).join('')
      || '<tr><td colspan="3" class="muted">Abhi koi extra admin nahi.</td></tr>';
  }, e => say('adminMsg', errMsg(e)));
  $('adminRows').addEventListener('click', async e => {
    const b = e.target.closest('button[data-id]'); if (!b || !confirm(`Remove admin "${b.dataset.u}"?`)) return;
    try { await fb.F.deleteDoc(fb.F.doc(fb.db, 'admins', b.dataset.id)); } catch (err) { say('adminMsg', errMsg(err)); }
  });
  $('adminForm').addEventListener('submit', async e => {
    e.preventDefault();
    const n = $('newAdmin').value.trim().toLowerCase(), p = $('newAdminPass').value;
    if (!okName(n)) return say('adminMsg', '❌ Username: 3-30 characters, sirf a-z 0-9 _ .');
    const sa = fb.A.getAuth(fb.app.initializeApp(CFG.FIREBASE, 'sec' + Date.now()));   // 2nd app keeps you logged in
    try {
      const cred = await fb.A.createUserWithEmailAndPassword(sa, mail(n), p);
      await fb.F.setDoc(fb.F.doc(fb.db, 'admins', cred.user.uid), { username: n, createdAt: Date.now() });
      await fb.A.signOut(sa);
      say('adminMsg', `✅ Admin "${n}" ban gaya. Wo login karke admin panel khol sakta hai.`, true);
      $('adminForm').reset();
    } catch (err) { say('adminMsg', errMsg(err)); }
  });
}

function renderUsers() {
  $('sTotal').textContent = all.length;
  $('sPending').textContent = all.filter(u => u.status === 'pending').length;
  $('sApproved').textContent = all.filter(u => u.status === 'approved').length;
  const term = $('search').value.trim().toLowerCase();
  const rows = all.filter(u => (u.username || '').includes(term)).sort((a, b) => b.createdAt - a.createdAt).map(u => `<tr>
    <td>${esc(u.username)} ${u.requestSent ? '<span title="Sent in-app request">📨</span>' : ''}</td>
    <td>🔒 hidden</td>
    <td><span class="badge b-${esc(u.status)}">${esc(u.status)}</span></td>
    <td>${new Date(u.createdAt).toLocaleDateString()}</td>
    <td class="acts">
      <button class="a-ok" data-act="approve" data-id="${esc(u.id)}" data-u="${esc(u.username)}">Approve ✅</button>
      <button class="a-blk" data-act="block" data-id="${esc(u.id)}" data-u="${esc(u.username)}">Block</button>
      <button class="a-del" data-act="delete" data-id="${esc(u.id)}" data-u="${esc(u.username)}">Reject ❌</button>
    </td></tr>`).join('');
  $('userRows').innerHTML = rows || '<tr><td colspan="5" class="muted">No users found.</td></tr>';
}

// ---------- Boot ----------
// 👁️ Show/hide button on every password box
function addPwToggles() {
  document.querySelectorAll('input[type="password"]').forEach(inp => {
    const wrap = document.createElement('div'); wrap.className = 'pw-wrap';
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pw-eye'; b.textContent = '👁️'; b.setAttribute('aria-label', 'Show or hide password');
    b.addEventListener('click', () => { const hidden = inp.type === 'password'; inp.type = hidden ? 'text' : 'password'; b.textContent = hidden ? '🙈' : '👁️'; });
    wrap.appendChild(b);
  });
}

document.addEventListener('DOMContentLoaded', () => { addPwToggles(); document.body.dataset.page === 'admin' ? initAdmin() : initHome(); });
