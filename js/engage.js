/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — engage.js
   1) แชทกับผู้ขาย (Dynamic Chat) — อ้างอิง UX จาก Prototype:
      ปุ่มลอย "แชทกับผู้ขาย" → รายชื่อห้องแชท → ห้องแชท มีการ์ดคำสั่งซื้อ
      และการ์ดติดตามพัสดุ (Dynamic Card) ที่อัปเดตสถานะในการ์ดเดิม
      พร้อมข้อความแจ้งเตือนในแชททุกครั้งที่พัสดุเปลี่ยนจุด
   2) การแจ้งเตือน (กระดิ่งบน navbar) — แท็บ ทั้งหมด/ยังไม่อ่าน อ่านทั้งหมด
   หมายเหตุ: เป็นการสาธิต สถานะขนส่งจำลองแทน Webhook จากบริษัทขนส่ง
   (เลื่อนสถานะเองทุก ~25 วินาทีขณะเปิดหน้าเว็บ หรือกด "จำลองอัปเดตจากขนส่ง")
   ระบบจริงต้องรับ Webhook ที่เซิร์ฟเวอร์ แล้วส่งต่อผ่าน WebSocket
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  if (!O || O.PAGE === 'login') return;
  const { D, P, byId, $, $$, fmt, esc, sale, store, shortSeller, avColor, toast } = O;

  /* ---------------- เส้นทางพัสดุ (จุดที่พัสดุอยู่) ----------------
     st = สถานะคำสั่งซื้อในหน้า "คำสั่งซื้อของฉัน" (1 จัดส่งแล้ว · 2 กำลังนำส่ง · 3 จัดส่งสำเร็จ) */
  const HUB = { N: 'จ.พิษณุโลก', E: 'จ.ขอนแก่น', S: 'จ.สุราษฎร์ธานี', C: 'จ.นครปฐม' };
  const DEST = 'เขตพญาไท กรุงเทพมหานคร';
  const hops = (o) => {
    const p = byId(o.items[0].id); const c = o.carrier || 'บริษัทขนส่ง';
    return [
      { st: 1, k: 'รับพัสดุเข้าระบบ', loc: `${c} สาขา จ.${p.prov}`, c: '#8C817A' },
      { st: 1, k: 'ออกจากศูนย์คัดแยกต้นทาง', loc: `ศูนย์คัดแยก จ.${p.prov}`, c: '#2D6CA8' },
      { st: 1, k: 'กำลังขนส่งระหว่างจังหวัด', loc: `ศูนย์กระจายสินค้าภูมิภาค ${HUB[p.reg]}`, c: '#2D6CA8' },
      { st: 2, k: 'ถึงศูนย์ปลายทาง', loc: `ศูนย์กระจายสินค้า ${DEST}`, c: '#C98A00' },
      { st: 2, k: 'พนักงานกำลังนำส่ง', loc: `${DEST} · คาดว่าถึงภายในวันนี้`, c: '#C98A00' },
      { st: 3, k: 'จัดส่งสำเร็จ', loc: 'ผู้รับ: สมชาย ใจดี ลงชื่อรับพัสดุแล้ว', c: '#2F7A52' }
    ];
  };

  /* ---------------- คำสั่งซื้อตัวอย่าง (ชุดเดียวกับหน้า orders) ---------------- */
  const ORD = {
    'ORD-2569-000124': { id: 'ORD-2569-000124', items: [{ id: 29, q: 1 }, { id: 8, q: 1 }], pay: 'ชำระเงินสำเร็จ', ship: 0 },
    'ORD-2569-000118': { id: 'ORD-2569-000118', items: [{ id: 13, q: 2 }], pay: 'ชำระเงินสำเร็จ', ship: 0 },
    'ORD-2569-000097': { id: 'ORD-2569-000097', items: [{ id: 31, q: 3 }], pay: 'ชำระเงินสำเร็จ', ship: 40 }
  };
  const now = () => Date.now();
  const H = 3600e3;
  const SEED_V = 3;
  function seed() {
    const t = now();
    const ship = {
      'ORD-2569-000124': { hop: -1, carrier: null, trk: null, at: [] },
      'ORD-2569-000118': { hop: 4, carrier: 'ไปรษณีย์ไทย', trk: 'TH0412558731', at: [t - 50 * H, t - 40 * H, t - 26 * H, t - 4 * H, t - 50 * 60e3] },
      'ORD-2569-000097': { hop: 5, carrier: 'Kerry Express', trk: 'KEX88213004', at: [t - 400 * H, t - 390 * H, t - 380 * H, t - 360 * H, t - 352 * H, t - 348 * H] }
    };
    const s13 = byId(13).seller, s29 = byId(29).seller, s31 = byId(31).seller;
    const threads = [
      { id: 't1', seller: s13, unread: 1, msgs: [
        { t: 'sys', x: 'เมื่อวาน' },
        { t: 'me', x: 'สวัสดีครับ ต้นไม้มงคลโพธิ์เงินโพธิ์ทอง ส่งต่างจังหวัดได้ไหมครับ', at: t - 30 * H },
        { t: 'them', x: 'ได้ค่ะ แพ็กกล่องอย่างดี ต้นละ 299 บาท สั่งได้เลยค่ะ', at: t - 29.9 * H },
        { t: 'order', o: 'ORD-2569-000118', at: t - 29 * H },
        { t: 'them', x: 'ได้รับยอดชำระแล้ว ส่งของแล้วนะคะ ขอบคุณมากค่ะ', at: t - 26 * H },
        { t: 'track', o: 'ORD-2569-000118', at: t - 26 * H },
        { t: 'ship', o: 'ORD-2569-000118', hop: 3, at: t - 4 * H },
        { t: 'ship', o: 'ORD-2569-000118', hop: 4, at: t - 50 * 60e3 }] },
      { id: 't2', seller: s29, unread: 0, msgs: [
        { t: 'sys', x: '28 พ.ย.' },
        { t: 'me', x: 'ผ้าไหมผืนนี้ยาวกี่เมตรครับ จะซื้อเป็นของขวัญผู้ใหญ่', at: t - 96 * H },
        { t: 'them', x: 'ยาว 2 เมตรค่ะ ทอมือลายดั้งเดิม ใส่กล่องของขวัญให้ฟรีค่ะ', at: t - 95.8 * H },
        { t: 'order', o: 'ORD-2569-000124', at: t - 95 * H },
        { t: 'them', x: 'ได้รับคำสั่งซื้อแล้วค่ะ กำลังห่อของขวัญ จะส่งให้เร็ว ๆ นี้นะคะ', at: t - 94 * H }] },
      { id: 't3', seller: s31, unread: 0, msgs: [
        { t: 'sys', x: '12 พ.ย.' },
        { t: 'me', x: 'ตุ๊กตาถักโครเชต์มีสีชมพูไหมครับ', at: t - 420 * H },
        { t: 'them', x: 'มีค่ะ ถักสีชมพูให้ได้ ใช้เวลา 2 วันค่ะ', at: t - 419 * H },
        { t: 'order', o: 'ORD-2569-000097', at: t - 400 * H },
        { t: 'track', o: 'ORD-2569-000097', at: t - 390 * H },
        { t: 'ship', o: 'ORD-2569-000097', hop: 5, at: t - 348 * H }] }
    ];
    const notifs = [
      { id: 'n1', t: 'ship', x: `พัสดุ TH0412558731 (ต้นไม้มงคล) ${hops({ items: [{ id: 13 }] })[4].k} · ${DEST}`, at: t - 50 * 60e3, go: 'chat:t1', r: false },
      { id: 'n2', t: 'chat', x: `${shortSeller(s13)} ส่งข้อความถึงคุณ`, at: t - 26 * H, go: 'chat:t1', r: false },
      { id: 'n3', t: 'promo', x: 'โค้ด NEWYEAR50 ลด 50 บาท เมื่อซื้อครบ 300 บาท ใช้ได้ถึง 31 ธ.ค.', at: t - 28 * H, go: 'url:shop.html?sale=1', r: false },
      { id: 'n4', t: 'order', x: 'ชำระเงินสำเร็จ ORD-2569-000124 ผู้ขายกำลังเตรียมจัดส่ง', at: t - 95 * H, go: 'url:orders.html?id=ORD-2569-000124', r: true },
      { id: 'n5', t: 'system', x: 'ระบบจะปิดปรับปรุง 30 ธ.ค. 2569 เวลา 22.00–24.00 น.', at: t - 120 * H, r: true }
    ];
    return { v: SEED_V, ship, threads, notifs, nextAt: t + 15e3 };
  }
  let S = store.get('eng', null);
  if (!S || S.v !== SEED_V) { S = seed(); save(); }
  function save() { store.set('eng', S); }

  /* สถานะคำสั่งซื้อสำหรับหน้าอื่น (orders.js) */
  function shipOf(id) {
    const sh = S.ship[id], o = ORD[id]; if (!sh || !o) return null;
    const hs = hops(Object.assign({}, o, sh));
    return { stage: sh.hop < 0 ? 0 : hs[sh.hop].st, carrier: sh.carrier, trk: sh.trk, hop: sh.hop, hops: hs, at: sh.at };
  }

  /* ---------------- เวลา ---------------- */
  const hm = (ts) => new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  function ago(ts) {
    const d = now() - ts;
    if (d < 60e3) return 'เมื่อสักครู่';
    if (d < H) return `${Math.floor(d / 60e3)} นาทีที่แล้ว`;
    const a = new Date(ts), b = new Date();
    if (a.toDateString() === b.toDateString()) return `วันนี้ ${hm(ts)}`;
    if (d < 48 * H) return `เมื่อวาน ${hm(ts)}`;
    return a.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + ' ' + hm(ts);
  }

  /* ---------------- ไอคอน ---------------- */
  const SV = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${d}</svg>`;
  const IC = {
    chat: SV('<path d="M4 5h16v11H9l-5 4z"/>', 24),
    truck: SV('<path d="M2.5 6.5h11v10h-11zM13.5 9.5h4.2l3.3 3.4v3.6h-7.5z"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>'),
    pin: SV('<path d="M12 21.5s7-6.8 7-12a7 7 0 0 0-14 0c0 5.2 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.6"/>', 14),
    bag: SV('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    tag: SV('<path d="M3.5 12.5l8-8h8v8l-8 8z"/><circle cx="15.5" cy="8.5" r="1.4"/>'),
    gear: SV('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
    back: SV('<path d="M15 5l-7 7 7 7"/>'),
    x: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
    send: SV('<path d="M4 12l16-8-6 16-2.5-6.5z"/>'),
    bell: SV('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>', 18)
  };
  const NT = { ship: ['การจัดส่ง', IC.truck, '#b07a00'], chat: ['แชท', SV('<path d="M4 5h16v11H9l-5 4z"/>'), '#2d6ca8'], promo: ['โปรโมชัน', IC.tag, '#a5483a'], order: ['คำสั่งซื้อ', IC.bag, '#2f7a52'], system: ['ระบบ', IC.gear, '#6b5d57'] };
  const thread = (id) => S.threads.find((t) => t.id === id);
  const initial = (n) => (shortSeller(n).replace(/^(ศพส\.|ศพอส\.|วสช\.)\s*/, '').trim()[0] || 'ร');
  const av = (n, sz = 40) => `<span class="cav" style="width:${sz}px;height:${sz}px;background:${avColor(n)}" aria-hidden="true">${esc(initial(n))}</span>`;
  const provOf = (seller) => (P.find((p) => p.seller === seller) || {}).prov;

  /* =====================================================================
     NOTIFICATIONS
     ===================================================================== */
  let ntab = 'all';
  const nUnread = () => S.notifs.filter((n) => !n.r).length;
  function notify(t, x, go) { S.notifs.unshift({ id: 'n' + now() + Math.random().toString(36).slice(2, 6), t, x, at: now(), go, r: false }); S.notifs = S.notifs.slice(0, 40); save(); renderBell(); }
  function renderBell() {
    const n = nUnread(), b = $('#bellN');
    if (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
    const btn = $('.nav__bell .dd__btn'); if (btn) btn.setAttribute('aria-label', n ? `การแจ้งเตือน ยังไม่อ่าน ${n} รายการ` : 'การแจ้งเตือน');
    const pnl = $('#notifPanel'); if (!pnl) return;
    const L = ntab === 'unread' ? S.notifs.filter((x) => !x.r) : S.notifs;
    pnl.innerHTML = `<div class="np__h"><b>การแจ้งเตือน</b><button type="button" class="link" data-nall ${n ? '' : 'disabled'}>อ่านทั้งหมด</button></div>
      <div class="np__tabs" role="tablist">${[['all', 'ทั้งหมด'], ['unread', `ยังไม่อ่าน (${n})`]].map(([k, v]) => `<button type="button" role="tab" aria-selected="${ntab === k}" data-ntab="${k}">${v}</button>`).join('')}</div>
      <div class="np__list">${L.length ? L.map((x) => { const k = NT[x.t] || NT.system; return `<button type="button" class="nrow ${x.r ? '' : 'un'}" data-nopen="${x.id}">
        <span class="nrow__ic" style="color:${k[2]};background:${k[2]}1a">${k[1]}</span>
        <span class="nrow__b"><span class="nrow__m"><em>${k[0]}</em><small>${ago(x.at)}</small></span><span class="nrow__x">${esc(x.x)}</span></span>${x.r ? '' : '<i class="nrow__dot" aria-label="ยังไม่อ่าน"></i>'}</button>`; }).join('')
        : `<p class="np__empty">${IC.bell}ไม่มีการแจ้งเตือนที่ยังไม่อ่าน</p>`}</div>
      <a class="np__f" href="orders.html">ดูคำสั่งซื้อและการจัดส่งทั้งหมด</a>`;
  }
  function goTo(go) {
    if (!go) return;
    const [k, v] = go.split(/:(.*)/s);
    if (k === 'chat') openChat(v);
    else if (k === 'url') location.href = v;
  }
  document.addEventListener('click', (e) => {
    const pnl = e.target.closest('#notifPanel'); if (!pnl) return;
    e.stopPropagation();
    const tb = e.target.closest('[data-ntab]'); if (tb) { ntab = tb.dataset.ntab; renderBell(); return; }
    if (e.target.closest('[data-nall]')) { S.notifs.forEach((x) => { x.r = true; }); save(); renderBell(); return; }
    const op = e.target.closest('[data-nopen]');
    if (op) {
      const x = S.notifs.find((n) => n.id === op.dataset.nopen); x.r = true; save(); renderBell();
      const dd = $('.nav__bell'); dd && dd.classList.remove('open');
      goTo(x.go); return;
    }
    if (e.target.closest('a')) { const dd = $('.nav__bell'); dd && dd.classList.remove('open'); location.href = e.target.closest('a').href; }
  }, true);

  /* =====================================================================
     CHAT WIDGET
     ===================================================================== */
  const W = document.createElement('div');
  W.className = 'cw-root';
  document.body.appendChild(W);
  let cw = { open: false, tid: null };
  const cUnread = () => S.threads.reduce((a, t) => a + (t.unread || 0), 0);

  function orderCard(m) {
    const o = ORD[m.o]; if (!o) return '';
    const tot = o.items.reduce((a, c) => a + sale(byId(c.id)) * c.q, 0) + (o.ship || 0);
    return `<div class="tcard tcard--order"><div class="tcard__h tcard__h--gold"><span>${IC.bag} คำสั่งซื้อ ${o.id}</span></div>
      <div class="tcard__b">${o.items.map((c) => `<div class="tcard__it"><img src="${byId(c.id).img}" alt=""><span>${esc(byId(c.id).name)} <small>×${c.q}</small></span></div>`).join('')}
      <div class="tcard__row"><span class="okpill">${o.pay}</span><b>฿${fmt(tot)}</b></div></div></div>`;
  }
  function trackCard(m) {
    const sh = shipOf(m.o); if (!sh) return '';
    const o = ORD[m.o]; const p = byId(o.items[0].id);
    if (sh.hop < 0) return `<div class="tcard" id="tc-${m.o}"><div class="tcard__h" style="background:#8C817A"><span>${IC.truck} รอผู้ขายจัดส่ง</span></div>
      <div class="tcard__b"><p class="tcard__s">คำสั่งซื้อ ${o.id}</p><p>ผู้ขายกำลังเตรียมพัสดุ เลขพัสดุจะแสดงในการ์ดนี้เมื่อจัดส่ง</p>
      <button type="button" class="tcard__sim" data-sim="${m.o}">จำลอง: ผู้ขายยืนยันจัดส่ง</button></div></div>`;
    const h = sh.hops[sh.hop]; const st = Math.min(sh.hop, 5);
    return `<div class="tcard ${cw.flash === m.o ? 'flash' : ''}" id="tc-${m.o}"><div class="tcard__h" style="background:${h.c}"><span>${IC.truck} ${h.k}</span><small>อัปเดต ${ago(sh.at[sh.hop])}</small></div>
      <div class="tcard__b"><p class="tcard__s">คำสั่งซื้อ ${o.id} · ${esc(sh.carrier)}</p>
        <p class="tcard__loc">${IC.pin}<span>อยู่ที่ <b>${esc(h.loc)}</b></span></p>
        <p class="tcard__route">ต้นทาง <b>จ.${esc(p.prov)}</b> → ปลายทาง <b>กรุงเทพมหานคร</b></p>
        <button type="button" class="tcard__trk" data-copy="${sh.trk}" title="แตะเพื่อคัดลอก">${sh.trk} <small>แตะเพื่อคัดลอก</small></button>
        <div class="tcard__steps" aria-label="ความคืบหน้า ${st + 1} จาก 6">${sh.hops.map((_, i) => `<i class="${i <= sh.hop ? 'on' : ''}"></i>`).join('')}</div>
        <div class="tcard__btns"><a class="tcard__link" href="orders.html?id=${o.id}">ดูรายละเอียดเส้นทาง</a>${sh.hop < 5 ? `<button type="button" class="tcard__sim" data-sim="${m.o}">จำลองอัปเดตจากขนส่ง</button>` : ''}</div></div></div>`;
  }
  function msgHTML(m) {
    if (m.t === 'sys') return `<div class="cm-sys">${esc(m.x)}</div>`;
    if (m.t === 'order') return `<div class="cm-wrap cm-wrap--me">${orderCard(m)}</div>`;
    if (m.t === 'track') return `<div class="cm-wrap">${trackCard(m)}</div>`;
    if (m.t === 'ship') {
      const sh = S.ship[m.o]; const hs = hops(Object.assign({}, ORD[m.o], sh)); const h = hs[m.hop] || hs[0];
      return `<div class="cm-noti" role="note"><span class="cm-noti__ic" style="color:${h.c}">${IC.bell}</span><span><b>อัปเดตพัสดุ ${esc(sh.trk || '')}: ${esc(h.k)}</b><small>${IC.pin} ${esc(h.loc)} · ${hm(m.at)}</small></span></div>`;
    }
    if (m.t === 'typing') return '<div class="cm cm--them cm--typing" aria-label="ผู้ขายกำลังพิมพ์"><i></i><i></i><i></i></div>';
    return `<div class="cm cm--${m.t}">${esc(m.x)}<small>${m.at ? hm(m.at) : ''}</small></div>`;
  }
  const QUICK = ['พัสดุถึงไหนแล้ว', 'ขอเลขพัสดุหน่อย', 'สินค้ายังมีไหม', 'ขอบคุณครับ'];
  function renderCW(keepInput) {
    const u = cUnread();
    if (!cw.open) {
      W.innerHTML = `<button type="button" class="cw-launch" data-cwopen aria-label="แชทกับผู้ขาย${u ? ` ยังไม่อ่าน ${u}` : ''}">${IC.chat}<span>แชทกับผู้ขาย</span>${u ? `<i class="cw-n">${u}</i>` : ''}</button>`;
      return;
    }
    const th = cw.tid && thread(cw.tid);
    const draft = keepInput && $('#cwIn') ? $('#cwIn').value : '';
    if (th) th.unread = 0;
    W.innerHTML = `<section class="cw" role="dialog" aria-label="แชทกับผู้ขาย">
      <header class="cw-h">${th ? `<button type="button" class="cw-b" data-cwback aria-label="กลับไปรายการแชท">${IC.back}</button>${av(th.seller, 36)}
        <div class="cw-ht"><b>${esc(shortSeller(th.seller))}</b><small><i class="cw-on"></i>ออนไลน์ · ส่งจาก จ.${esc(provOf(th.seller) || '')}</small></div>`
        : `<div class="cw-ht"><b>แชทกับผู้ขาย</b><small>ตอบกลับโดยผู้ขายโดยตรง · แจ้งสถานะพัสดุแบบ Real-time</small></div>`}
        <button type="button" class="cw-b" data-cwclose aria-label="ปิดแชท">${IC.x}</button></header>
      ${th ? `<div class="cw-body" id="cwBody">${th.msgs.map(msgHTML).join('')}</div>
        <div class="cw-quick">${QUICK.map((q) => `<button type="button" data-cwq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <form class="cw-in" id="cwForm"><input id="cwIn" placeholder="พิมพ์ข้อความ..." aria-label="ข้อความถึงผู้ขาย" autocomplete="off" value="${esc(draft)}"><button class="cw-send" aria-label="ส่ง">${IC.send}</button></form>`
        : `<div class="cw-list">${S.threads.map((t) => { const last = [...t.msgs].reverse().find((m) => m.t !== 'sys' && m.t !== 'typing'); return `<button type="button" class="cw-ti" data-cwthread="${t.id}">${av(t.seller, 44)}
          <span class="cw-tb"><b>${esc(shortSeller(t.seller))}</b><small>${IC.pin} จ.${esc(provOf(t.seller) || '')}</small><span class="cw-last">${esc(lastTxt(last))}</span></span>
          <span class="cw-tm">${last && last.at ? ago(last.at) : ''}${t.unread ? `<i class="cw-n">${t.unread}</i>` : ''}</span></button>`; }).join('')}</div>
          <p class="cw-foot">การ์ดติดตามพัสดุอัปเดตในการ์ดเดิมเมื่อบริษัทขนส่งส่งสถานะใหม่ · <button type="button" class="link" data-cwreset>เริ่มการสาธิตใหม่</button></p>`}
    </section>`;
    const b = $('#cwBody'); if (b) b.scrollTop = b.scrollHeight;
    save(); renderBell(); renderLaunchOnly();
  }
  function renderLaunchOnly() { /* badge on page-level buttons */ $$('[data-chat-badge]').forEach((el) => { el.textContent = cUnread() || ''; }); }
  function lastTxt(m) {
    if (!m) return '';
    if (m.t === 'order') return `คำสั่งซื้อ ${m.o}`;
    if (m.t === 'track') return 'การ์ดติดตามพัสดุ';
    if (m.t === 'ship') { const sh = S.ship[m.o]; const h = hops(Object.assign({}, ORD[m.o], sh))[m.hop]; return `อัปเดตพัสดุ: ${h.k}`; }
    return (m.t === 'me' ? 'คุณ: ' : '') + m.x;
  }
  function openChat(tidOrSeller) {
    let th = thread(tidOrSeller);
    if (!th && tidOrSeller) {
      th = S.threads.find((t) => t.seller === tidOrSeller);
      if (!th) { th = { id: 't' + now(), seller: tidOrSeller, unread: 0, msgs: [{ t: 'sys', x: 'วันนี้' }, { t: 'them', x: 'สวัสดีค่ะ ยินดีต้อนรับสู่ร้านของเรา สอบถามสินค้าหรือการจัดส่งได้เลยค่ะ', at: now() }] }; S.threads.unshift(th); }
    }
    cw = { open: true, tid: th ? th.id : null }; renderCW();
    setTimeout(() => { const i = $('#cwIn'); i && i.focus({ preventScroll: true }); }, 60);
  }

  /* ---------------- ผู้ขายตอบกลับ (สาธิต) ---------------- */
  function sellerOrder(th) { return Object.values(ORD).find((o) => byId(o.items[0].id).seller === th.seller); }
  function replyFor(th, text) {
    const o = sellerOrder(th); const sh = o && shipOf(o.id);
    if (/ส่ง|พัสดุ|ถึงไหน|ติดตาม|เลข|track/i.test(text)) {
      if (!o) return 'ยังไม่มีคำสั่งซื้อกับร้านนี้ค่ะ สั่งซื้อแล้วจะแจ้งเลขพัสดุในแชทนี้ทันทีค่ะ';
      if (sh.hop < 0) return `คำสั่งซื้อ ${o.id} กำลังแพ็กของค่ะ จัดส่งแล้วจะส่งเลขพัสดุเข้าแชทนี้ทันทีนะคะ`;
      const h = sh.hops[sh.hop];
      return sh.hop >= 5 ? `พัสดุ ${sh.trk} จัดส่งสำเร็จแล้วค่ะ ขอบคุณที่อุดหนุนนะคะ` : `พัสดุ ${sh.trk} (${sh.carrier}) ตอนนี้ ${h.k} อยู่ที่ ${h.loc} ค่ะ`;
    }
    if (/มีไหม|เหลือ|สต็อก|หมด/.test(text)) { const p = P.find((x) => x.seller === th.seller); return p ? `${p.name} ยังมีค่ะ คงเหลือ ${p.stock} ชิ้น สั่งได้เลยนะคะ` : 'ยังมีสินค้าค่ะ'; }
    if (/ราคา|ลด|โปร/.test(text)) return 'ใช้โค้ด NEWYEAR50 ลด 50 บาทเมื่อซื้อครบ 300 บาทได้ถึง 31 ธ.ค. ค่ะ';
    if (/ขอบคุณ/.test(text)) return 'ยินดีค่ะ ขอบคุณที่อุดหนุนงานทำมือของผู้สูงอายุนะคะ';
    return 'ได้เลยค่ะ ขอบคุณที่สนใจสินค้านะคะ มีอะไรสอบถามเพิ่มได้ตลอดค่ะ';
  }
  function send(text) {
    text = text.trim(); const th = thread(cw.tid); if (!text || !th) return;
    th.msgs.push({ t: 'me', x: text, at: now() }); th.msgs.push({ t: 'typing' }); renderCW();
    setTimeout(() => {
      th.msgs = th.msgs.filter((m) => m.t !== 'typing');
      th.msgs.push({ t: 'them', x: replyFor(th, text), at: now() });
      if (!(cw.open && cw.tid === th.id)) { th.unread = (th.unread || 0) + 1; notify('chat', `${shortSeller(th.seller)} ตอบแชทของคุณ`, 'chat:' + th.id); }
      save(); renderCW(true);
    }, 1300);
  }

  /* ---------------- สถานะขนส่ง (จำลอง Webhook) ---------------- */
  function advance(oid, silent) {
    const sh = S.ship[oid]; if (!sh || sh.hop >= 5) return false;
    const o = ORD[oid]; const th = S.threads.find((t) => t.seller === byId(o.items[0].id).seller);
    if (sh.hop < 0) {
      sh.carrier = 'Flash Express'; sh.trk = 'TH' + String(1e9 + Math.floor(Math.random() * 9e9)).slice(0, 10);
      sh.hop = 0; sh.at = [now()];
      if (th) { th.msgs.push({ t: 'them', x: `จัดส่งแล้วค่ะ ส่งทาง ${sh.carrier} เลขพัสดุ ${sh.trk} นะคะ`, at: now() }); th.msgs.push({ t: 'track', o: oid, at: now() }); }
    } else { sh.hop += 1; sh.at[sh.hop] = now(); }
    const h = hops(Object.assign({}, o, sh))[sh.hop];
    if (th) {
      th.msgs.push({ t: 'ship', o: oid, hop: sh.hop, at: now() });
      if (!(cw.open && cw.tid === th.id)) th.unread = (th.unread || 0) + 1;
    }
    notify('ship', `พัสดุ ${sh.trk}: ${h.k} · ${h.loc}`, th ? 'chat:' + th.id : 'url:orders.html?id=' + oid);
    cw.flash = oid; setTimeout(() => { cw.flash = null; }, 1600);
    save();
    if (cw.open) renderCW(true); else renderCW();
    if (!silent && !(cw.open && th && cw.tid === th.id)) toast(`🔔 พัสดุ ${sh.trk}: ${h.k}`);
    document.dispatchEvent(new CustomEvent('outlet:ship', { detail: oid }));
    return true;
  }
  /* เลื่อนสถานะเองเป็นระยะ ขณะเปิดหน้าเว็บ (คำสั่งซื้อที่ยังไม่ถึงผู้รับ) */
  setInterval(() => {
    if (now() < S.nextAt) return;
    const id = Object.keys(S.ship).find((k) => S.ship[k].hop < 5 && k === 'ORD-2569-000124') || Object.keys(S.ship).find((k) => S.ship[k].hop < 5);
    S.nextAt = now() + 25e3; save();
    if (id) advance(id);
  }, 3000);

  /* ---------------- events ---------------- */
  W.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-cwopen]')) { openChat(null); return; }
    if (t.closest('[data-cwclose]')) { cw = { open: false }; renderCW(); return; }
    if (t.closest('[data-cwback]')) { cw.tid = null; renderCW(); return; }
    const th = t.closest('[data-cwthread]'); if (th) { openChat(th.dataset.cwthread); return; }
    const q = t.closest('[data-cwq]'); if (q) { send(q.dataset.cwq); return; }
    const sim = t.closest('[data-sim]'); if (sim) { advance(sim.dataset.sim, true); return; }
    if (t.closest('[data-cwreset]')) { S = seed(); save(); cw = { open: true, tid: null }; renderCW(); toast('เริ่มการสาธิตแชทและการจัดส่งใหม่แล้ว'); }
  });
  W.addEventListener('submit', (e) => { e.preventDefault(); const i = $('#cwIn'); const v = i.value; i.value = ''; send(v); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cw.open && W.contains(document.activeElement)) { cw = { open: false }; renderCW(); } });
  /* ปุ่ม "แชทกับผู้ขาย" ในหน้าอื่น ๆ (หน้ารายละเอียดสินค้า, คำสั่งซื้อ) */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chat-seller], [data-chat-order]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.chatOrder) { const o = ORD[b.dataset.chatOrder]; openChat(o ? byId(o.items[0].id).seller : null); }
    else { O.closeLayer && O.closeLayer(true); openChat(b.dataset.chatSeller); }
  }, true);
  /* ซ่อนปุ่มแชทเมื่อเปิด drawer/modal อื่น */
  document.addEventListener('outlet:layer', (e) => W.classList.toggle('is-under', !!e.detail));

  window.OutletEngage = { shipOf, openChat, advance, notify };
  renderCW(); renderBell();
  setInterval(renderBell, 60e3);
})();
