/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — orders.js (คำสั่งซื้อของฉัน)
   โครงหน้าอ้างอิงหน้าคำสั่งซื้อของลูกค้าแบบ Shopify:
   - รายการคำสั่งซื้อ (การ์ดพร้อมสถานะ ภาพสินค้า ยอดรวม ซื้ออีกครั้ง)
   - หน้ารายละเอียด (?id=...) สถานะการจัดส่ง เลขพัสดุ ไทม์ไลน์ ข้อมูลลูกค้า สรุปยอด
   หมายเหตุ: คำสั่งซื้อตัวอย่าง 3 รายการเป็นข้อมูลจำลองจาก Prototype
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  const { $, $$, fmt, esc, sale, byId, store, shortSeller } = O;
  const root = $('#ordersRoot');

  /* ---------------- ข้อมูล ---------------- */
  const ADDR = { name: 'สมชาย ใจดี', tel: '081-234-5678', addr: '99/1 ถ.พหลโยธิน แขวงสามเสนใน เขตพญาไท กรุงเทพมหานคร 10400' };
  const DEMO = [
    { id: 'ORD-2569-000124', date: '2026-11-28T14:05:00+07:00', items: [{ id: 29, q: 1 }, { id: 8, q: 1 }], ship: 0, cdisc: 0, code: '', pm: 'qr', ref: 'REF000124TQR', stage: 0 },
    { id: 'ORD-2569-000118', date: '2026-11-20T10:42:00+07:00', items: [{ id: 13, q: 2 }], ship: 0, cdisc: 0, code: 'SENDFREE', pm: 'qr', ref: 'REF000118TQR', stage: 2, carrier: 'ไปรษณีย์ไทย', trk: 'TH0412558731' },
    { id: 'ORD-2569-000097', date: '2026-11-12T15:10:00+07:00', items: [{ id: 31, q: 3 }], ship: 40, cdisc: 0, code: '', pm: 'bill', ref: 'REF000097BPM', stage: 3, carrier: 'Kerry Express', trk: 'KEX88213004' }
  ];
  const STAGES = [
    { k: 'ยืนยันแล้ว', long: 'ยืนยันคำสั่งซื้อแล้ว', tone: 'muted', d: 0, msg: 'ชำระเงินสำเร็จ ระบบแจ้งผู้ขายให้เตรียมจัดส่งแล้ว' },
    { k: 'จัดส่งแล้ว', long: 'ผู้ขายจัดส่งแล้ว', tone: 'info', d: 1, msg: 'ผู้ขายส่งพัสดุให้บริษัทขนส่งแล้ว' },
    { k: 'กำลังนำส่ง', long: 'กำลังนำส่งถึงคุณ', tone: 'gold', d: 2, msg: 'พัสดุอยู่ระหว่างนำส่งถึงที่อยู่ของคุณ' },
    { k: 'จัดส่งสำเร็จ', long: 'จัดส่งสำเร็จ', tone: 'ok', d: 3, msg: 'พัสดุถึงผู้รับเรียบร้อยแล้ว' }
  ];
  const DAY = 86400000;
  const dt = (iso, plusDays = 0, time) => {
    const d = new Date(new Date(iso).getTime() + plusDays * DAY);
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) + (time ? ' ' + d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.' : '');
  };
  function totals(o) {
    const full = o.items.reduce((a, c) => a + byId(c.id).price * c.q, 0);
    const sub = o.items.reduce((a, c) => a + sale(byId(c.id)) * c.q, 0);
    const cdisc = o.cdisc || 0, ship = o.ship || 0;
    return { full, sub, pdisc: full - sub, cdisc, ship, tot: sub + ship - cdisc, count: o.items.reduce((a, c) => a + c.q, 0) };
  }
  /* สถานะจัดส่งของคำสั่งซื้อตัวอย่างมาจาก engage.js (อัปเดตแบบ Real-time ในแชท) */
  const live = (o) => { const sh = window.OutletEngage && window.OutletEngage.shipOf(o.id); return sh ? Object.assign({}, o, { stage: sh.stage, carrier: sh.carrier || undefined, trk: sh.trk || undefined, hop: sh.hop, hops: sh.hops, hopAt: sh.at }) : o; };
  const allOrders = () => store.get('orders', []).filter((o) => o.items && o.items.every((c) => byId(c.id))).concat(DEMO.map(live));
  const badge = (o) => { const s = STAGES[o.stage]; return `<span class="ob ob--${s.tone}"><i></i>${s.k}</span>`; };
  const ico = {
    check: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    box: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2.5 6.5h11v10h-11zM13.5 9.5h4.2l3.3 3.4v3.6h-7.5z"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 21.5s7-6.8 7-12a7 7 0 0 0-14 0c0 5.2 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.6"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  /* ---------------- ยังไม่เข้าสู่ระบบ ---------------- */
  function needLogin() {
    root.innerHTML = `<div class="od__in"><div class="od-login">
      <span class="od-login__ic" aria-hidden="true">${ico.box}</span>
      <h2 class="h3">เข้าสู่ระบบเพื่อดูคำสั่งซื้อ</h2>
      <p>ติดตามสถานะการจัดส่ง ดูใบเสร็จ และสั่งซื้ออีกครั้งได้หลังเข้าสู่ระบบ</p>
      <div class="row-btns"><a class="pill pill--dark" href="login.html">เข้าสู่ระบบ</a><a class="pill pill--line" href="login.html?mode=register">สมัครสมาชิก</a></div>
    </div></div>`;
  }

  /* ---------------- รายการคำสั่งซื้อ ---------------- */
  let tab = 'all', q = '';
  const TABS = [['all', 'ทั้งหมด'], ['0', 'รอจัดส่ง'], ['ship', 'อยู่ระหว่างจัดส่ง'], ['3', 'จัดส่งสำเร็จ']];
  const inTab = (o) => tab === 'all' || (tab === 'ship' ? o.stage === 1 || o.stage === 2 : String(o.stage) === tab);
  function list() {
    const all = allOrders();
    const L = all.filter(inTab).filter((o) => !q || (o.id + o.items.map((c) => byId(c.id).name).join(' ')).toLowerCase().includes(q.toLowerCase()));
    $('#pbTitle').textContent = 'คำสั่งซื้อของฉัน';
    $('#pbSub').textContent = `${all.length} คำสั่งซื้อ · ติดตามสถานะการจัดส่ง ดูใบเสร็จ และสั่งซื้ออีกครั้งได้ในที่เดียว`;
    $('#pbCrumb').innerHTML = '<a href="index.html">หน้าแรก</a><span>/</span>คำสั่งซื้อของฉัน';
    document.title = 'คำสั่งซื้อของฉัน — Outlet กองทุนผู้สูงอายุ';
    root.innerHTML = `<div class="od__in">
      <div class="od-bar">
        <div class="tabs" role="tablist" aria-label="กรองตามสถานะ">${TABS.map(([k, v]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${v} <em>${all.filter((o) => k === 'all' || (k === 'ship' ? o.stage === 1 || o.stage === 2 : String(o.stage) === k)).length}</em></button>`).join('')}</div>
        <label class="field-search field-search--sm od-search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>
          <input type="search" id="odQ" value="${esc(q)}" placeholder="ค้นหาเลขคำสั่งซื้อ หรือชื่อสินค้า" aria-label="ค้นหาคำสั่งซื้อ"></label>
      </div>
      ${L.length ? `<div class="og">${L.map(cardHTML).join('')}</div>` : `<div class="empty"><p class="h3">ไม่พบคำสั่งซื้อ</p><p>ลองเลือกสถานะอื่น หรือค้นหาด้วยคำอื่น</p><a class="pill pill--dark" href="shop.html">เลือกซื้อสินค้า</a></div>`}
    </div>`;
  }
  function cardHTML(o) {
    const t = totals(o), s = STAGES[o.stage];
    const when = o.stage === 3 ? `ส่งถึงเมื่อ ${dt(o.date, s.d)}` : o.stage ? `อัปเดต ${dt(o.date, s.d)}` : `สั่งซื้อเมื่อ ${dt(o.date)}`;
    const pics = o.items.slice(0, 4);
    return `<article class="oc">
      <a class="oc__link" href="orders.html?id=${o.id}" aria-label="ดูคำสั่งซื้อ ${o.id}"></a>
      <div class="oc__head">${badge(o)}<span class="oc__when">${when}</span></div>
      <div class="oc__pics oc__pics--${Math.min(pics.length, 4)}">${pics.map((c) => `<span><img src="${byId(c.id).img}" alt="" loading="lazy">${c.q > 1 ? `<i>${c.q}</i>` : ''}</span>`).join('')}</div>
      <div class="oc__meta"><span>${t.count} รายการ</span><b>฿${fmt(t.tot)}</b></div>
      <div class="oc__id">คำสั่งซื้อ #${o.id}</div>
      <div class="oc__act"><button class="pill pill--line" data-again="${o.id}">ซื้ออีกครั้ง</button>${o.trk ? `<a class="pill pill--light-line" href="orders.html?id=${o.id}">ติดตามพัสดุ</a>` : ''}</div>
    </article>`;
  }

  /* ---------------- รายละเอียดคำสั่งซื้อ ---------------- */
  function detail(id) {
    const o = allOrders().find((x) => x.id === id);
    if (!o) { root.innerHTML = `<div class="od__in"><div class="empty"><p class="h3">ไม่พบคำสั่งซื้อ ${esc(id)}</p><a class="pill pill--dark" href="orders.html">กลับไปหน้าคำสั่งซื้อ</a></div></div>`; return; }
    const t = totals(o), s = STAGES[o.stage], who = Object.assign({}, ADDR, o.name ? { name: o.name, tel: o.tel, addr: o.addr } : {});
    const seller = byId(o.items[0].id).seller, prov = byId(o.items[0].id).prov;
    const eta = dt(o.date, 4);
    $('#pbTitle').innerHTML = `คำสั่งซื้อ <span class="nobr">#${esc(o.id)}</span>`;
    $('#pbSub').textContent = `สั่งซื้อเมื่อ ${dt(o.date, 0, true)} · ${s.long}`;
    $('#pbCrumb').innerHTML = '<a href="index.html">หน้าแรก</a><span>/</span><a href="orders.html">คำสั่งซื้อของฉัน</a><span>/</span>' + o.id;
    document.title = `คำสั่งซื้อ ${o.id} — Outlet กองทุนผู้สูงอายุ`;

    const steps = STAGES.map((st, i) => `<li class="${i < o.stage ? 'done' : i === o.stage ? 'now' : ''}"><span class="ost__dot">${i <= o.stage ? ico.check : ''}</span><b>${st.k}</b><small>${i <= o.stage ? dt(o.date, st.d) : i === 3 ? `คาดว่า ${eta}` : '—'}</small></li>`).join('');
    const hopT = (ts) => new Date(ts).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
    const events = (o.hops && o.hop >= 0)
      ? [{ t: dt(o.date, 0, true), m: STAGES[0].msg }].concat(o.hops.slice(0, o.hop + 1).map((h, i) => ({ t: hopT(o.hopAt[i]), m: `${h.k} — ${h.loc}` }))).reverse()
      : STAGES.slice(0, o.stage + 1).map((st, i) => ({ t: dt(o.date, st.d, true), m: i === 1 ? `ผู้ขายส่งพัสดุให้ ${o.carrier || 'บริษัทขนส่ง'} ที่ จ.${prov}` : i === 2 ? 'พัสดุถึงศูนย์กระจายสินค้าปลายทาง กำลังนำส่งถึงผู้รับ' : st.msg })).reverse();
    root.innerHTML = `<div class="od__in">
      <a class="od-back" href="orders.html">${ico.back} คำสั่งซื้อทั้งหมด</a>
      <div class="odd">
        <div class="odd__main">
          <section class="ocard">
            <div class="ost__head"><span class="ost__ic ost__ic--${s.tone}">${o.stage === 3 ? ico.home : o.stage ? ico.truck : ico.check}</span>
              <div><h2 class="h3">${s.long}</h2><p class="muted-sm">${o.stage === 3 ? `ส่งถึงเมื่อ ${dt(o.date, 3)}` : `คาดว่าจะได้รับภายใน ${eta}`}</p></div>${badge(o)}</div>
            <ol class="ost">${steps}</ol>
            ${o.trk ? `<div class="otrk"><div><small>บริษัทขนส่ง</small><b>${esc(o.carrier)}</b></div><div><small>เลขพัสดุ</small><b>${o.trk}</b></div><button class="pill pill--line" data-copytrk="${o.trk}">${ico.copy} คัดลอกเลขพัสดุ</button></div>`
              : '<p class="otrk otrk--wait">เลขพัสดุจะแสดงที่นี่เมื่อผู้ขายจัดส่งสินค้า โดยปกติภายใน 2 วันทำการ</p>'}
            <h3 class="ocard__h">อัปเดตการจัดส่ง</h3>
            <ul class="otl">${events.map((e, i) => `<li class="${i === 0 ? 'on' : ''}"><time>${e.t}</time><p>${e.m}</p></li>`).join('')}</ul>
          </section>

          <section class="ocard">
            <h3 class="ocard__h">ข้อมูลคำสั่งซื้อ</h3>
            <div class="oinfo">
              <div><h4>ข้อมูลติดต่อ</h4><p>${esc(who.name)}<br>${esc(who.tel)}</p></div>
              <div><h4>ที่อยู่จัดส่ง</h4><p>${esc(who.name)}<br>${esc(who.addr)}</p></div>
              <div><h4>วิธีจัดส่ง</h4><p>${o.carrier ? esc(o.carrier) : 'ผู้ขายเลือกบริษัทขนส่ง'}<br><span class="muted-sm">ส่งจาก จ.${esc(prov)} · ${t.ship ? '฿' + t.ship : 'ส่งฟรี'}</span></p></div>
              <div><h4>การชำระเงิน</h4><p>${o.pm === 'bill' ? 'Bill Payment (Mobile Banking)' : 'Thai QR Payment'} · ฿${fmt(t.tot)}<br><span class="muted-sm">เลขอ้างอิง ${esc(o.ref || '-')}</span></p></div>
              <div><h4>ร้านค้า</h4><p>${esc(seller)}<br><span class="muted-sm">ยืนยันตัวตนผ่านกองทุนแล้ว</span></p></div>
              <div><h4>ที่อยู่ใบเสร็จ</h4><p>เหมือนที่อยู่จัดส่ง</p></div>
            </div>
          </section>

          <section class="ocard ohelp">
            <div><h3 class="ocard__h">ต้องการความช่วยเหลือ?</h3><p class="muted-sm">สอบถามผู้ขายเรื่องสินค้า หรือติดต่อศูนย์ช่วยเหลือเรื่องการชำระเงินและการคืนเงิน จันทร์–ศุกร์ 08.30–16.30 น.</p></div>
            <div class="row-btns"><button class="pill pill--line" data-chat-order="${o.id}" data-chat-seller="${esc(byId(o.items[0].id).seller)}">${ico.chat} แชทกับผู้ขาย</button><a class="pill pill--line" href="tel:023546100">โทร 02-354-6100</a></div>
          </section>
        </div>

        <aside class="odd__side">
          <section class="ocard osum">
            <h3 class="ocard__h">สรุปคำสั่งซื้อ</h3>
            <ul class="osum__items">${o.items.map((c) => { const p = byId(c.id); return `<li><button class="osum__img" data-product="${p.id}" aria-label="ดู ${esc(p.name)}"><img src="${p.img}" alt=""><i>${c.q}</i></button><div><b>${esc(p.name)}</b><small>${esc(shortSeller(p.seller))}${p.disc ? ` · ลด ${p.disc}%` : ''}</small></div><span class="price">฿${fmt(sale(p) * c.q)}</span></li>`; }).join('')}</ul>
            <div class="sum">
              <div><span>ค่าสินค้า (ราคาปกติ)</span><span>฿${fmt(t.full)}</span></div>
              ${t.pdisc ? `<div class="disc"><span>ส่วนลดจากร้าน</span><span>−฿${fmt(t.pdisc)}</span></div>` : ''}
              ${t.cdisc ? `<div class="disc"><span>ส่วนลดจากโค้ด ${esc(o.code)}</span><span>−฿${fmt(t.cdisc)}</span></div>` : ''}
              <div><span>ค่าจัดส่ง${o.code === 'SENDFREE' ? ' (โค้ด SENDFREE)' : ''}</span><span>${t.ship ? '฿' + fmt(t.ship) : 'ฟรี'}</span></div>
              <div class="tot"><span>ยอดรวม</span><span><small>THB</small> ฿${fmt(t.tot)}</span></div>
            </div>
            <button class="pill pill--dark pill--block" data-again="${o.id}">ซื้ออีกครั้ง</button>
            <button class="pill pill--line pill--block osum__pdf" data-toast="ดาวน์โหลดใบเสร็จ ${o.id} (PDF) แล้ว">ดาวน์โหลดใบเสร็จ (PDF)</button>
          </section>
        </aside>
      </div>
    </div>`;
  }

  /* ---------------- events ---------------- */
  root.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; list(); return; }
    const ag = e.target.closest('[data-again]');
    if (ag) {
      const o = allOrders().find((x) => x.id === ag.dataset.again);
      o.items.forEach((c) => O.cart.add(c.id, c.q));
      O.toast(`เพิ่มสินค้าจากคำสั่งซื้อ ${o.id} ลงตะกร้าแล้ว`); O.openCart(); return;
    }
    const cp = e.target.closest('[data-copytrk]');
    if (cp) { const v = cp.dataset.copytrk; const done = () => O.toast(`คัดลอกเลขพัสดุ ${v} แล้ว`); navigator.clipboard ? navigator.clipboard.writeText(v).then(done, done) : done(); }
  });
  let qT;
  root.addEventListener('input', (e) => {
    if (e.target.id !== 'odQ') return;
    clearTimeout(qT); const v = e.target.value;
    qT = setTimeout(() => { q = v.trim(); list(); const f = $('#odQ'); f.focus(); f.setSelectionRange(v.length, v.length); }, 250);
  });

  /* อัปเดตหน้าทันทีเมื่อสถานะพัสดุเปลี่ยน */
  document.addEventListener('outlet:ship', () => { if (!O.user()) return; const cur = new URLSearchParams(location.search).get('id'); if (cur) detail(cur); else list(); });

  /* ---------------- init ---------------- */
  const id = new URLSearchParams(location.search).get('id');
  if (!O.user()) needLogin();
  else if (id) detail(id);
  else list();
})();
