/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — login.js (เข้าสู่ระบบ / สมัครสมาชิก)
   หมายเหตุ: เป็นหน้าสาธิต ยังไม่เชื่อมระบบสมาชิกจริง
   ?mode=register เปิดหน้าสมัครสมาชิก · ?role=seller เลือกบัญชีผู้ขาย
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  const { $, $$, esc, P, store } = O;

  const u = new URLSearchParams(location.search);
  let mode = u.get('mode') === 'register' ? 'register' : 'login';
  let role = u.get('role') === 'seller' ? 'seller' : 'buyer';

  /* ---------------- บัญชีผู้ใช้ (สาธิต เก็บในเบราว์เซอร์) ----------------
     บัญชีทดลอง: ผู้ซื้อ  somchai@outlet.demo หรือ 0812345678  รหัสผ่าน Outlet2569
     หมายเหตุ: ระบบจริงต้องตรวจสอบรหัสผ่านที่เซิร์ฟเวอร์ ห้ามเก็บรหัสผ่านในเบราว์เซอร์ */
  const DEMO = [{ name: 'สมชาย ใจดี', ids: ['somchai@outlet.demo', '0812345678'], pw: 'Outlet2569', role: 'buyer' },
    { name: 'ศพส.บางละมุง', ids: ['seller@outlet.demo', 'LP-SELLER-01'], pw: 'Outlet2569', role: 'seller' },
    { name: 'สุดา มีสุข', ids: ['staff@outlet.demo'], pw: 'Outlet2569', role: 'staff' }];
  const normId = (s) => s.trim().toLowerCase().replace(/[\s-]/g, '');
  const accounts = () => DEMO.concat(store.get('accounts', []));
  const findAcc = (id) => accounts().find((a) => a.ids.some((x) => normId(x) === normId(id)));

  const I = {
    user: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 20.5c1.3-4 4.3-6 8-6s6.7 2 8 6z" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="currentColor"/><rect x="10" y="17.5" width="4" height="1.4" rx=".7" fill="#fff"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2.5 12S6 5.5 12 5.5c2 0 3.7.7 5.1 1.7M21.5 12S18 18.5 12 18.5c-2 0-3.7-.7-5.1-1.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17"/></svg>'
  };
  const field = (id, label, icon, input, eye = false) => `
    <label class="lg__lbl" for="${id}"><span class="lg__lic">${icon}</span>${label}</label>
    <div class="lg__in">${input}${eye ? `<button type="button" class="lg__eye" data-eye="${id}" aria-label="แสดงรหัสผ่าน" aria-pressed="false">${I.eyeOff}</button>` : ''}</div>`;

  function render() {
    if (mode === 'register' && role === 'seller') { location.href = 'seller-register.html'; return; }
    const reg = mode === 'register';
    const who = role === 'seller' ? 'ผู้ขาย' : 'ผู้ซื้อ';
    $('#lgTitle').textContent = reg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
    $('#lgSub').textContent = reg
      ? (role === 'seller' ? 'สำหรับผู้สูงอายุ ลูกหนี้กองทุน และชมรม/องค์กรที่ได้รับการสนับสนุน เจ้าหน้าที่จะติดต่อกลับเพื่อยืนยันตัวตน' : 'สร้างบัญชีผู้ซื้อเพื่อติดตามคำสั่งซื้อและแชทกับผู้ขาย')
      : `กรุณากรอกชื่อผู้ใช้งานและรหัสผ่านเพื่อเข้าสู่ระบบ${who}`;
    $('#lgFields').innerHTML = reg
      ? field('fName', 'ชื่อ–นามสกุล', I.user, '<input id="fName" name="name" autocomplete="name" placeholder="เช่น สมชาย ใจดี" required>') +
        field('fId', 'เบอร์โทรศัพท์ หรืออีเมล', I.phone, '<input id="fId" name="id" autocomplete="username" inputmode="email" placeholder="08x-xxx-xxxx หรือ name@email.com" required>') +
        field('fPw', 'รหัสผ่าน', I.lock, '<input id="fPw" name="pw" type="password" autocomplete="new-password" placeholder="อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข" required>', true) +
        `<ul class="lg__rules" id="pwRules"><li data-r="len">อย่างน้อย 8 ตัวอักษร</li><li data-r="mix">มีทั้งตัวอักษรและตัวเลข</li></ul>` +
        field('fPw2', 'ยืนยันรหัสผ่าน', I.lock, '<input id="fPw2" name="pw2" type="password" autocomplete="new-password" placeholder="กรอกรหัสผ่านอีกครั้ง" required>', true) +
        `<label class="lg__check"><input type="checkbox" id="fConsent"><span>ยอมรับ<a href="#" data-toast="หน้านโยบายจะเปิดให้อ่านเร็ว ๆ นี้">ข้อตกลงการใช้งาน</a>และ<a href="#" data-toast="หน้านโยบายจะเปิดให้อ่านเร็ว ๆ นี้">นโยบายคุ้มครองข้อมูลส่วนบุคคล</a></span></label>`
      : field('fId', 'ชื่อผู้ใช้งาน', I.user, `<input id="fId" name="id" autocomplete="username" placeholder="${role === 'seller' ? 'รหัสผู้ขาย หรือเลขบัตรประชาชน' : 'เบอร์โทรศัพท์ หรืออีเมล'}" required>`) +
        field('fPw', 'รหัสผ่าน', I.lock, '<input id="fPw" name="pw" type="password" autocomplete="current-password" placeholder="รหัสผ่าน" required>', true) +
        `<div class="lg__row"><label class="lg__check"><input type="checkbox" id="fRemember"><span>จำฉันไว้ในระบบ</span></label><a class="lg__forgot" href="#" data-toast="ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่เบอร์โทรศัพท์หรืออีเมลที่ลงทะเบียนไว้">ลืมรหัสผ่าน?</a></div>`;
    $('#lgSubmit').textContent = reg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
    $('#lgOr').hidden = $('#lgSocial').hidden = reg || role === 'seller';
    $('#lgSwitchQ').textContent = reg ? 'มีบัญชีอยู่แล้ว?' : (role === 'seller' ? 'ยังไม่ได้เป็นผู้ขาย?' : 'ท่านยังไม่มีบัญชี?');
    $('#lgSwitchA').textContent = reg ? 'เข้าสู่ระบบ' : (role === 'seller' ? 'สมัครเป็นผู้ขาย' : 'สมัครสมาชิก');
    $$('[data-role]').forEach((b) => b.setAttribute('aria-selected', b.dataset.role === role));
    $('#lgDemo').innerHTML = reg ? '' : (role === 'seller'
      ? 'บัญชีทดลองผู้ขาย: <b>seller@outlet.demo</b> รหัสผ่าน <b>Outlet2569</b> · <a href="admin.html">สำหรับเจ้าหน้าที่กองทุน</a>'
      : 'เจ้าหน้าที่กองทุน? <a href="admin.html">เข้าสู่ระบบเจ้าหน้าที่</a> (บัญชีทดลอง staff@outlet.demo)');
    newCaptcha(); $('#fCap').value = '';
    document.title = `${reg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}${role === 'seller' ? 'ผู้ขาย' : ''} — Outlet กองทุนผู้สูงอายุ`;
    const q = new URLSearchParams(); if (reg) q.set('mode', 'register'); if (role === 'seller') q.set('role', 'seller');
    history.replaceState(null, '', 'login.html' + (q.toString() ? '?' + q : ''));
  }

  /* ---------------- events ---------------- */
  $$('[data-role]').forEach((b) => b.addEventListener('click', () => { role = b.dataset.role; render(); }));
  $('#lgSwitch').addEventListener('click', () => { mode = mode === 'login' ? 'register' : 'login'; render(); $('#fId, #fName') && ($('#fName') || $('#fId')).focus(); });

  /* ---------------- CAPTCHA (ภาพสุ่มจาก canvas ตรวจสอบได้จริงในหน้า) ----------------
     สุ่มรหัส 5 ตัว (ตัด 0/O/1/l/I ที่สับสนง่ายออก) วาดเป็นภาพมีเส้นรบกวน
     รหัสหมดอายุใน 2 นาที · กรอกผิดจะได้รหัสใหม่ทันที
     หมายเหตุ: ระบบจริงควรสร้าง/ตรวจรหัสที่เซิร์ฟเวอร์ หรือใช้บริการอย่าง reCAPTCHA / Cloudflare Turnstile */
  const CH = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let cap = { code: '', exp: 0 };
  function newCaptcha() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const arr = new Uint32Array(5); (window.crypto || window.msCrypto).getRandomValues(arr);
    cap = { code: [...arr].map((n) => CH[n % CH.length]).join(''), exp: Date.now() + 120e3 };
    const cv = $('#capImg'); const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#fff6e7'); bg.addColorStop(1, '#f6e9e6'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cols = ['#7b2b20', '#5e1f16', '#8a6a2e', '#3e7c8c', '#a5483a'];
    for (let i = 0; i < 70; i++) { g.fillStyle = cols[i % 5]; g.globalAlpha = .28; g.beginPath(); g.arc(rnd(0, W), rnd(0, H), rnd(1, 3.4), 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { g.strokeStyle = cols[i % 5]; g.globalAlpha = .45; g.lineWidth = rnd(1.5, 3.2); g.beginPath(); g.moveTo(rnd(0, 30), rnd(10, H - 10)); g.bezierCurveTo(rnd(60, 140), rnd(-20, H + 20), rnd(180, 280), rnd(-20, H + 20), rnd(300, W), rnd(10, H - 10)); g.stroke(); }
    g.globalAlpha = 1; g.textBaseline = 'middle';
    [...cap.code].forEach((c, i) => {
      g.save(); g.translate(38 + i * 62, H / 2 + rnd(-10, 10)); g.rotate(rnd(-.42, .42));
      g.font = `italic 700 ${Math.round(rnd(50, 62))}px Georgia, "Times New Roman", serif`; g.fillStyle = cols[i % 5];
      g.fillText(c, -16, 0); g.restore();
    });
    g.strokeStyle = '#5e1f16'; g.globalAlpha = .55; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, rnd(40, 70)); g.bezierCurveTo(90, rnd(0, H), 240, rnd(0, H), W, rnd(40, 70)); g.stroke(); g.globalAlpha = 1;
    capHint('กรอกตัวอักษร 5 ตัวตามภาพ ตัวพิมพ์เล็ก/ใหญ่ไม่มีผล', false);
  }
  function capHint(t, bad) { const h = $('#capHint'); h.textContent = t; h.classList.toggle('bad', !!bad); $('#cap').classList.toggle('err', !!bad); }
  function checkCaptcha() {
    const v = $('#fCap').value.trim();
    if (!v) { capHint('กรุณากรอกรหัสยืนยัน (CAPTCHA)', true); $('#fCap').focus(); return false; }
    if (Date.now() > cap.exp) { newCaptcha(); $('#fCap').value = ''; capHint('รหัสหมดอายุแล้ว กรุณากรอกรหัสใหม่ตามภาพ', true); $('#fCap').focus(); return false; }
    if (v.toLowerCase() !== cap.code.toLowerCase()) { newCaptcha(); $('#fCap').value = ''; capHint('รหัสไม่ถูกต้อง ระบบสร้างรหัสใหม่ให้แล้ว กรุณาลองอีกครั้ง', true); $('#fCap').focus(); return false; }
    return true;
  }
  $('#capNew').addEventListener('click', () => { newCaptcha(); $('#fCap').value = ''; $('#fCap').focus(); });
  $('#capSay').addEventListener('click', () => {
    try {
      const say = [...cap.code].map((c) => (/[A-Z]/.test(c) ? 'ตัวใหญ่ ' + c : /[a-z]/.test(c) ? 'ตัวเล็ก ' + c : c)).join(' , ');
      const u = new SpeechSynthesisUtterance(say); u.lang = 'th-TH'; u.rate = .7; speechSynthesis.cancel(); speechSynthesis.speak(u);
      O.toast('กำลังอ่านรหัสยืนยันออกเสียง');
    } catch (e) { O.toast('อุปกรณ์นี้ไม่รองรับการอ่านออกเสียง กรุณากดขอรหัสใหม่'); }
  });
  $('#fCap').addEventListener('input', () => { if ($('#cap').classList.contains('err')) capHint('กรอกตัวอักษร 5 ตัวตามภาพ ตัวพิมพ์เล็ก/ใหญ่ไม่มีผล', false); });

  /* ---------------- OTP (Mockup: แสดงรหัสใน SMS จำลองที่มุมจอ) ---------------- */
  let otp = null;
  const mask = (id) => {
    const v = id.trim();
    if (v.includes('@')) { const [a, b] = v.split('@'); return a.slice(0, 2) + '•••@' + b; }
    const d = v.replace(/\D/g, ''); return d.length >= 9 ? `${d.slice(0, 3)}-xxx-${d.slice(-4)}` : '08x-xxx-5678';
  };
  function startOtp(dest, done) {
    const n = new Uint32Array(2); crypto.getRandomValues(n);
    otp = { code: String(n[0] % 1e6).padStart(6, '0'), ref: [...'ABCDEFGHJKLMNPQRSTUVWXYZ'].sort(() => .5 - Math.random()).slice(0, 4).join(''), exp: Date.now() + 300e3, tries: 0, dest, done, resendAt: Date.now() + 60e3, via: dest.includes('@') ? 'อีเมล' : 'SMS' };
    $('#lgForm').hidden = true; const v = $('#otpView'); v.hidden = false;
    v.innerHTML = `<button type="button" class="otp__back" data-otpback>${'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg>'} กลับ</button>
      <span class="otp__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10 6h4M12 17.5v.1"/><path d="M9.3 11.6l1.8 1.8 3.6-3.7"/></svg></span>
      <h2 class="lg__h" id="otpTitle">ยืนยันตัวตนด้วย OTP</h2>
      <p class="lg__sub">ระบบส่งรหัส OTP 6 หลักทาง${otp.via}ไปที่ <b>${esc(mask(dest))}</b><br>รหัสอ้างอิง (Ref) <b>${otp.ref}</b> · หมดอายุใน <b id="otpExp">05:00</b></p>
      <div class="otp__boxes" role="group" aria-label="รหัส OTP 6 หลัก">${[0, 1, 2, 3, 4, 5].map((i) => `<input inputmode="numeric" pattern="[0-9]*" maxlength="1" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} aria-label="หลักที่ ${i + 1}" data-oi="${i}">`).join('')}</div>
      <p class="otp__err" id="otpErr" role="alert"></p>
      <button type="button" class="pill pill--accent pill--block lg__submit" id="otpGo">ยืนยันรหัส OTP</button>
      <p class="otp__re">ไม่ได้รับรหัส? <button type="button" class="link" id="otpRe" disabled>ส่งอีกครั้ง (<span id="otpCd">60</span>)</button></p>
      <p class="otp__note">หน้าสาธิต: รหัส OTP แสดงในข้อความ${otp.via}จำลองที่มุมจอ ระบบจริงจะส่งไปยังเบอร์/อีเมลที่ลงทะเบียน</p>`;
    sms();
    setTimeout(() => $('[data-oi="0"]').focus(), 80);
    clearInterval(otp.t); otp.t = setInterval(tick, 500); tick();
  }
  function sms() {
    let m = $('#smsMock');
    if (!m) { m = document.createElement('div'); m.id = 'smsMock'; m.className = 'sms'; m.setAttribute('role', 'status'); document.body.appendChild(m); }
    m.innerHTML = `<span class="sms__app" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg></span>
      <span class="sms__b"><span class="sms__h"><b>${otp.via === 'SMS' ? 'ข้อความ · OUTLET-DOP' : 'อีเมล · no-reply@outlet'}</b><small>เมื่อสักครู่</small></span>
      <span>รหัส OTP ของคุณคือ <b class="sms__code">${otp.code}</b> (Ref: ${otp.ref}) ใช้ได้ภายใน 5 นาที ห้ามบอกรหัสนี้แก่ผู้อื่น</span>
      <button type="button" class="sms__fill" data-otpfill>แตะเพื่อกรอกรหัสอัตโนมัติ</button></span>
      <button type="button" class="sms__x" data-smsx aria-label="ปิดข้อความ">✕</button>`;
    m.classList.remove('show'); void m.offsetWidth; setTimeout(() => m.classList.add('show'), 600);
  }
  const hideSms = () => { const m = $('#smsMock'); m && m.classList.remove('show'); };
  function tick() {
    if (!otp) return;
    const left = Math.max(0, otp.exp - Date.now()); const e = $('#otpExp');
    if (e) e.textContent = `${String(Math.floor(left / 60e3)).padStart(2, '0')}:${String(Math.floor(left / 1e3) % 60).padStart(2, '0')}`;
    const r = Math.max(0, Math.ceil((otp.resendAt - Date.now()) / 1e3)); const b = $('#otpRe');
    if (b) { b.disabled = r > 0; b.innerHTML = r > 0 ? `ส่งอีกครั้ง (<span id="otpCd">${r}</span>)` : 'ส่งรหัสอีกครั้ง'; }
  }
  function otpVal() { return $$('[data-oi]').map((i) => i.value).join(''); }
  function otpErr(t) { $('#otpErr').textContent = t; $$('[data-oi]').forEach((i) => i.classList.toggle('bad', !!t)); }
  function verifyOtp() {
    const v = otpVal();
    if (v.length < 6) return otpErr('กรุณากรอกรหัส OTP ให้ครบ 6 หลัก');
    if (Date.now() > otp.exp) return otpErr('รหัส OTP หมดอายุแล้ว กรุณากดส่งรหัสอีกครั้ง');
    if (v !== otp.code) {
      otp.tries += 1;
      if (otp.tries >= 3) { O.toast('กรอกรหัส OTP ผิดเกิน 3 ครั้ง กรุณาเข้าสู่ระบบใหม่'); return backToForm(); }
      $$('[data-oi]').forEach((i) => { i.value = ''; }); $('[data-oi="0"]').focus();
      return otpErr(`รหัส OTP ไม่ถูกต้อง (เหลือ ${3 - otp.tries} ครั้ง)`);
    }
    clearInterval(otp.t); hideSms();
    const go = $('#otpGo'); go.disabled = true; go.textContent = 'ยืนยันสำเร็จ กำลังเข้าสู่ระบบ...';
    const d = otp.done; otp = null; setTimeout(d, 500);
  }
  function backToForm() {
    if (otp) clearInterval(otp.t); otp = null; hideSms();
    $('#otpView').hidden = true; $('#lgForm').hidden = false;
    const b = $('#lgSubmit'); b.disabled = false; b.textContent = mode === 'register' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
    newCaptcha(); $('#fCap').value = '';
  }
  $('#otpView').addEventListener('input', (e) => {
    const i = e.target.closest('[data-oi]'); if (!i) return;
    const digits = i.value.replace(/\D/g, '');
    if (digits.length > 1) { /* วางรหัสทั้งชุด */ const all = $$('[data-oi]'); digits.slice(0, 6).split('').forEach((d, k) => { const t = all[+i.dataset.oi + k]; if (t) t.value = d; }); }
    else i.value = digits;
    otpErr('');
    const nx = $(`[data-oi="${+i.dataset.oi + 1}"]`); if (i.value && nx) nx.focus();
    if (otpVal().length === 6) verifyOtp();
  });
  $('#otpView').addEventListener('keydown', (e) => {
    const i = e.target.closest('[data-oi]'); if (!i) return;
    if (e.key === 'Backspace' && !i.value) { const pv = $(`[data-oi="${+i.dataset.oi - 1}"]`); if (pv) { pv.value = ''; pv.focus(); e.preventDefault(); } }
    if (e.key === 'Enter') verifyOtp();
  });
  $('#otpView').addEventListener('click', (e) => {
    if (e.target.closest('#otpGo')) verifyOtp();
    if (e.target.closest('[data-otpback]')) backToForm();
    if (e.target.closest('#otpRe') && otp) { const n = new Uint32Array(1); crypto.getRandomValues(n); otp.code = String(n[0] % 1e6).padStart(6, '0'); otp.exp = Date.now() + 300e3; otp.resendAt = Date.now() + 60e3; otp.tries = 0; otpErr(''); sms(); tick(); O.toast('ส่งรหัส OTP ใหม่แล้ว รหัสเดิมใช้ไม่ได้'); }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-smsx]')) hideSms();
    if (e.target.closest('[data-otpfill]') && otp) { const all = $$('[data-oi]'); [...otp.code].forEach((d, k) => { all[k].value = d; }); hideSms(); verifyOtp(); }
  });
  $('#lgFields').addEventListener('click', (e) => {
    const b = e.target.closest('[data-eye]'); if (!b) return;
    const inp = $('#' + b.dataset.eye); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; b.innerHTML = show ? I.eye : I.eyeOff;
    b.setAttribute('aria-pressed', show); b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
  });
  $('#lgFields').addEventListener('input', (e) => {
    if (e.target.id !== 'fPw' || mode !== 'register') return;
    const v = e.target.value;
    $('[data-r="len"]').classList.toggle('ok', v.length >= 8);
    $('[data-r="mix"]').classList.toggle('ok', /[a-zA-Zก-๙]/.test(v) && /\d/.test(v));
  });
  $$('[data-social]').forEach((b) => b.addEventListener('click', () => O.toast(`การเข้าสู่ระบบด้วย ${b.dataset.social} จะเปิดใช้งานเมื่อเชื่อมระบบจริง`)));

  function fail(el, msg) {
    if (el) { el.closest('.lg__in') && el.closest('.lg__in').classList.add('err'); el.focus(); }
    O.toast(msg); return false;
  }
  $('#lgForm').addEventListener('input', (e) => { const w = e.target.closest('.lg__in'); if (w) w.classList.remove('err'); });
  $('#lgForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('#fId'), pw = $('#fPw');
    if (mode === 'register') {
      const nm = $('#fName'), pw2 = $('#fPw2');
      if (nm.value.trim().length < 2) return fail(nm, 'กรุณากรอกชื่อ–นามสกุล');
      if (id.value.trim().length < 6) return fail(id, 'กรุณากรอกเบอร์โทรศัพท์หรืออีเมล');
      if (pw.value.length < 8 || !/\d/.test(pw.value) || !/[a-zA-Zก-๙]/.test(pw.value)) return fail(pw, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัว และมีทั้งตัวอักษรและตัวเลข');
      if (pw.value !== pw2.value) return fail(pw2, 'รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      if (!$('#fConsent').checked) return fail(null, 'กรุณายอมรับข้อตกลงและนโยบายคุ้มครองข้อมูลส่วนบุคคล');
      if (findAcc(id.value)) return fail(id, 'เบอร์โทรศัพท์หรืออีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบ');
    } else {
      if (!id.value.trim()) return fail(id, 'กรุณากรอกชื่อผู้ใช้งาน');
      if (!pw.value) return fail(pw, 'กรุณากรอกรหัสผ่าน');
      const acc = findAcc(id.value);
      if (!acc || acc.pw !== pw.value) return fail(pw, 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
      if (acc.role !== role && acc.role !== 'staff') return fail(null, acc.role === 'buyer' ? 'บัญชีนี้เป็นบัญชีผู้ซื้อ กรุณาเลือกแท็บ “ผู้ซื้อ”' : 'บัญชีนี้เป็นบัญชีผู้ขาย กรุณาเลือกแท็บ “ผู้ขาย”');
    }
    if (!checkCaptcha()) return false;

    const name = mode === 'register' ? $('#fName').value.trim().split(/\s+/)[0] : findAcc(id.value).name.split(/\s+/)[0];
    const btn = $('#lgSubmit'); btn.disabled = true; btn.textContent = 'กำลังดำเนินการ...';
    const finish = () => {
      if (role === 'seller' && mode === 'register') {
        btn.disabled = false; btn.textContent = 'สมัครสมาชิก'; render();
        O.toast('ส่งใบสมัครผู้ขายแล้ว เจ้าหน้าที่กองทุนจะติดต่อกลับภายใน 3 วันทำการ');
        return;
      }
      if (mode === 'register') store.set('accounts', store.get('accounts', []).concat([{ name: $('#fName').value.trim(), ids: [id.value.trim()], pw: pw.value, role }]));
      const acc2 = mode === 'register' ? null : findAcc(id.value);
      if (acc2 && acc2.role === 'staff') { location.href = 'admin.html'; return; }
      store.set('user', { name, role });
      if (role === 'seller') { location.href = 'seller.html'; return; }
      store.set('hello', mode === 'register' ? `สมัครสมาชิกสำเร็จ ยินดีต้อนรับคุณ${name}` : `เข้าสู่ระบบแล้ว สวัสดีคุณ${name}`);
      location.href = 'index.html';
    };
    /* ผู้สมัครผู้ขายรอเจ้าหน้าที่ติดต่อกลับ จึงไม่ต้องยืนยัน OTP */
    if (role === 'seller' && mode === 'register') setTimeout(finish, 650);
    else setTimeout(() => startOtp(id.value, finish), 650);
  });

  /* stat strip — ข้อมูลจริงจากรายการสินค้า */
  const sellers = [...new Set(P.map((p) => p.seller))];
  $('#lgStat').textContent = `ผู้ขายนำร่อง ${sellers.length} ร้าน จากทั้ง 4 ภาค`;
  $('#lgFaces').innerHTML = [2, 29, 22].map((id) => `<img src="${O.byId(id).img}" alt="">`).join('');

  if (O.user()) {
    O.toast(`คุณเข้าสู่ระบบอยู่แล้วในชื่อ ${O.user().name}`);
  }
  render();
})();
