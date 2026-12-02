/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — seller-register.js (สมัครเป็นผู้ขาย)
   UX ตาม Prototype: 5 ขั้นตอน
   1 ตรวจสอบสิทธิ์กับระบบกองทุน (Mock API) → 2 ยืนยันตัวตน (ThaiD หรือ OTP + รูปบัตร)
   → 3 ความยินยอม (PDPA) → 4 ตั้งค่าร้านค้า → 5 เสร็จสิ้น
   หมายเหตุ: หน้าสาธิต ข้อมูลเก็บในเบราว์เซอร์ ยังไม่เชื่อม API ของกองทุน/ThaiD จริง
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  const { D, P, $, $$, esc, store, toast } = O;
  const root = $('#regRoot');

  const TYPES = [
    ['org', 'ชมรม/องค์กรที่ได้รับเงินสนับสนุนโครงการ', 'รหัสโครงการ หรือเลขทะเบียนองค์กร', 'เช่น MOCK-PJ-0013'],
    ['debtor', 'ผู้สูงอายุที่เป็นลูกหนี้กองทุน (ระบบกู้ยืมเงินทุนประกอบอาชีพ)', 'เลขบัตรประชาชน 13 หลัก', 'x-xxxx-xxxxx-xx-x'],
    ['member', 'สมาชิกชมรม/องค์กรด้านผู้สูงอายุ', 'เลขบัตรประชาชน 13 หลัก', 'x-xxxx-xxxxx-xx-x'],
    ['elder', 'ผู้สูงอายุสัญชาติไทย อายุ 60 ปีขึ้นไป', 'เลขบัตรประชาชน 13 หลัก', 'x-xxxx-xxxxx-xx-x']
  ];
  const STEPS = ['ตรวจสอบสิทธิ์', 'ยืนยันตัวตน', 'ความยินยอม', 'ตั้งค่าร้าน', 'เสร็จสิ้น'];
  const PROVS = [...new Set(P.map((p) => p.prov))].sort((a, b) => a.localeCompare(b, 'th'));
  const BANKS = ['ธนาคารกรุงไทย', 'ธนาคารออมสิน', 'ธ.ก.ส.', 'ธนาคารกรุงเทพ', 'ธนาคารกสิกรไทย', 'ธนาคารไทยพาณิชย์', 'ธนาคารกรุงศรีอยุธยา'];
  const blank = () => ({ step: 1, type: 'org', id: '', checked: null, verify: 'thaid', verified: false, consent: [true, true, true], pdpa: false,
    shop: { name: '', desc: '', prov: '', cats: [], tel: '', bank: BANKS[0], acct: '', holder: '' } });
  let R = Object.assign(blank(), store.get('sellerReg', {}));
  const save = () => store.set('sellerReg', R);

  /* ---------------- ตรวจเลขบัตรประชาชน (checksum จริงตามสูตรกรมการปกครอง) ---------------- */
  const digits = (s) => s.replace(/\D/g, '');
  function validCID(s) {
    const d = digits(s); if (d.length !== 13) return false;
    const sum = [...d.slice(0, 12)].reduce((a, c, i) => a + +c * (13 - i), 0);
    return (11 - (sum % 11)) % 10 === +d[12];
  }
  const fmtCID = (s) => { const d = digits(s).slice(0, 13); return [d.slice(0, 1), d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d.slice(12)].filter(Boolean).join('-'); };
  /* Mock API: ผลการตรวจสิทธิ์จากระบบกองทุน */
  function mockCheck(type, id) {
    if (type === 'org') {
      if (!/^[A-Za-z]{2,}-?[A-Za-z]*-?\d{3,}$/.test(id.trim())) return { ok: false, msg: 'รูปแบบรหัสไม่ถูกต้อง ตัวอย่างที่ถูกต้อง: MOCK-PJ-0013' };
      return { ok: true, src: 'ระบบขอรับเงินสนับสนุนโครงการ', name: 'ศูนย์พัฒนาการจัดสวัสดิการสังคมผู้สูงอายุปทุมธานี', prov: 'ปทุมธานี', status: 'ได้รับเงินสนับสนุนโครงการ ปีงบประมาณ 2569', tel: '0812345678' };
    }
    if (!validCID(id)) return { ok: false, msg: 'เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง (ลองเลขทดสอบ 1-1017-00230-73-2)' };
    const src = { debtor: 'ระบบให้บริการกู้ยืมเงินทุนประกอบอาชีพ', member: 'ทะเบียนสมาชิกชมรมผู้สูงอายุ', elder: 'ทะเบียนราษฎร (อายุ 60 ปีขึ้นไป)' }[type];
    return { ok: true, src, name: 'นางสมศรี ใจงาม', prov: 'ลำปาง', status: type === 'debtor' ? 'ลูกหนี้กองทุน สถานะชำระปกติ' : type === 'member' ? 'สมาชิกชมรมผู้สูงอายุ อ.เมืองลำปาง' : 'อายุ 67 ปี สัญชาติไทย', tel: '0898765432' };
  }

  /* ---------------- UI pieces ---------------- */
  const ic = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${d}</svg>`;
  const ICO = {
    ok: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    id: ic('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.3"/><path d="M5.8 16.5c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>'),
    phone: ic('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10 18h4"/>'),
    cam: ic('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>'),
    shield: ic('<path d="M12 2.5l7.5 3v5.6c0 4.6-3.2 8.7-7.5 10.4-4.3-1.7-7.5-5.8-7.5-10.4V5.5z"/><path d="M8.6 12l2.4 2.4 4.4-4.6"/>'),
    store: ic('<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16v1.6a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0zM5.5 13v7.5h13V13"/>')
  };
  function qrSVG(seed) {
    let s = seed, cells = '';
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#1f1210"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#1f1210"/>`;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
      if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) continue;
      if (rnd() > .52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="-2 -2 29 29" width="200" height="200" role="img" aria-label="QR Code สำหรับยืนยันตัวตนด้วย ThaiD"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#1f1210">${cells}</g>${finder(0, 0)}${finder(18, 0)}${finder(0, 18)}</svg>`;
  }
  const stepper = () => `<ol class="rg-steps" aria-label="ขั้นตอนการสมัคร">${STEPS.map((t, i) => {
    const n = i + 1, cls = n < R.step ? 'done' : n === R.step ? 'on' : '';
    return `<li class="${cls}" ${n === R.step ? 'aria-current="step"' : ''}><span class="rg-steps__n">${n < R.step ? ICO.ok : n}</span><b>${t}</b></li>`;
  }).join('')}</ol>`;
  const field = (id, label, input, hint = '') => `<div class="rg-f"><label for="${id}">${label}</label>${input}${hint ? `<small class="rg-hint" id="${id}Hint">${hint}</small>` : ''}</div>`;
  const back = () => `<button type="button" class="pill pill--line" data-back>ย้อนกลับ</button>`;

  /* ---------------- steps ---------------- */
  function step1() {
    const t = TYPES.find((x) => x[0] === R.type);
    const c = R.checked;
    return `<h2 class="rg-h">ตรวจสอบสิทธิ์การเป็นผู้ขาย</h2>
      <p class="rg-sub">ผู้ขายต้องมีข้อมูลในระบบให้บริการกู้ยืมเงินทุนประกอบอาชีพ หรือระบบขอรับเงินสนับสนุนโครงการ หรือเป็นผู้สูงอายุสัญชาติไทยอายุ 60 ปีขึ้นไป</p>
      <fieldset class="rg-types"><legend>ประเภทผู้ขาย</legend>${TYPES.map(([k, v]) => `<label class="rg-type ${R.type === k ? 'on' : ''}"><input type="radio" name="rtype" value="${k}" ${R.type === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
      ${field('rId', t[2], `<input id="rId" class="rg-in" value="${esc(R.id)}" placeholder="${t[3]}" autocomplete="off" ${R.type === 'org' ? '' : 'inputmode="numeric"'}>`, R.type === 'org' ? 'เลขทดสอบ: MOCK-PJ-0013' : 'ผู้ขายบุคคลใช้เลขบัตรประชาชน · เลขทดสอบ: 1-1017-00230-73-2')}
      <button type="button" class="pill pill--accent" id="rCheck">ตรวจสอบกับระบบกองทุน (API)</button>
      <div id="rRes" aria-live="polite">${c ? (c.ok ? `<div class="rg-res rg-res--ok"><b>${ICO.ok} พบข้อมูลใน${esc(c.src)} (Mock API)</b><p>ชื่อ: ${esc(c.name)} · จ.${esc(c.prov)}<br>สถานะ: ${esc(c.status)}</p></div>
          <div class="rg-act"><span></span><button type="button" class="pill pill--dark" data-next>ถัดไป: ยืนยันตัวตน</button></div>`
        : `<div class="rg-res rg-res--err"><b>ไม่พบสิทธิ์</b><p>${esc(c.msg)}</p></div>`) : ''}</div>`;
  }
  let otp = null;
  function step2() {
    const th = R.verify === 'thaid';
    return `<h2 class="rg-h">ยืนยันตัวตน</h2><p class="rg-sub">เลือกวิธียืนยันตัวตนของ ${esc(R.checked.name)}</p>
      <div class="rg-ways" role="radiogroup" aria-label="วิธียืนยันตัวตน">
        <button type="button" role="radio" aria-checked="${th}" class="rg-way ${th ? 'on' : ''}" data-way="thaid"><span class="rg-way__ic">${ICO.id}</span><b>ThaiD <em>แนะนำ</em></b><small>สแกน QR ด้วยแอป ThaiD ของกรมการปกครอง</small></button>
        <button type="button" role="radio" aria-checked="${!th}" class="rg-way ${!th ? 'on' : ''}" data-way="otp"><span class="rg-way__ic">${ICO.phone}</span><b>OTP + ถ่ายรูปบัตร</b><small>ส่ง OTP ไปที่เบอร์ในระบบกองทุน และถ่ายรูปบัตรประชาชน</small></button>
      </div>
      ${th ? `<div class="rg-qr">${qrSVG(4242)}<div><b>สแกนด้วยแอป ThaiD</b><p>1. เปิดแอป ThaiD แล้วกด "สแกน QR"<br>2. ยืนยันการให้ข้อมูลกับ Outlet กองทุนผู้สูงอายุ<br>3. กลับมาที่หน้านี้ ระบบจะดำเนินการต่อให้อัตโนมัติ</p>
          <button type="button" class="pill pill--accent" data-sim-thaid>จำลอง: ยืนยันตัวตนสำเร็จ</button></div></div>`
      : `<div class="rg-otp">
          <div class="rg-f"><label>รหัส OTP ส่งไปที่ ${R.checked.tel.slice(0, 3)}-xxx-${R.checked.tel.slice(-4)} (เบอร์ในระบบกองทุน)</label>
            <div class="rg-otprow"><div class="otp__boxes rg-otpbox">${[0, 1, 2, 3, 4, 5].map((i) => `<input inputmode="numeric" maxlength="1" aria-label="OTP หลักที่ ${i + 1}" data-oi="${i}" value="${(otp && otp.typed && otp.typed[i]) || ''}">`).join('')}</div>
            <button type="button" class="pill pill--line" id="rSendOtp">${otp ? 'ส่งรหัสอีกครั้ง' : 'ขอรหัส OTP'}</button></div>
            <small class="rg-hint" id="rOtpMsg">${otp ? `ส่งรหัสแล้ว (Ref: ${otp.ref}) · หน้าสาธิต: รหัสคือ <b>${otp.code}</b>` : 'กด "ขอรหัส OTP" เพื่อรับรหัส 6 หลัก'}</small></div>
          <div class="rg-f"><label>รูปถ่ายบัตรประชาชน (ด้านหน้า)</label>
            <label class="rg-drop" for="rCard">${R.cardImg ? `<img src="${R.cardImg}" alt="รูปบัตรประชาชนที่อัปโหลด">` : `${ICO.cam}<b>ถ่ายรูปหรือเลือกไฟล์</b><small>JPG/PNG ไม่เกิน 5MB · เห็นข้อมูลชัดเจน ไม่มีแสงสะท้อน</small>`}</label>
            <input type="file" id="rCard" accept="image/*" capture="environment" hidden></div>
          <div class="rg-act">${back()}<button type="button" class="pill pill--dark" id="rOtpGo">ยืนยันตัวตน</button></div></div>`}
      ${th ? `<div class="rg-act">${back()}<span></span></div>` : ''}`;
  }
  function step3() {
    const all = R.pdpa && R.consent.every(Boolean);
    return `<h2 class="rg-h">ความยินยอม (Consent)</h2><p class="rg-sub">เพื่ออนุญาตให้นำข้อมูลไปเผยแพร่ในฐานะ "ผู้ขาย" บนระบบ Outlet กองทุนผู้สูงอายุ</p>
      <div class="rg-terms" tabindex="0" aria-label="ข้อความความยินยอม">ข้าพเจ้ายินยอมให้กรมกิจการผู้สูงอายุ เก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคล ได้แก่ ชื่อร้าน ชื่อ–นามสกุล จังหวัด เบอร์ติดต่อ และรูปภาพสินค้า เพื่อเผยแพร่บนระบบจำหน่ายสินค้าและบริการ (Outlet) กองทุนผู้สูงอายุ รวมถึงการชำระเงินและการจัดส่ง ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562
        <br><br>ข้อมูลจะถูกเก็บรักษาตลอดระยะเวลาที่เป็นผู้ขาย และไม่เกิน 5 ปีนับจากวันที่ปิดร้านค้า ข้าพเจ้าสามารถขอเข้าถึง แก้ไข หรือเพิกถอนความยินยอมได้ตลอดเวลา ผ่านเมนูบัญชีของฉัน หรือโทร 02-354-6100 การเพิกถอนความยินยอมอาจทำให้ไม่สามารถขายสินค้าบนระบบได้</div>
      <label class="rg-check rg-check--main"><input type="checkbox" data-pdpa ${R.pdpa ? 'checked' : ''}><span><b>ข้าพเจ้าได้อ่านและยอมรับนโยบายคุ้มครองข้อมูลส่วนบุคคล</b> (จำเป็น)</span></label>
      ${['ยินยอมให้เผยแพร่ชื่อร้านและข้อมูลสินค้า', 'ยินยอมให้แสดงจังหวัดที่ตั้งร้าน', 'ยินยอมให้ลูกค้าติดต่อผ่านแชทในระบบ'].map((x, i) => `<label class="rg-check"><input type="checkbox" data-consent="${i}" ${R.consent[i] ? 'checked' : ''}><span>${x}</span></label>`).join('')}
      <div class="rg-act">${back()}<button type="button" class="pill pill--dark" data-next ${all ? '' : 'disabled'}>ยอมรับและดำเนินการต่อ</button></div>
      ${all ? '' : '<p class="rg-hint rg-hint--r">ต้องยอมรับนโยบายและความยินยอมทุกข้อจึงจะเปิดร้านได้</p>'}`;
  }
  function step4() {
    const s = R.shop;
    if (!s.name) { s.name = R.checked.name; s.prov = R.checked.prov; s.tel = R.checked.tel; s.holder = R.checked.name; }
    return `<h2 class="rg-h">ตั้งค่าร้านค้า</h2><p class="rg-sub">ข้อมูลนี้จะแสดงต่อผู้ซื้อ แก้ไขภายหลังได้ที่หลังร้าน</p>
      <form id="rShop" novalidate>
      <div class="rg-grid">
        ${field('sName', 'ชื่อร้าน <i>*</i>', `<input id="sName" class="rg-in" value="${esc(s.name)}" maxlength="80" required>`)}
        ${field('sProv', 'จังหวัดที่ตั้งร้าน <i>*</i>', `<select id="sProv" class="rg-in">${PROVS.concat(PROVS.includes(s.prov) ? [] : [s.prov]).map((p) => `<option ${p === s.prov ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>`)}
      </div>
      ${field('sDesc', 'คำอธิบายร้าน', `<textarea id="sDesc" class="rg-in" rows="3" maxlength="300" placeholder="เช่น งานจักสานและผ้าทอมือโดยกลุ่มผู้สูงอายุ ส่งตรงจากชุมชน">${esc(s.desc)}</textarea>`, `<span id="sDescN">${s.desc.length}</span>/300 ตัวอักษร`)}
      <div class="rg-f"><span class="rg-lbl">หมวดสินค้าที่ขาย <i>*</i></span><div class="rg-cats">${Object.entries(D.categories).map(([k, v]) => `<label class="rg-cat"><input type="checkbox" value="${k}" data-cat ${s.cats.includes(k) ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></div>
      <div class="rg-grid">
        ${field('sTel', 'เบอร์ติดต่อร้าน <i>*</i>', `<input id="sTel" class="rg-in" value="${esc(s.tel)}" inputmode="tel" maxlength="12">`)}
        ${field('sBank', 'บัญชีรับเงิน <i>*</i>', `<select id="sBank" class="rg-in">${BANKS.map((b) => `<option ${b === s.bank ? 'selected' : ''}>${b}</option>`).join('')}</select>`)}
        ${field('sAcct', 'เลขบัญชี <i>*</i>', `<input id="sAcct" class="rg-in" value="${esc(s.acct)}" inputmode="numeric" maxlength="15" placeholder="10–12 หลัก">`)}
        ${field('sHolder', 'ชื่อบัญชี <i>*</i>', `<input id="sHolder" class="rg-in" value="${esc(s.holder)}">`, 'ต้องตรงกับชื่อผู้ขายในระบบกองทุน')}
      </div>
      <div class="rg-act">${back()}<button type="submit" class="pill pill--accent">เปิดร้านค้า</button></div></form>`;
  }
  function step5() {
    const s = R.shop;
    return `<div class="rg-done"><span class="rg-done__ic">${ICO.ok}</span><h2 class="rg-h">เปิดร้านค้าเรียบร้อย</h2>
      <p class="rg-sub">ร้าน <b>${esc(s.name)}</b> พร้อมขายแล้ว เจ้าหน้าที่กองทุนจะติดต่อกลับภายใน 3 วันทำการเพื่อช่วยนำสินค้าเข้าระบบ</p>
      <dl class="rg-sum"><div><dt>ประเภทผู้ขาย</dt><dd>${esc(TYPES.find((x) => x[0] === R.type)[1])}</dd></div><div><dt>จังหวัด</dt><dd>${esc(s.prov)}</dd></div>
        <div><dt>หมวดสินค้า</dt><dd>${s.cats.map((c) => D.categories[c]).join(', ')}</dd></div><div><dt>บัญชีรับเงิน</dt><dd>${esc(s.bank)} xxx-x-x${esc(digits(s.acct).slice(-4))}</dd></div></dl>
      <div class="rg-act rg-act--c"><a class="pill pill--accent" href="index.html">กลับหน้าร้าน</a><a class="pill pill--line" href="seller.html?add=1#s-products">เพิ่มสินค้าแรก</a><a class="pill pill--line" href="seller.html">ไปหลังร้าน</a><button type="button" class="pill pill--line" data-reset>เริ่มใหม่ (สาธิต)</button></div></div>`;
  }

  function render(focus) {
    const body = [step1, step2, step3, step4, step5][R.step - 1]();
    root.innerHTML = `<div class="rg-in-wrap">
      <div class="rg-main"><div class="ocard rg-card">${stepper()}<div class="rg-body">${body}</div></div>
        <p class="rg-have">มีร้านค้าแล้ว? <a href="login.html?role=seller">เข้าสู่ระบบผู้ขาย</a></p></div>
      <aside class="rg-side">
        <section class="ocard"><h3 class="ocard__h">ใครสมัครได้บ้าง</h3><ul class="rg-ul"><li>ผู้สูงอายุที่เป็นลูกหนี้กองทุนผู้สูงอายุ</li><li>ชมรม/องค์กรที่ได้รับเงินสนับสนุนโครงการจากกองทุน</li><li>สมาชิกชมรม/องค์กรด้านผู้สูงอายุ</li><li>ผู้สูงอายุสัญชาติไทย อายุ 60 ปีขึ้นไป</li></ul></section>
        <section class="ocard"><h3 class="ocard__h">สิ่งที่ต้องเตรียม</h3><ul class="rg-ul"><li>บัตรประชาชน หรือแอป ThaiD</li><li>เลขทะเบียนองค์กร / รหัสโครงการ (กรณีชมรม/องค์กร)</li><li>เบอร์โทรศัพท์สำหรับรับ OTP</li><li>บัญชีธนาคารสำหรับรับเงิน</li></ul></section>
        <section class="ocard rg-perk"><h3 class="ocard__h">ขายบน Outlet ได้อะไร</h3><ul class="rg-ul"><li>ไม่มีค่าธรรมเนียมเปิดร้าน</li><li>รับเงินผ่าน Thai QR ตรวจสอบได้ทุกรายการ</li><li>เครื่องมือทำสื่อโฆษณาสินค้าเอง</li><li>เจ้าหน้าที่ช่วยนำสินค้าเข้าระบบ</li></ul><p class="muted-sm">ต้องการความช่วยเหลือ โทร <a href="tel:023546100">02-354-6100</a> ถึง 6106</p></section>
      </aside></div>`;
    save();
    if (focus) { const h = $('.rg-h', root); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } root.scrollIntoView({ behavior: O.smooth(), block: 'start' }); }
  }
  const goStep = (n) => { R.step = n; render(true); };

  /* ---------------- events ---------------- */
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'rtype') { R.type = t.value; R.checked = null; R.id = ''; render(); $('#rId').focus(); }
    if (t.matches('[data-consent]')) { R.consent[+t.dataset.consent] = t.checked; render(); }
    if (t.matches('[data-pdpa]')) { R.pdpa = t.checked; render(); }
    if (t.matches('[data-cat]')) { const c = t.value; R.shop.cats = t.checked ? R.shop.cats.concat(c) : R.shop.cats.filter((x) => x !== c); save(); }
    if (t.id === 'rCard' && t.files[0]) {
      const f = t.files[0]; if (f.size > 5e6) { toast('ไฟล์ใหญ่เกิน 5MB กรุณาเลือกรูปใหม่'); return; }
      const rd = new FileReader(); rd.onload = () => { R.cardImg = rd.result; try { save(); } catch (er) { /* ภาพใหญ่เกินที่เก็บได้ */ } render(); }; rd.readAsDataURL(f);
    }
  });
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'rId') { if (R.type !== 'org') { const p = t.selectionStart; t.value = fmtCID(t.value); t.setSelectionRange(p + 1, p + 1); } R.id = t.value; }
    if (t.id === 'sDesc') { $('#sDescN').textContent = t.value.length; }
    if (t.matches('#rShop input, #rShop textarea, #rShop select')) { t.classList.remove('err'); }
    const oi = t.closest('[data-oi]');
    if (oi) { oi.value = digits(oi.value).slice(-1); if (otp) { otp.typed = otp.typed || []; otp.typed[+oi.dataset.oi] = oi.value; } const nx = $(`[data-oi="${+oi.dataset.oi + 1}"]`, root); if (oi.value && nx) nx.focus(); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.target.id === 'rId' && e.key === 'Enter') { e.preventDefault(); $('#rCheck').click(); }
    const oi = e.target.closest('[data-oi]');
    if (oi && e.key === 'Backspace' && !oi.value) { const pv = $(`[data-oi="${+oi.dataset.oi - 1}"]`, root); if (pv) { pv.focus(); pv.value = ''; } }
  });
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#rCheck')) {
      const v = $('#rId').value.trim();
      if (!v) { $('#rId').classList.add('err'); $('#rId').focus(); toast('กรุณากรอกรหัสหรือเลขบัตรประชาชน'); return; }
      const b = t.closest('#rCheck'); b.disabled = true; b.textContent = 'กำลังตรวจสอบกับระบบกองทุน...';
      setTimeout(() => { R.id = v; R.checked = mockCheck(R.type, v); render(); }, 900);
      return;
    }
    if (t.closest('[data-next]')) { goStep(R.step + 1); return; }
    if (t.closest('[data-back]')) { goStep(R.step - 1); return; }
    const w = t.closest('[data-way]'); if (w) { R.verify = w.dataset.way; render(); return; }
    if (t.closest('[data-sim-thaid]')) { R.verified = true; toast('ยืนยันตัวตนด้วย ThaiD สำเร็จ'); goStep(3); return; }
    if (t.closest('#rSendOtp')) {
      const n = new Uint32Array(1); crypto.getRandomValues(n);
      otp = { code: String(n[0] % 1e6).padStart(6, '0'), ref: Math.random().toString(36).slice(2, 6).toUpperCase(), typed: [] };
      render(); toast(`ส่งรหัส OTP ไปที่เบอร์ในระบบกองทุนแล้ว (Ref: ${otp.ref})`); const f = $('[data-oi="0"]', root); f && f.focus(); return;
    }
    if (t.closest('#rOtpGo')) {
      const code = $$('[data-oi]', root).map((i) => i.value).join('');
      if (!otp) { toast('กรุณากด "ขอรหัส OTP" ก่อน'); return; }
      if (code !== otp.code) { $$('[data-oi]', root).forEach((i) => i.classList.add('bad')); toast('รหัส OTP ไม่ถูกต้อง'); return; }
      if (!R.cardImg) { toast('กรุณาถ่ายรูปหรืออัปโหลดรูปบัตรประชาชน'); return; }
      R.verified = true; otp = null; toast('ยืนยันตัวตนสำเร็จ'); goStep(3); return;
    }
    if (t.closest('[data-reset]')) { R = blank(); store.set('sellerReg', null); render(true); }
  });
  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'rShop') return;
    e.preventDefault();
    const s = R.shop, g = (id) => $('#' + id);
    const bad = (id, msg) => { g(id).classList.add('err'); g(id).focus(); toast(msg); return false; };
    s.name = g('sName').value.trim(); s.prov = g('sProv').value; s.desc = g('sDesc').value.trim(); s.tel = g('sTel').value.trim();
    s.bank = g('sBank').value; s.acct = g('sAcct').value.trim(); s.holder = g('sHolder').value.trim(); save();
    if (s.name.length < 3) return bad('sName', 'กรุณากรอกชื่อร้านอย่างน้อย 3 ตัวอักษร');
    if (!s.cats.length) { toast('กรุณาเลือกหมวดสินค้าอย่างน้อย 1 หมวด'); $('[data-cat]').focus(); return; }
    if (!/^0\d{8,9}$/.test(digits(s.tel))) return bad('sTel', 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 9–10 หลัก ขึ้นต้นด้วย 0');
    if (!/^\d{10,12}$/.test(digits(s.acct))) return bad('sAcct', 'เลขบัญชีต้องเป็นตัวเลข 10–12 หลัก');
    if (s.holder.length < 3) return bad('sHolder', 'กรุณากรอกชื่อบัญชี');
    const btn = e.target.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'กำลังเปิดร้าน...';
    setTimeout(() => { store.set('user', { name: s.name, role: 'seller' }); goStep(5); toast('เปิดร้านค้าเรียบร้อย'); }, 800);
  });

  if (R.step > 1 && !R.checked) R.step = 1;
  if (R.step === 2) R.verified = false;
  render();
})();
