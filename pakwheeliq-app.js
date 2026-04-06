/**
 * PakWheelIQ — Shared App State
 * localStorage-backed session, credits, verification, history.
 * Include this before any page-level scripts.
 */

const APP_KEY = 'pwiq_state';

const DEFAULT_STATE = {
  user: null,          // { username, initials, email }
  credits: 3,
  verified: false,
  verificationStatus: 'none',  // none | pending | approved
  transactions: [
    { id: 1, icon: '🎁', title: 'Signup bonus', desc: '3 free credits on account creation', delta: +3, date: 'Today' }
  ],
  usageStats: { analyses: 0, compares: 0, aiMessages: 0 },
  joinedDate: null,
};

/* ── inject shared nav styles ── */
(function() {
  if (document.getElementById('pwiq-nav-style')) return;
  const s = document.createElement('style');
  s.id = 'pwiq-nav-style';
  s.textContent = `
    #mainNav { position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:100!important;padding:0 2.5rem!important;height:64px!important;display:flex!important;align-items:center!important;justify-content:space-between!important;background:rgba(9,9,9,0.95)!important;backdrop-filter:blur(20px)!important;border-bottom:1px solid rgba(255,255,255,0.08)!important;box-sizing:border-box!important; }
    #navLinks { display:flex!important;gap:2rem!important;list-style:none!important;margin:0!important;padding:0!important;align-items:center!important; }
    @media(max-width:640px){ #navLinks { display:none!important; } #mainNav { padding:0 1.25rem!important; } }
  `;
  document.head.appendChild(s);
})();


/* ── PERSISTENCE ── */
function loadState() {
  try {
    const raw = localStorage.getItem(APP_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : { ...DEFAULT_STATE };
  } catch { return { ...DEFAULT_STATE }; }
}
function saveState(s) {
  try { localStorage.setItem(APP_KEY, JSON.stringify(s)); } catch {}
}

let _state = loadState();

/* ── GETTERS ── */
const State = {
  get: () => _state,
  user:        () => _state.user,
  credits:     () => _state.credits,
  verified:    () => _state.verified,
  verStatus:   () => _state.verificationStatus,
  transactions:() => _state.transactions,
  usage:       () => _state.usageStats,
  loggedIn:    () => !!_state.user,
};

/* ── MUTATIONS ── */
const Actions = {
  login(username, email) {
    const initials = username.substring(0, 2).toUpperCase();
    _state.user = { username, initials, email };
    if (!_state.joinedDate) _state.joinedDate = new Date().toISOString();
    saveState(_state);
    Events.emit('auth-changed');
    Events.emit('credits-changed');
  },
  logout() {
    _state = { ...DEFAULT_STATE };
    saveState(_state);
    Events.emit('auth-changed');
    Events.emit('credits-changed');
  },
  addCredits(amount, packName, method) {
    _state.credits += amount;
    _state.transactions.unshift({
      id: Date.now(),
      icon: '💰',
      title: packName + ' purchased',
      desc: 'via ' + method,
      delta: +amount,
      date: 'Just now',
    });
    saveState(_state);
    Events.emit('credits-changed');
  },
  spendCredit(type, desc) {
    if (_state.credits <= 0) return false;
    _state.credits -= 1;
    const icons = { analyse: '🧠', compare: '⚖️', chat: '💬' };
    _state.transactions.unshift({
      id: Date.now(),
      icon: icons[type] || '💡',
      title: desc,
      desc: 'AI credit spent',
      delta: -1,
      date: 'Just now',
    });
    _state.usageStats[type === 'analyse' ? 'analyses' : type === 'compare' ? 'compares' : 'aiMessages'] += 1;
    saveState(_state);
    Events.emit('credits-changed');
    return true;
  },
  submitVerification(name, cnicMasked, phone) {
    _state.verificationStatus = 'pending';
    _state.pendingVerification = { name, cnicMasked, phone, submittedAt: new Date().toISOString() };
    saveState(_state);
    // Simulate manual approval after 3 seconds (demo)
    setTimeout(() => Actions.approveVerification(), 3000);
  },
  approveVerification() {
    _state.verified = true;
    _state.verificationStatus = 'approved';
    saveState(_state);
    Events.emit('verification-changed');
  },
};

/* ── EVENTS ── */
const Events = {
  _handlers: {},
  on(event, fn) {
    if (!this._handlers[event]) this._handlers[event] = [];
    this._handlers[event].push(fn);
  },
  emit(event, data) {
    (this._handlers[event] || []).forEach(fn => fn(data));
  },
};

/* ══════════════════════════════════════
   NAV COMPONENT — injected into every page
   ══════════════════════════════════════ */
function buildNav(activePage) {
  const pages = [
    { id: 'deals',     label: 'Deals',     href: 'pakwheeliq-landing.html' },
    { id: 'analyse',   label: 'Analyse',   href: 'pakwheeliq-analyse.html' },
    { id: 'community', label: 'Community', href: 'pakwheeliq-community.html' },
    { id: 'credits',   label: 'Credits',   href: 'pakwheeliq-credits.html' },
  ];

  const linksHTML = pages.map(p => {
    const isOn = p.id === activePage;
    return `<li style="list-style:none;"><a href="${p.href}" style="color:${isOn ? '#E8920A' : '#7A7870'};text-decoration:none;font-size:14px;font-family:'DM Sans',sans-serif;transition:color .2s;" onmouseover="this.style.color='#F0EFE9'" onmouseout="this.style.color='${isOn ? '#E8920A' : '#7A7870'}';">${p.label}</a></li>`;
  }).join('');

  return `
    <a href="pakwheeliq-landing.html" style="display:flex;align-items:center;gap:10px;text-decoration:none;flex-shrink:0;">
      <div style="width:32px;height:32px;background:#E8920A;border-radius:8px;display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-weight:800;font-size:13px;color:#090909;flex-shrink:0;">PW</div>
      <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:17px;color:#F0EFE9;letter-spacing:-0.3px;white-space:nowrap;">PakWheel<em style="font-style:normal;color:#E8920A;">IQ</em></div>
    </a>
    <ul id="navLinks" style="display:flex;gap:2rem;list-style:none;margin:0;padding:0;align-items:center;">${linksHTML}</ul>
    <div id="navRight" style="display:flex;align-items:center;gap:10px;flex-shrink:0;"></div>
  `;
}

function renderNavRight() {
  const el = document.getElementById('navRight');
  if (!el) return;

  if (!State.loggedIn()) {
    el.innerHTML = `
      <button onclick="PWApp.openLogin()" style="background:transparent;border:1px solid rgba(255,255,255,0.12);color:var(--text2);padding:7px 16px;border-radius:8px;font-family:'DM Sans',sans-serif;font-size:14px;cursor:pointer;transition:all .2s;" onmouseover="this.style.color='var(--text)'" onmouseout="this.style.color='var(--text2)'">Sign in</button>
      <button onclick="PWApp.openSignup()" style="background:var(--acc);color:#090909;border:none;padding:8px 18px;border-radius:8px;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:500;cursor:pointer;transition:all .2s;" onmouseover="this.style.background='#FF9F1A'" onmouseout="this.style.background='var(--acc)'">Get started →</button>
    `;
  } else {
    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;background:rgba(232,146,10,0.1);border:1px solid rgba(232,146,10,0.3);border-radius:100px;padding:5px 12px 5px 6px;cursor:pointer;" onclick="PWApp.toggleUserMenu()">
        <div style="width:24px;height:24px;background:var(--acc);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#090909;">${State.user().initials}</div>
        <span style="font-size:13px;color:var(--acc);font-weight:500;" id="navCreditsLabel">${State.credits()} cr</span>
        <span style="font-size:11px;color:var(--text3);">▾</span>
      </div>
      <div id="userMenu" style="display:none;position:absolute;top:60px;right:1.5rem;background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:.5rem;min-width:200px;z-index:300;box-shadow:0 20px 60px rgba(0,0,0,.6);">
        <div style="padding:.6rem .75rem;border-bottom:1px solid var(--border);margin-bottom:.3rem;">
          <div style="font-size:14px;font-weight:500;color:var(--text);">${State.user().username}</div>
          <div style="font-size:12px;color:var(--text2);">${State.user().email}</div>
          <div style="margin-top:4px;display:flex;align-items:center;gap:6px;">
            ${State.verified() ? '<span style="font-size:11px;background:rgba(31,160,107,.12);color:#5DCAA5;border:1px solid rgba(31,160,107,.2);padding:1px 7px;border-radius:4px;">✓ NIC Verified</span>' : '<span style="font-size:11px;color:var(--acc);cursor:pointer;" onclick="PWApp.openNICModal()">Verify NIC →</span>'}
          </div>
        </div>
        <a href="pakwheeliq-credits.html" style="display:flex;align-items:center;gap:10px;padding:.55rem .75rem;border-radius:8px;text-decoration:none;color:var(--text2);font-size:13px;transition:background .15s;" onmouseover="this.style.background='var(--bg3)'" onmouseout="this.style.background=''">
          <span>💰</span><span><strong style="color:var(--text);">${State.credits()} credits</strong> remaining</span>
        </a>
        <a href="pakwheeliq-community.html" style="display:flex;align-items:center;gap:10px;padding:.55rem .75rem;border-radius:8px;text-decoration:none;color:var(--text2);font-size:13px;transition:background .15s;" onmouseover="this.style.background='var(--bg3)'" onmouseout="this.style.background=''">
          <span>🏁</span><span>My communities</span>
        </a>
        <div style="border-top:1px solid var(--border);margin-top:.3rem;padding-top:.3rem;">
          <div onclick="PWApp.logout()" style="display:flex;align-items:center;gap:10px;padding:.55rem .75rem;border-radius:8px;cursor:pointer;color:var(--text2);font-size:13px;transition:background .15s;" onmouseover="this.style.background='var(--bg3)'" onmouseout="this.style.background=''">
            <span>↩</span><span>Sign out</span>
          </div>
        </div>
      </div>
    `;
  }
}

/* ══════════════════════════════════════
   AUTH MODALS
   ══════════════════════════════════════ */
function injectAuthModals() {
  const html = `
  <!-- AUTH OVERLAY -->
  <div id="pwAuthOverlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:500;align-items:center;justify-content:center;padding:1rem;backdrop-filter:blur(6px);" onclick="PWApp._closeAuthOnBg(event)">
    <div id="pwAuthModal" style="background:var(--bg2,#0F0F10);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:2rem;width:100%;max-width:420px;position:relative;transform:translateY(20px) scale(.97);transition:all .3s;">
      <button onclick="PWApp.closeAuth()" style="position:absolute;top:1rem;right:1rem;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);color:rgba(255,255,255,.5);width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;">✕</button>

      <!-- SIGNUP -->
      <div id="pwSignupForm">
        <div style="font-size:11px;font-weight:500;color:#E8920A;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.4rem;">Join PakWheelIQ</div>
        <div style="font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:#F0EFE9;letter-spacing:-.02em;margin-bottom:.3rem;">Create your account</div>
        <div style="font-size:13px;color:#7A7870;margin-bottom:1.5rem;">Get 3 free AI credits on signup. No card required.</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input id="su-username" type="text" placeholder="Username (e.g. AhmedKarachi92)" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='rgba(232,146,10,.35)'" onblur="this.style.borderColor='rgba(255,255,255,.08)'">
          <input id="su-email"    type="email" placeholder="Email address" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='rgba(232,146,10,.35)'" onblur="this.style.borderColor='rgba(255,255,255,.08)'">
          <input id="su-password" type="password" placeholder="Password" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='rgba(232,146,10,.35)'" onblur="this.style.borderColor='rgba(255,255,255,.08)'">
        </div>
        <div id="suError" style="font-size:12px;color:#F09595;margin-top:6px;min-height:16px;"></div>
        <button onclick="PWApp._doSignup()" style="width:100%;margin-top:.75rem;padding:13px;background:#E8920A;color:#090909;border:none;border-radius:10px;font-family:'Syne',sans-serif;font-size:16px;font-weight:800;cursor:pointer;transition:all .2s;" onmouseover="this.style.background='#FF9F1A'" onmouseout="this.style.background='#E8920A'">Create account — free →</button>
        <div style="text-align:center;font-size:13px;color:#7A7870;margin-top:1rem;">Already have an account? <span onclick="PWApp.openLogin()" style="color:#E8920A;cursor:pointer;">Sign in</span></div>
      </div>

      <!-- LOGIN -->
      <div id="pwLoginForm" style="display:none;">
        <div style="font-size:11px;font-weight:500;color:#E8920A;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.4rem;">Welcome back</div>
        <div style="font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:#F0EFE9;letter-spacing:-.02em;margin-bottom:.3rem;">Sign in</div>
        <div style="font-size:13px;color:#7A7870;margin-bottom:1.5rem;">Your credits and history will be restored.</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <input id="li-email"    type="email"    placeholder="Email address" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='rgba(232,146,10,.35)'" onblur="this.style.borderColor='rgba(255,255,255,.08)'">
          <input id="li-password" type="password" placeholder="Password" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='rgba(232,146,10,.35)'" onblur="this.style.borderColor='rgba(255,255,255,.08)'">
        </div>
        <div id="liError" style="font-size:12px;color:#F09595;margin-top:6px;min-height:16px;"></div>
        <button onclick="PWApp._doLogin()" style="width:100%;margin-top:.75rem;padding:13px;background:#E8920A;color:#090909;border:none;border-radius:10px;font-family:'Syne',sans-serif;font-size:16px;font-weight:800;cursor:pointer;transition:all .2s;" onmouseover="this.style.background='#FF9F1A'" onmouseout="this.style.background='#E8920A'">Sign in →</button>
        <div style="text-align:center;font-size:13px;color:#7A7870;margin-top:1rem;">New to PakWheelIQ? <span onclick="PWApp.openSignup()" style="color:#E8920A;cursor:pointer;">Create account</span></div>
      </div>
    </div>
  </div>

  <!-- NIC QUICK MODAL -->
  <div id="pwNICOverlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:500;align-items:center;justify-content:center;padding:1rem;backdrop-filter:blur(6px);" onclick="if(event.target===this)PWApp.closeNICModal()">
    <div style="background:var(--bg2,#0F0F10);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:2rem;width:100%;max-width:440px;position:relative;">
      <button onclick="PWApp.closeNICModal()" style="position:absolute;top:1rem;right:1rem;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);color:rgba(255,255,255,.5);width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;">✕</button>
      <div id="pwNICContent"></div>
    </div>
  </div>

  <!-- TOAST -->
  <div id="pwToast" style="position:fixed;bottom:2rem;left:50%;transform:translateX(-50%) translateY(16px);background:var(--bg2,#0F0F10);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:.7rem 1.25rem;font-size:14px;color:#F0EFE9;z-index:600;opacity:0;pointer-events:none;transition:all .3s;white-space:nowrap;max-width:90vw;text-align:center;font-family:'DM Sans',sans-serif;"></div>
  `;
  const div = document.createElement('div');
  div.innerHTML = html;
  document.body.appendChild(div);

  // Close user menu on outside click
  document.addEventListener('click', e => {
    const menu = document.getElementById('userMenu');
    const trigger = document.getElementById('navRight');
    if (menu && menu.style.display !== 'none' && !menu.contains(e.target) && !trigger.contains(e.target)) {
      menu.style.display = 'none';
    }
  });
}

/* ══════════════════════════════════════
   PUBLIC API  —  window.PWApp
   ══════════════════════════════════════ */
window.PWApp = {
  State, Actions, Events,

  /* Init — call once per page */
  init(activePage) {
    const nav = document.getElementById('mainNav') || document.querySelector('nav');
    if (nav) {
      nav.id = 'mainNav';
      nav.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:100;padding:0 2.5rem;height:64px;display:flex;align-items:center;justify-content:space-between;background:rgba(9,9,9,0.95);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-bottom:1px solid rgba(255,255,255,0.08);box-sizing:border-box;';
      nav.innerHTML = buildNav(activePage);
    }
    injectAuthModals();
    renderNavRight();
    Events.on('auth-changed',         () => { renderNavRight(); if (typeof onAuthChanged === 'function') onAuthChanged(); });
    Events.on('credits-changed',      () => { renderNavRight(); this._syncCreditsUI(); if (typeof onCreditsChanged === 'function') onCreditsChanged(); });
    Events.on('verification-changed', () => { renderNavRight(); if (typeof onVerificationChanged === 'function') onVerificationChanged(); });
    // Animate modal in
    setTimeout(() => {
      const m = document.getElementById('pwAuthModal');
      if (m) m.style.transform = 'translateY(0) scale(1)';
    }, 50);
  },

  _syncCreditsUI() {
    ['navCreditsLabel','navCredits'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = State.credits() + (id === 'navCredits' ? ' credits' : ' cr');
    });
    const balNum = document.getElementById('balanceNum');
    if (balNum) balNum.textContent = State.credits();
    const creditCount = document.getElementById('creditCount');
    if (creditCount) creditCount.textContent = State.credits();
  },

  /* AUTH */
  openSignup() {
    document.getElementById('pwSignupForm').style.display = '';
    document.getElementById('pwLoginForm').style.display = 'none';
    document.getElementById('suError').textContent = '';
    this._showOverlay('pwAuthOverlay');
  },
  openLogin() {
    document.getElementById('pwLoginForm').style.display = '';
    document.getElementById('pwSignupForm').style.display = 'none';
    document.getElementById('liError').textContent = '';
    this._showOverlay('pwAuthOverlay');
  },
  closeAuth() { this._hideOverlay('pwAuthOverlay'); },
  _closeAuthOnBg(e) { if (e.target.id === 'pwAuthOverlay') this.closeAuth(); },

  _doSignup() {
    const username = document.getElementById('su-username').value.trim();
    const email    = document.getElementById('su-email').value.trim();
    const password = document.getElementById('su-password').value;
    if (!username || username.length < 3) { document.getElementById('suError').textContent = 'Username must be at least 3 characters.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById('suError').textContent = 'Enter a valid email address.'; return; }
    if (password.length < 6) { document.getElementById('suError').textContent = 'Password must be at least 6 characters.'; return; }
    Actions.login(username, email);
    this.closeAuth();
    this.toast('🎉 Welcome to PakWheelIQ! You have 3 free credits.', 'green');
  },
  _doLogin() {
    const email    = document.getElementById('li-email').value.trim();
    const password = document.getElementById('li-password').value;
    if (!email || !password) { document.getElementById('liError').textContent = 'Please fill in all fields.'; return; }
    // Demo: accept any valid-looking email + any password
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').substring(0, 20);
    Actions.login(username, email);
    this.closeAuth();
    this.toast('✓ Signed in as ' + username, 'green');
  },
  logout() {
    Actions.logout();
    this.toast('Signed out successfully');
    setTimeout(() => window.location.href = 'pakwheeliq-landing.html', 800);
  },
  toggleUserMenu() {
    const m = document.getElementById('userMenu');
    if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
  },

  /* NIC MODAL */
  openNICModal() {
    if (!State.loggedIn()) { this.openSignup(); return; }
    if (State.verified()) { this.toast('✓ Already verified!', 'green'); return; }
    const ov = document.getElementById('pwNICOverlay');
    const content = document.getElementById('pwNICContent');
    content.innerHTML = this._nicHTML();
    ov.style.display = 'flex';
    setTimeout(() => ov.querySelector('div').style.transform = 'none', 10);
  },
  closeNICModal() {
    const ov = document.getElementById('pwNICOverlay');
    if (ov) ov.style.display = 'none';
  },
  _nicHTML() {
    return `
      <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#F0EFE9;margin-bottom:.3rem;">Verify your CNIC</div>
      <div style="font-size:13px;color:#7A7870;margin-bottom:1.25rem;line-height:1.65;">One-time verification. Your CNIC is stored only as a cryptographic hash — never in plain text. Image deleted after review.</div>
      <div style="background:rgba(55,138,221,.08);border:1px solid rgba(55,138,221,.2);border-radius:9px;padding:.7rem .9rem;font-size:12px;color:#85B7EB;margin-bottom:1rem;">🛡️ We never store your full CNIC. Only a one-way hash is saved to prevent duplicate accounts.</div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="nic-name-q"   type="text"  placeholder="Full name as on CNIC" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;">
        <input id="nic-cnic-q"   type="text"  placeholder="CNIC: XXXXX-XXXXXXX-X" maxlength="15" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;" oninput="let v=this.value.replace(/[^0-9]/g,'');if(v.length>5)v=v.substring(0,5)+'-'+v.substring(5);if(v.length>13)v=v.substring(0,13)+'-'+v.substring(13);this.value=v.substring(0,15)">
        <input id="nic-phone-q"  type="tel"   placeholder="Phone: 03XX-XXXXXXX" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:8px;padding:10px 14px;color:#F0EFE9;font-family:'DM Sans',sans-serif;font-size:14px;outline:none;">
      </div>
      <div id="nicQError" style="font-size:12px;color:#F09595;margin-top:6px;min-height:16px;"></div>
      <button onclick="PWApp._submitNIC()" style="width:100%;margin-top:.9rem;padding:13px;background:#E8920A;color:#090909;border:none;border-radius:10px;font-family:'Syne',sans-serif;font-size:15px;font-weight:800;cursor:pointer;" onmouseover="this.style.background='#FF9F1A'" onmouseout="this.style.background='#E8920A'">Submit for verification →</button>
    `;
  },
  _submitNIC() {
    const name  = document.getElementById('nic-name-q')?.value.trim();
    const cnic  = document.getElementById('nic-cnic-q')?.value.trim();
    const phone = document.getElementById('nic-phone-q')?.value.trim();
    const err   = document.getElementById('nicQError');
    if (!name || !cnic || !phone) { if(err) err.textContent = 'Please fill in all fields.'; return; }
    if (cnic.replace(/[^0-9]/g,'').length !== 13) { if(err) err.textContent = 'CNIC must be 13 digits.'; return; }
    const masked = cnic.substring(0,5) + '-XXXXX' + cnic.slice(-4);
    Actions.submitVerification(name, masked, phone);
    document.getElementById('pwNICContent').innerHTML = `
      <div style="text-align:center;padding:1rem 0;">
        <div style="font-size:48px;margin-bottom:1rem;">⏳</div>
        <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:700;color:#F0EFE9;margin-bottom:.5rem;">Pending approval</div>
        <div style="font-size:13px;color:#7A7870;line-height:1.65;">Our team will review your CNIC within 2–4 hours. You'll be notified when approved.<br><br><span style="color:#E8920A;">(Demo: auto-approving in 3 seconds…)</span></div>
      </div>`;
    setTimeout(() => {
      this.closeNICModal();
      this.toast('✅ NIC verified! Community access unlocked.', 'green');
    }, 3000);
  },

  /* CREDITS */
  requireAuth(cb) {
    if (!State.loggedIn()) { this.openSignup(); return false; }
    cb(); return true;
  },
  requireCredit(type, desc, cb) {
    if (!State.loggedIn()) { this.openSignup(); return false; }
    if (State.credits() <= 0) {
      this.toast('No credits left — buy a pack!', 'red');
      setTimeout(() => window.location.href = 'pakwheeliq-credits.html', 1500);
      return false;
    }
    const ok = Actions.spendCredit(type, desc);
    if (ok) cb();
    return ok;
  },

  /* UTIL */
  _showOverlay(id) { const o = document.getElementById(id); o.style.display = 'flex'; document.body.style.overflow = 'hidden'; },
  _hideOverlay(id) { const o = document.getElementById(id); o.style.display = 'none'; document.body.style.overflow = ''; },
  toast(msg, type = '') {
    const t = document.getElementById('pwToast');
    if (!t) return;
    t.textContent = msg;
    t.style.borderColor = type === 'green' ? 'rgba(31,160,107,.3)' : type === 'red' ? 'rgba(226,75,74,.3)' : 'rgba(255,255,255,.08)';
    t.style.color = type === 'green' ? '#5DCAA5' : type === 'red' ? '#F09595' : '#F0EFE9';
    void t.offsetWidth;
    t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._tid);
    t._tid = setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(16px)'; }, 3200);
  },
};
