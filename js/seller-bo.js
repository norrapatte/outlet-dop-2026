/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — seller-bo.js (หลังร้านผู้ขาย)
   UX ตามต้นแบบ (ไฟล์ zip): แชท · แจ้งเตือน · ภาพรวม · คำสั่งซื้อ/จัดส่ง ·
   สินค้า · นำเข้า (Bulk) · สร้างสื่อ · ยอดเงิน
   ข้อมูลสาธิตเก็บในเบราว์เซอร์ (localStorage: outlet:bo:seller)
   ===================================================================== */
(function () {
  'use strict';
  const B = window.BO;
  const { D, P, $, $$, esc, fmt, baht, sale, store, short, icon, toast, modal, closeModal, st, sw, tabs, chips, ph, kpi, av } = B;

  const ME = 'ศูนย์พัฒนาการจัดสวัสดิการสังคมผู้สูงอายุบางละมุง';
  const ME_S = short(ME);
  const MINE = P.filter((p) => p.seller === ME);
  const byId = (id) => P.find((p) => p.id === +id);
  const sku = (id) => 'LP-' + String(id).padStart(4, '0');
  const CARRIERS = ['ไปรษณีย์ไทย', 'Kerry Express', 'Flash Express', 'J&T Express'];
  const TST = ['รับเข้าระบบ', 'กำลังขนส่ง', 'กำลังนำส่ง', 'จัดส่งสำเร็จ'];
  const H = 36e5, now = Date.now();
  const SEED_V = 3;

  /* ---------------- ข้อมูลเริ่มต้น ---------------- */
  function seed() {
    const m = MINE.map((p) => p.id), pick = (i) => m[i % m.length];
    const orders = [
      { id: 'ORD-2569-000131', at: now - 2.5 * H, buyer: 'คุณวิไล ศรีสุข', items: [{ id: pick(0), q: 2 }], ship: 40, pay: 'Thai QR', status: 'wait' },
      { id: 'ORD-2569-000130', at: now - 5 * H, buyer: 'คุณมานพ รักดี', items: [{ id: pick(1), q: 1 }, { id: pick(2), q: 1 }], ship: 50, pay: 'Bill Payment', status: 'wait' },
      { id: 'ORD-2569-000127', at: now - 30 * H, buyer: 'คุณสมชาย ใจดี', items: [{ id: pick(3), q: 1 }], ship: 40, pay: 'Thai QR', status: 'ship', carrier: 'Kerry Express', trk: 'KEX2569112743', stage: 1 },
      { id: 'ORD-2569-000125', at: now - 52 * H, buyer: 'คุณนิดา ทองดี', items: [{ id: pick(4), q: 3 }], ship: 60, pay: 'Thai QR', status: 'ship', carrier: 'ไปรษณีย์ไทย', trk: 'TH0412559802', stage: 2 },
      { id: 'ORD-2569-000120', at: now - 6 * 24 * H, buyer: 'คุณอรุณ ศรีงาม', items: [{ id: pick(5), q: 1 }], ship: 40, pay: 'Bill Payment', status: 'done', carrier: 'Flash Express', trk: 'TH38015542KX', stage: 3 },
      { id: 'ORD-2569-000112', at: now - 9 * 24 * H, buyer: 'คุณปรีชา แสงทอง', items: [{ id: pick(6), q: 2 }], ship: 40, pay: 'Thai QR', status: 'done', carrier: 'J&T Express', trk: '820011457736', stage: 3 },
      { id: 'ORD-2569-000109', at: now - 11 * 24 * H, buyer: 'คุณกมล วงศ์ใหญ่', items: [{ id: pick(7), q: 1 }], ship: 40, pay: 'Thai QR', status: 'refund' }
    ];
    const prod = {};
    MINE.forEach((p, i) => { prod[p.id] = { on: i !== 9, pub: i === 8 ? 'wait' : 'ok', stock: i === 2 ? 4 : i === 6 ? 3 : p.stock, disc: p.disc }; });
    const threads = [
      { id: 'c1', name: 'คุณวิไล ศรีสุข', unread: 2, msgs: [
        { t: 'sys', x: 'วันนี้' },
        { t: 'order', o: 'ORD-2569-000131', at: now - 2.5 * H },
        { t: 'them', x: `${byId(pick(0)).name} มีสีอื่นไหมคะ`, at: now - 2.2 * H },
        { t: 'them', x: 'ส่งต่างจังหวัดกี่วันคะ', at: now - 2.1 * H }] },
      { id: 'c2', name: 'คุณสมชาย ใจดี', unread: 0, msgs: [
        { t: 'sys', x: 'เมื่อวาน' },
        { t: 'them', x: `สนใจ${byId(pick(3)).name} ค่ะ ส่งไว้ไหมคะ`, at: now - 31 * H },
        { t: 'me', x: 'ส่งภายใน 1–2 วันค่ะ ห่อกันกระแทกอย่างดีค่ะ', at: now - 30.8 * H },
        { t: 'order', o: 'ORD-2569-000127', at: now - 30 * H },
        { t: 'track', o: 'ORD-2569-000127', at: now - 26 * H }] },
      { id: 'c3', name: 'คุณนิดา ทองดี', unread: 0, msgs: [
        { t: 'sys', x: '2 วันก่อน' },
        { t: 'order', o: 'ORD-2569-000125', at: now - 52 * H },
        { t: 'track', o: 'ORD-2569-000125', at: now - 48 * H },
        { t: 'them', x: 'ได้รับแจ้งเลขพัสดุแล้วค่ะ ขอบคุณมากค่ะ', at: now - 47 * H }] }
    ];
    const notifs = [
      { id: 1, t: 'order', x: `คำสั่งซื้อใหม่ ORD-2569-000131 ชำระเงินสำเร็จ ${baht(total(orders[0]))} กรุณาจัดส่งภายใน 2 วัน`, at: now - 2.5 * H, go: 's-orders', r: false },
      { id: 2, t: 'chat', x: 'คุณวิไล ส่งข้อความใหม่ 2 ข้อความ', at: now - 2.1 * H, go: 's-chat', r: false },
      { id: 3, t: 'stock', x: `${byId(pick(2)).name} เหลือ 4 ชิ้น ควรเติมสต็อก`, at: now - 4 * H, go: 's-products', r: false },
      { id: 4, t: 'content', x: 'สื่อ "สินค้าใหม่ ฝีมือผู้สูงอายุบางละมุง" ได้รับการอนุมัติ แสดงบน Banner หน้าแรกแล้ว', at: now - 26 * H, go: 's-content', r: true },
      { id: 5, t: 'money', x: 'โอนเงินรอบ 1–15 พ.ย. 2569 จำนวน ฿8,080 เข้าบัญชี xxx-x-x4521-x แล้ว', at: now - 16 * 24 * H, go: 's-finance', r: true },
      { id: 6, t: 'system', x: 'ระบบจะปิดปรับปรุง 30 ธ.ค. 2569 เวลา 22.00–24.00 น.', at: now - 17 * 24 * H, r: true },
      { id: 7, t: 'system', x: 'กรุณาทบทวนความยินยอม (Consent) การเผยแพร่ข้อมูลร้านค้าประจำปี', at: now - 22 * 24 * H, go: 'url:seller-register.html', r: true }
    ];
    const media = [
      { id: 'm1', title: 'สินค้าใหม่ ฝีมือผู้สูงอายุบางละมุง', tpl: 1, where: 'Banner หน้าแรก, หน้าร้านของฉัน', at: now - 3 * 24 * H, status: 'ok' },
      { id: 'm2', title: 'ส่งฟรีทั่วไทย ซื้อครบ 500', tpl: 3, where: 'หน้าร้านของฉัน, Feed', at: now - 10 * 24 * H, status: 'ok' },
      { id: 'm3', title: 'ลดราคาพิเศษ รักษาโรคปวดเมื่อย', tpl: 0, where: 'Feed', at: now - 14 * 24 * H, status: 'rej', why: 'มีคำกล่าวอ้างสรรพคุณทางการแพทย์ ("รักษา")' }
    ];
    return { v: SEED_V, orders, prod, threads, notifs, media, imp: { step: 0 }, ch: { app: true, sms: true, email: false, line: true }, ntab: 'all', otab: 'all', cur: 'c1' };
  }
  function total(o) { return o.items.reduce((a, it) => a + sale(byId(it.id)) * it.q, 0) + o.ship; }
  let S = store.get('bo:seller', null);
  if (!S || S.v !== SEED_V) { S = seed(); save(); }
  function save() { store.set('bo:seller', S); }
  const prodOf = (p) => Object.assign({ on: true, pub: 'ok', stock: p.stock, disc: p.disc }, S.prod[p.id]);
  const ord = (id) => S.orders.find((o) => o.id === id);
  const ago = (ts) => { const d = Date.now() - ts; if (d < 60e3) return 'เมื่อสักครู่'; if (d < H) return Math.floor(d / 6e4) + ' นาทีที่แล้ว'; if (d < 24 * H) return Math.floor(d / H) + ' ชม.ที่แล้ว'; return B.thDate(ts); };
  const when = (ts) => `${B.thDate(ts)} ${B.thTime(ts)}`;
  function notify(t, x, go) { S.notifs.unshift({ id: Date.now(), t, x, at: Date.now(), go, r: false }); save(); B.badges(); }
  /* ส่งการแจ้งเตือนไปยังฝั่งผู้ซื้อ (กระดิ่งหน้าร้าน engage.js) */
  function pushBuyer(t, x, go) {
    const e = store.get('eng', null); if (!e || !e.notifs) return;
    e.notifs.unshift({ id: 'n' + Date.now(), t, x, at: Date.now(), go, r: false }); e.notifs = e.notifs.slice(0, 40); store.set('eng', e);
  }
  /* ส่งรายการเข้าคิวตรวจสอบของเจ้าหน้าที่ (admin.html#a-moderation) */
  function pushMod(item) { const q = store.get('bo:modq', []); q.unshift(item); store.set('bo:modq', q.slice(0, 30)); }

  const ST_O = { wait: ['รอจัดส่ง', 'wait'], ship: ['กำลังจัดส่ง', 'info'], done: ['สำเร็จ', 'ok'], refund: ['คืนเงิน/ยกเลิก', 'err'] };
  const oStatus = (o) => (o.status === 'ship' ? st(TST[o.stage], 'info') : st(...ST_O[o.status]));

  /* =====================================================================
     1) ภาพรวมร้านค้า
     ===================================================================== */
  function vDash() {
    const waiting = S.orders.filter((o) => o.status === 'wait').length;
    const days = [...Array(30)].map((_, i) => { const d = new Date(now - (29 - i) * 24 * H); return d.getDate() + '/' + (d.getMonth() + 1); });
    const sales = days.map((_, i) => Math.round(260 + 180 * Math.sin(i / 3.2) + i * 14 + ((i * 37) % 11) * 22));
    const prev = days.map((_, i) => Math.round(240 + 120 * Math.sin(i / 4 + 1) + i * 6 + ((i * 29) % 7) * 18));
    const low = MINE.filter((p) => prodOf(p).stock < 5);
    const unreadChat = S.threads.reduce((a, t) => a + t.unread, 0);
    const pend = Object.values(S.prod).filter((x) => x.pub === 'wait').length;
    const todo = [
      [`คำสั่งซื้อรอจัดส่ง`, waiting, 's-orders'], [`ข้อความที่ยังไม่ได้ตอบ`, unreadChat, 's-chat'],
      [`สินค้าใกล้หมดสต็อก`, low.length, 's-products'], [`สินค้ารออนุมัติ`, pend, 's-products'], ['สื่อที่รอตรวจสอบ', S.media.filter((m) => m.status === 'wait').length, 's-content']
    ];
    const top = MINE.slice().sort((a, b) => b.sold - a.sold).slice(0, 5);
    return ph(`สวัสดีค่ะ ${esc(ME_S)}`, `วันนี้มี <em>${waiting} คำสั่งซื้อ</em> ที่รอจัดส่ง และ ${unreadChat} ข้อความใหม่จากลูกค้า`,
      `<a class="btn btn--soft" href="shop.html?seller=${encodeURIComponent(ME)}" target="_blank" rel="noopener">${icon('eye', 18)}ดูหน้าร้าน</a><button type="button" class="btn btn--red" data-add>${icon('plus', 18)}เพิ่มสินค้า</button>`) +
    `<section class="grid g4" aria-label="ตัวชี้วัดร้านค้า">
      ${kpi({ icon: 'money', tone: 'red', label: 'ยอดขายเดือนนี้', value: '฿18,420', delta: '+12%', sub: 'เทียบเดือนก่อน ฿16,450' })}
      ${kpi({ icon: 'order', tone: 'amber', label: 'รอจัดส่ง', value: fmt(waiting), delta: waiting ? 'ด่วน' : 'ครบ', dir: waiting ? 'down' : 'up', sub: 'ควรจัดส่งภายใน 2 วัน' })}
      ${kpi({ icon: 'box', tone: 'blue', label: 'สินค้าในร้าน', value: fmt(MINE.length), delta: `${MINE.filter((p) => prodOf(p).on).length} เปิดขาย`, dir: 'flat', sub: `${low.length} รายการใกล้หมด` })}
      ${kpi({ icon: 'star', tone: 'green', label: 'คะแนนร้าน', value: '4.9★', delta: '+0.1', sub: 'จาก 86 รีวิว' })}
    </section>
    <section class="grid g21 mt">
      <article class="card pad"><div class="card__h"><div><h2>ยอดขายรายวัน</h2><p>30 วันล่าสุด เทียบช่วงก่อนหน้า</p></div>${B.legend([['เดือนนี้', 1, '#C4040A'], ['เดือนก่อน', 1, '#BDBDBD']])}</div>
        <div class="chart-box">${B.line([{ name: 'เดือนนี้', data: sales, color: '#C4040A' }, { name: 'เดือนก่อน', data: prev, color: '#BDBDBD' }], days, { money: true, label: 'ยอดขายรายวัน 30 วัน' })}</div></article>
      <article class="card pad"><div class="card__h"><div><h2>สิ่งที่ต้องทำ</h2><p>เรียงตามความเร่งด่วน</p></div></div>
        ${todo.map(([t, n, go]) => `<a class="todo" href="#${go}"><span>${t}</span>${n ? `<span class="nb">${n}</span>` : st('ครบแล้ว', 'ok')}</a>`).join('')}</article>
    </section>
    <section class="grid g21 mt">
      <article class="card pad"><div class="card__h"><div><h2>คำสั่งซื้อล่าสุด</h2><p>อัปเดตสถานะแบบเรียลไทม์จากบริษัทขนส่ง</p></div><a class="btn btn--blue btn--sm" href="#s-orders">ดูทั้งหมด</a></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ลูกค้า</th><th>เลขที่</th><th class="r">ยอด</th><th>สถานะ</th><th class="r">จัดการ</th></tr></thead><tbody>
        ${S.orders.slice(0, 5).map((o) => `<tr><td><div class="who">${av(o.buyer, 36)}<b>${esc(o.buyer)}</b></div></td><td class="muted">${o.id}</td><td class="r num">${baht(total(o))}</td><td>${oStatus(o)}</td><td class="r"><button type="button" class="btn btn--soft btn--sm" data-odetail="${o.id}">รายละเอียด</button></td></tr>`).join('')}
        </tbody></table></div></article>
      <article class="card pad"><div class="card__h"><div><h2>สินค้าขายดี</h2><p>ยอดขายสะสม</p></div></div>
        ${top.map((p) => `<div class="rowi"><img src="${p.img}" alt="" loading="lazy"><div class="rowi__b"><b>${esc(p.name)}</b><span class="hint">${baht(sale(p))} · คงเหลือ ${prodOf(p).stock}</span></div><b>${fmt(p.sold)}</b></div>`).join('')}</article>
    </section>`;
  }

  /* =====================================================================
     2) คำสั่งซื้อ / จัดส่ง
     ===================================================================== */
  function vOrders() {
    const cnt = (k) => (k === 'all' ? S.orders.length : S.orders.filter((o) => o.status === k).length);
    const L = S.otab === 'all' ? S.orders : S.orders.filter((o) => o.status === S.otab);
    return ph('คำสั่งซื้อ / จัดส่ง', 'ยืนยันจัดส่งแล้วระบบจะส่ง <em>Tracking Card</em> เข้าห้องแชทของผู้ซื้ออัตโนมัติ และติดตามสถานะผ่าน Webhook ของบริษัทขนส่ง',
      `<button type="button" class="btn btn--ghost" data-export="คำสั่งซื้อ.xlsx">${icon('down', 18)}ส่งออก</button>`) +
    chips([['all', `ทั้งหมด <em>${cnt('all')}</em>`], ['wait', `รอจัดส่ง <em>${cnt('wait')}</em>`], ['ship', `กำลังจัดส่ง <em>${cnt('ship')}</em>`], ['done', `สำเร็จ <em>${cnt('done')}</em>`], ['refund', `คืนเงิน/ยกเลิก <em>${cnt('refund')}</em>`]], S.otab, 'otab') +
    `<article class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>เลขที่</th><th>วันที่</th><th>ผู้ซื้อ</th><th>สินค้า</th><th class="r">ยอด</th><th>การชำระ</th><th>สถานะจัดส่ง</th><th class="r">จัดการ</th></tr></thead><tbody>
    ${L.map((o) => {
      const p = byId(o.items[0].id), more = o.items.length - 1;
      let act = `<button type="button" class="btn btn--soft btn--sm" data-odetail="${o.id}">รายละเอียด</button>`;
      if (o.status === 'wait') act = `<button type="button" class="btn btn--red btn--sm" data-shipm="${o.id}">ยืนยันจัดส่ง</button>`;
      if (o.status === 'ship') act = `<button type="button" class="btn btn--ghost btn--sm" data-hook="${o.id}" title="จำลองการแจ้งสถานะจากบริษัทขนส่ง">${icon('refresh', 16)}จำลอง Webhook ขนส่ง</button>`;
      return `<tr><td><b>${o.id}</b></td><td class="muted">${when(o.at)}</td><td>${esc(o.buyer)}</td>
        <td><div class="who"><img class="thumb" src="${p.img}" alt="" loading="lazy"><span>${esc(p.name)} ×${o.items[0].q}${more ? `<br><span class="hint">และอีก ${more} รายการ</span>` : ''}</span></div></td>
        <td class="r num">${baht(total(o))}</td><td>${o.status === 'refund' ? st('คืนเงินแล้ว', 'mute') : st('ชำระสำเร็จ', 'ok')}<div class="hint">${o.pay}</div></td>
        <td>${oStatus(o)}${o.trk ? `<div class="hint">${esc(o.carrier)} · ${esc(o.trk)}</div>` : ''}</td><td class="r">${act}</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="c muted" style="padding:40px">ไม่มีคำสั่งซื้อในสถานะนี้</td></tr>'}
    </tbody></table></div></article>`;
  }
  function shipModal(id) {
    modal(`<h2>ยืนยันการจัดส่ง</h2><p class="muted" style="margin-bottom:20px">คำสั่งซื้อ ${id} · ${esc(ord(id).buyer)}</p>
      <div class="fld"><label for="carr">บริษัทขนส่ง</label><select id="carr" class="in">${CARRIERS.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="fld"><label for="trkno">เลขพัสดุ (Tracking Number)</label><input id="trkno" class="in" value="TH${Math.floor(1e9 + Math.random() * 9e9)}"><span class="hint">หรือกด "จองขนส่งผ่าน API" เพื่อรับเลขพัสดุอัตโนมัติ</span></div>
      <div class="card pad" style="background:var(--surface);box-shadow:none;font-size:13px">เมื่อยืนยัน ระบบจะสร้าง <b>Tracking Message</b> ส่งเข้าห้องแชทของผู้ซื้ออัตโนมัติ และตั้งค่า Webhook กับบริษัทขนส่ง</div>
      <div class="modal__act"><button type="button" class="btn btn--ghost" data-api>จองขนส่งผ่าน API</button><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-doship="${id}">ยืนยันจัดส่ง</button></div>`);
  }
  function doShip(id) {
    const o = ord(id), carr = $('#carr').value, trk = $('#trkno').value.trim();
    if (!trk) { toast('กรุณากรอกเลขพัสดุ'); $('#trkno').focus(); return; }
    Object.assign(o, { status: 'ship', carrier: carr, trk, stage: 0 });
    const th = S.threads.find((t) => t.name === o.buyer) || (S.threads.push({ id: 'c' + Date.now(), name: o.buyer, unread: 0, msgs: [{ t: 'order', o: id, at: o.at }] }), S.threads[S.threads.length - 1]);
    th.msgs.push({ t: 'track', o: id, at: Date.now() });
    save(); closeModal(); B.render();
    pushBuyer('ship', `${ME_S} จัดส่ง ${id} แล้ว · ${carr} ${trk}`, 'url:orders.html');
    toast(`ยืนยันจัดส่งแล้ว · ส่ง Tracking Card ให้${o.buyer}ทางแชท`);
  }
  function hook(id) {
    const o = ord(id); if (o.status !== 'ship') return;
    o.stage = Math.min(o.stage + 1, 3);
    if (o.stage === 3) { o.status = 'done'; notify('order', `${id} จัดส่งสำเร็จ ผู้ซื้อได้รับสินค้าแล้ว`, 's-orders'); }
    save(); B.render();
    pushBuyer('ship', `พัสดุ ${o.trk} ${TST[o.stage]}`, 'url:orders.html');
    toast(`Webhook ${o.carrier}: ${TST[o.stage]}`);
  }
  function orderDetail(id) {
    const o = ord(id);
    modal(`<h2>${o.id}</h2><p class="muted">${when(o.at)} · ${esc(o.buyer)} · ${o.pay}</p>
      <div style="margin:16px 0">${o.items.map((it) => { const p = byId(it.id); return `<div class="rowi"><img src="${p.img}" alt=""><div class="rowi__b"><b>${esc(p.name)}</b><span class="hint">${sku(p.id)} · ${baht(sale(p))} × ${it.q}</span></div><b>${baht(sale(p) * it.q)}</b></div>`; }).join('')}
      <div class="rowi"><div class="rowi__b">ค่าจัดส่ง</div><b>${baht(o.ship)}</b></div><div class="rowi"><div class="rowi__b"><b>ยอดรวม</b></div><b style="font-size:18px">${baht(total(o))}</b></div></div>
      ${o.trk ? `<p class="sec-h">ติดตามพัสดุ · ${esc(o.carrier)} ${esc(o.trk)}</p><div class="stepper" style="margin-top:12px">${TST.map((t, i) => `<div data-n="${i + 1}" class="${i < o.stage || o.status === 'done' ? 'done' : i === o.stage ? 'on' : ''}">${t}</div>`).join('')}</div>` : ''}
      <div class="modal__act"><button type="button" class="btn btn--soft" data-close>ปิด</button>${o.status === 'wait' ? `<button type="button" class="btn btn--red" data-shipm="${o.id}">ยืนยันจัดส่ง</button>` : ''}</div>`);
  }

  /* =====================================================================
     3) แชทกับลูกค้า
     ===================================================================== */
  function bubble(m) {
    if (m.t === 'sys') return `<span class="msg-sys">${esc(m.x)}</span>`;
    if (m.t === 'order') { const o = ord(m.o); if (!o) return ''; const p = byId(o.items[0].id); return `<div class="ocard"><div class="ocard__h">คำสั่งซื้อ ${o.id}</div><div class="ocard__b"><div class="who"><img class="thumb" src="${p.img}" alt=""><span>${esc(p.name)} ×${o.items[0].q}${o.items.length > 1 ? ` +${o.items.length - 1}` : ''}</span></div><span>ยอดชำระ <b>${baht(total(o))}</b> · ${st('ชำระสำเร็จ', 'ok')}</span></div></div>`; }
    if (m.t === 'track') { const o = ord(m.o); if (!o || !o.trk) return ''; return `<div class="ocard ocard--me"><div class="ocard__h ocard__h--trk" style="background:var(--text)">${icon('order', 16)} Tracking · ${esc(o.carrier)}</div><div class="ocard__b"><span>เลขพัสดุ <b>${esc(o.trk)}</b></span><span>สถานะล่าสุด: ${st(o.status === 'done' ? 'จัดส่งสำเร็จ' : TST[o.stage], o.status === 'done' ? 'ok' : 'info')}</span><div class="prog"><i style="width:${((o.stage + 1) / 4) * 100}%"></i></div></div></div>`; }
    return `<div class="msg msg--${m.t === 'me' ? 'me' : 'them'}">${esc(m.x)}<small>${B.thTime(m.at)}</small></div>`;
  }
  function vChat() {
    const th = S.threads.find((t) => t.id === S.cur) || S.threads[0];
    return ph('แชทกับลูกค้า', 'ตอบลูกค้าได้ทันที ระบบแนบการ์ดคำสั่งซื้อและสถานะพัสดุในห้องแชทให้อัตโนมัติ') +
    `<article class="card chat"><div class="chat__list" role="list">${S.threads.map((t) => { const last = t.msgs.filter((m) => m.x).slice(-1)[0]; return `<button type="button" role="listitem" class="chat__ti" data-thread="${t.id}" aria-current="${t.id === th.id}">${av(t.name)}<span style="flex:1;min-width:0"><b>${esc(t.name)}</b><small>${esc(last ? last.x : 'การ์ดคำสั่งซื้อ')}</small></span>${t.unread ? `<i class="nb">${t.unread}</i>` : ''}</button>`; }).join('')}</div>
      <div class="chat__win"><div class="chat__hd">${av(th.name)}<div><b>${esc(th.name)}</b><div class="hint">ผู้ซื้อ · ตอบกลับภายใน 1 ชม.</div></div></div>
        <div class="chat__body" id="chatBody" aria-live="polite">${th.msgs.map(bubble).join('')}</div>
        <div class="chips" style="padding:12px 20px 0;margin:0">${['ขอบคุณที่สั่งซื้อค่ะ', 'จัดส่งภายใน 1–2 วันค่ะ', 'ต่างจังหวัด 2–3 วันทำการค่ะ', 'มีสินค้าพร้อมส่งค่ะ'].map((q) => `<button type="button" class="chip" data-quick="${esc(q)}">${q}</button>`).join('')}</div>
        <form class="chat__in" id="chatForm"><label class="vh" for="chatIn">พิมพ์ข้อความ</label><input id="chatIn" class="in" placeholder="พิมพ์ข้อความถึง${esc(th.name)}" autocomplete="off"><button class="btn btn--dark" type="submit">${icon('send', 18)}ส่ง</button></form></div></article>`;
  }
  function afterChat(v) {
    const th = S.threads.find((t) => t.id === S.cur) || S.threads[0];
    if (th.unread) { th.unread = 0; save(); B.render(); return; }
    const body = $('#chatBody', v); body.scrollTop = body.scrollHeight;
    $('#chatForm', v).addEventListener('submit', (e) => { e.preventDefault(); send($('#chatIn').value); });
  }
  function send(x) {
    x = (x || '').trim(); if (!x) return;
    const th = S.threads.find((t) => t.id === S.cur) || S.threads[0];
    th.msgs.push({ t: 'me', x, at: Date.now() }); save(); B.render(); $('#chatIn').focus();
    setTimeout(() => { th.msgs.push({ t: 'them', x: 'ขอบคุณค่ะ 🙏', at: Date.now() }); save(); if (B.cur === 's-chat' && S.cur === th.id) { B.render(); } else { th.unread++; save(); B.badges(); } }, 2200);
  }

  /* =====================================================================
     4) สินค้าของฉัน
     ===================================================================== */
  const PF = { q: '', cat: '', st: '' };
  function vProducts() {
    const L = MINE.concat(S.extra || []).filter((p) => { const x = prodOf(p); return (!PF.q || (p.name + sku(p.id)).toLowerCase().includes(PF.q.toLowerCase())) && (!PF.cat || p.cat === PF.cat) && (!PF.st || (PF.st === 'off' ? !x.on : PF.st === 'low' ? x.stock < 5 : x.pub === PF.st)); });
    return ph('สินค้าของฉัน', `${MINE.length + (S.extra || []).length} รายการ · สินค้าใหม่และการแก้ไขราคาต้องผ่านการอนุมัติของเจ้าหน้าที่กองทุน`,
      `<a class="btn btn--ghost" href="#s-import">${icon('upload', 18)}นำเข้าหลายรายการ</a><button type="button" class="btn btn--red" data-add>${icon('plus', 18)}เพิ่มสินค้า</button>`) +
    `<div class="tool"><label class="vh" for="pq">ค้นหาสินค้า</label><input id="pq" class="in" type="search" placeholder="ค้นหาชื่อสินค้า หรือ SKU" value="${esc(PF.q)}" style="flex:1;min-width:220px">
      <label class="vh" for="pc">หมวดหมู่</label><select id="pc" class="in"><option value="">ทุกหมวดหมู่</option>${Object.entries(D.categories).map(([k, v]) => `<option value="${k}" ${PF.cat === k ? 'selected' : ''}>${esc(v.name || v)}</option>`).join('')}</select>
      <label class="vh" for="ps">สถานะ</label><select id="ps" class="in"><option value="">ทุกสถานะ</option>${[['ok', 'เผยแพร่'], ['wait', 'รออนุมัติ'], ['off', 'ปิดการขาย'], ['low', 'ใกล้หมดสต็อก']].map(([k, v]) => `<option value="${k}" ${PF.st === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <article class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>สินค้า</th><th>หมวด</th><th class="r">ราคา</th><th>ส่วนลด</th><th class="r">คงเหลือ</th><th>สถานะ</th><th class="c">เปิดขาย</th><th class="r">จัดการ</th></tr></thead><tbody>
    ${L.map((p) => { const x = prodOf(p); const cat = D.categories[p.cat]; return `<tr><td><div class="who"><img class="thumb" src="${p.img}" alt="" loading="lazy"><span><b>${esc(p.name)}</b><br><span class="hint">${sku(p.id)}</span></span></div></td>
      <td class="muted">${esc(cat ? cat.name || cat : '-')}</td><td class="r num">${p.price == null ? '<span class="muted">สอบถาม</span>' : baht(p.price)}</td>
      <td>${x.disc ? `<button type="button" class="st st--err" data-disc="${p.id}">-${x.disc}%</button>` : `<button type="button" class="link" data-disc="${p.id}">+ ตั้งส่วนลด</button>`}</td>
      <td class="r num" style="${x.stock < 5 ? 'color:var(--primary-deep)' : ''}">${fmt(x.stock)}${x.stock < 5 ? '<div class="hint" style="color:inherit">ใกล้หมด</div>' : ''}</td>
      <td>${x.pub === 'ok' ? st('เผยแพร่', 'ok') : st('รออนุมัติ', 'wait')}</td><td class="c">${sw(x.on, `data-on="${p.id}"`, 'เปิดขาย ' + p.name)}</td>
      <td class="r"><button type="button" class="btn btn--soft btn--sm" data-edit="${p.id}">${icon('edit', 16)}แก้ไข</button></td></tr>`; }).join('') || '<tr><td colspan="8" class="c muted" style="padding:40px">ไม่พบสินค้าตามเงื่อนไข</td></tr>'}
    </tbody></table></div></article>`;
  }
  function afterProducts(v) {
    const q = $('#pq', v); q.addEventListener('input', () => { PF.q = q.value; const pos = q.selectionStart; B.render(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); });
    $('#pc', v).addEventListener('change', (e) => { PF.cat = e.target.value; B.render(); });
    $('#ps', v).addEventListener('change', (e) => { PF.st = e.target.value; B.render(); });
  }
  const findP = (id) => byId(id) || (S.extra || []).find((p) => p.id === +id);
  function editModal(id) {
    const p = findP(id), x = prodOf(p);
    modal(`<h2>แก้ไขสินค้า</h2><p class="muted" style="margin-bottom:20px">${sku(p.id)} · ${esc(p.name)}</p>
      <div class="grid g2" style="gap:12px"><div class="fld"><label for="ePrice">ราคา (บาท)</label><input id="ePrice" class="in" type="number" min="0" value="${p.price == null ? '' : p.price}"></div>
      <div class="fld"><label for="eStock">คงเหลือ</label><input id="eStock" class="in" type="number" min="0" value="${x.stock}"></div></div>
      <p class="hint">การเปลี่ยนราคาจะส่งให้เจ้าหน้าที่อนุมัติก่อนแสดงผล · การปรับสต็อกมีผลทันที</p>
      <div class="modal__act"><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-saveedit="${p.id}">บันทึก</button></div>`);
  }
  function saveEdit(id) {
    const p = findP(id), x = (S.prod[id] = prodOf(p));
    const price = $('#ePrice').value, stock = Math.max(0, parseInt($('#eStock').value, 10) || 0);
    x.stock = stock;
    if (price !== '' && +price !== p.price) { x.pub = 'wait'; pushMod({ id: 'q' + Date.now(), kind: 'สินค้า (แก้ไขราคา)', title: `${p.name} ${baht(p.price)} → ${baht(+price)}`, by: ME_S, img: p.img, at: Date.now() }); }
    save(); closeModal(); B.render(); toast(x.pub === 'wait' ? 'บันทึกแล้ว · ราคาใหม่รอเจ้าหน้าที่อนุมัติ' : 'บันทึกสต็อกแล้ว');
  }
  function discModal(id) {
    const p = findP(id), x = prodOf(p);
    modal(`<h2>ตั้งส่วนลด</h2><p class="muted" style="margin-bottom:20px">${esc(p.name)} · ราคาปกติ ${p.price == null ? 'สอบถาม' : baht(p.price)}</p>
      ${chips([[0, 'ไม่มี'], [5, '5%'], [10, '10%'], [15, '15%'], [20, '20%'], [30, '30%']].map(([k, v]) => [String(k), v]), String(x.disc || 0), 'dpick')}
      <p id="dPrev" class="sec-h"></p>
      <div class="modal__act"><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-savedisc="${p.id}">บันทึกส่วนลด</button></div>`, (box) => {
      const upd = () => { const d = +$('[data-dpick][aria-pressed="true"]', box).dataset.dpick; $('#dPrev', box).textContent = p.price == null ? 'สินค้าราคาสอบถาม ส่วนลดจะใช้เมื่อกำหนดราคา' : `ราคาหลังลด ${baht(Math.round((p.price * (100 - d)) / 100))}`; };
      box.addEventListener('click', (e) => { const c = e.target.closest('[data-dpick]'); if (c) { $$('[data-dpick]', box).forEach((b) => b.setAttribute('aria-pressed', b === c)); upd(); } });
      upd();
    });
  }
  function addModal() {
    modal(`<h2>เพิ่มสินค้า</h2><p class="muted" style="margin-bottom:20px">สินค้าใหม่จะแสดงบนหน้าร้านหลังเจ้าหน้าที่อนุมัติ (ภายใน 1 วันทำการ)</p>
      <div class="fld"><label for="nName">ชื่อสินค้า</label><input id="nName" class="in" placeholder="เช่น ตะกร้าสานผักตบชวา"></div>
      <div class="grid g2" style="gap:12px"><div class="fld"><label for="nCat">หมวดหมู่</label><select id="nCat" class="in">${Object.entries(D.categories).map(([k, v]) => `<option value="${k}">${esc(v.name || v)}</option>`).join('')}</select></div>
      <div class="fld"><label for="nPrice">ราคา (บาท)</label><input id="nPrice" class="in" type="number" min="0" placeholder="0"></div></div>
      <div class="fld"><label for="nStock">จำนวนพร้อมขาย</label><input id="nStock" class="in" type="number" min="0" value="10"></div>
      <div class="modal__act"><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-saveadd>ส่งให้เจ้าหน้าที่อนุมัติ</button></div>`);
  }
  function saveAdd() {
    const name = $('#nName').value.trim(); if (!name) { toast('กรุณากรอกชื่อสินค้า'); $('#nName').focus(); return; }
    const id = 9000 + (S.extra || []).length + 1, img = MINE[(S.extra || []).length % MINE.length].img;
    const p = { id, name, cat: $('#nCat').value, price: +$('#nPrice').value || null, stock: +$('#nStock').value || 0, disc: 0, img, sold: 0, seller: ME };
    S.extra = (S.extra || []).concat(p); S.prod[id] = { on: true, pub: 'wait', stock: p.stock, disc: 0 };
    pushMod({ id: 'q' + Date.now(), kind: 'สินค้าใหม่', title: name, by: ME_S, img, at: Date.now() });
    save(); closeModal(); PF.q = ''; PF.st = ''; if (B.cur !== 's-products') B.go('s-products'); else B.render(); toast('ส่งสินค้าใหม่ให้เจ้าหน้าที่อนุมัติแล้ว');
  }

  /* =====================================================================
     5) นำเข้าสินค้า (Bulk)
     ===================================================================== */
  const IMP_ROWS = (() => {
    const pool = P.slice(0, 120), out = [];
    const errs = { 5: ['err', 'ไม่มีราคา'], 13: ['fix', 'หมวดหมู่ไม่ตรงรายการ'], 21: ['err', 'รูปภาพเสียหาย'], 30: ['fix', 'ชื่อสินค้ายาวเกิน 120 ตัว'], 38: ['err', 'ไม่มีรหัสผู้ขาย'] };
    for (let i = 0; i < 43; i++) { const p = pool[(i * 7) % pool.length]; out.push({ n: i + 1, p, r: errs[i] || ['ok', ''] }); }
    return out;
  })();
  function vImport() {
    const I = S.imp, step = I.step;
    const stepTxt = ['อัปโหลดไฟล์', 'ตรวจสอบข้อมูล', 'แก้ไขข้อผิดพลาด', 'ส่งอนุมัติ/เผยแพร่'];
    const stepper = `<div class="stepper" aria-label="ขั้นตอนนำเข้า">${stepTxt.map((t, i) => `<div data-n="${i + 1}" class="${i < step ? 'done' : i === step ? 'on' : ''}" ${i === step ? 'aria-current="step"' : ''}>${t}</div>`).join('')}</div>`;
    const head = ph('นำเข้าสินค้า (Bulk Import)', 'นำเข้าสินค้าหลายรายการพร้อมกันจากไฟล์ Excel/CSV ระบบตรวจสอบข้อมูลให้อัตโนมัติก่อนส่งให้เจ้าหน้าที่อนุมัติ',
      `<button type="button" class="btn btn--ghost" data-export="แม่แบบนำเข้าสินค้า.xlsx">${icon('down', 18)}ดาวน์โหลดแม่แบบ</button>`);
    if (step === 0) {
      return head + `<article class="card pad">${stepper}
        <label class="drop" id="drop" for="impFile">${icon('upload', 36)}<b>ลากไฟล์มาวาง หรือคลิกเพื่อเลือกไฟล์</b><span>รองรับ .xlsx .csv ขนาดไม่เกิน 10 MB · รูปภาพแนบเป็น .zip ได้</span><input id="impFile" type="file" accept=".xlsx,.csv,.zip" class="vh"></label>
        ${I.loading ? `<div style="margin-top:20px"><div class="card__h"><span>กำลังอ่านไฟล์ <b>${esc(I.file)}</b></span><b id="impPct">0%</b></div><div class="prog"><i id="impBar" style="width:0"></i></div></div>` : `<div style="margin-top:16px;text-align:center"><button type="button" class="btn btn--blue" data-impdemo>ใช้ไฟล์ตัวอย่าง (43 รายการ)</button></div>`}</article>`;
    }
    const fixed = step >= 2, rows = IMP_ROWS.map((r) => (fixed && r.r[0] === 'fix' ? Object.assign({}, r, { r: ['ok', 'แก้ไขแล้ว'] }) : r));
    const c = (k) => rows.filter((r) => r.r[0] === k).length;
    const regCnt = Object.keys(D.regions).map((k) => [D.regions[k].name, rows.filter((r) => r.p.reg === k).length, D.regions[k].color]);
    const done = step >= 3;
    return head + `<article class="card pad">${stepper}
      ${done ? `<div style="text-align:center;padding:24px 0"><span class="kpi__ic kpi__ic--green" style="margin:0 auto 12px">${icon('check', 26)}</span><h2 style="font-size:22px">ส่งให้เจ้าหน้าที่อนุมัติแล้ว ${c('ok')} รายการ</h2><p class="muted" style="margin:6px 0 16px">เจ้าหน้าที่กองทุนจะตรวจสอบภายใน 1 วันทำการ แจ้งผลผ่านการแจ้งเตือน</p><button type="button" class="btn btn--soft" data-impreset>นำเข้าไฟล์ใหม่</button></div>` : `
      <div class="grid g4">${[['ทั้งหมด', rows.length, 'mute'], ['ผ่าน', c('ok'), 'ok'], ['ต้องแก้ไข', c('fix'), 'wait'], ['ไม่ผ่าน', c('err'), 'err']].map(([l, n, t]) => `<div class="card pad" style="box-shadow:none;background:var(--surface)"><span class="kpi__l">${l}</span><b class="kpi__v" style="display:block">${n}</b>${st(l, t)}</div>`).join('')}</div>
      <div class="mt" style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center">${B.legend(regCnt, false)}<div style="display:flex;gap:10px;flex-wrap:wrap">
        ${c('fix') ? `<button type="button" class="btn btn--dark" data-impfix>แก้ไข ${c('fix')} รายการ</button>` : ''}
        <button type="button" class="btn btn--red" data-impsend ${c('fix') ? 'disabled title="แก้ไขรายการที่ต้องแก้ไขก่อน"' : ''}>ส่งให้เจ้าหน้าที่อนุมัติ (${c('ok')} รายการ)</button></div></div>`}
    </article>
    ${done ? '' : `<article class="card mt"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>แถว</th><th>สินค้า</th><th>ภูมิภาค</th><th class="r">ราคา</th><th>ผลตรวจ</th><th>หมายเหตุ</th></tr></thead><tbody>
      ${rows.slice().sort((a, b) => ({ err: 0, fix: 1, ok: 2 }[a.r[0]] - { err: 0, fix: 1, ok: 2 }[b.r[0]])).map((r) => `<tr><td class="muted">${r.n}</td><td><div class="who"><img class="thumb" src="${r.p.img}" alt="" loading="lazy"><b>${esc(r.p.name)}</b></div></td><td><span class="legend"><span><i style="background:${D.regions[r.p.reg].color}"></i>${esc(D.regions[r.p.reg].name)}</span></span></td><td class="r num">${r.r[1] === 'ไม่มีราคา' ? '—' : r.p.price == null ? '—' : baht(r.p.price)}</td><td>${st(...{ ok: ['ผ่าน', 'ok'], fix: ['ต้องแก้ไข', 'wait'], err: ['ไม่ผ่าน', 'err'] }[r.r[0]])}</td><td class="muted">${esc(r.r[1])}</td></tr>`).join('')}
    </tbody></table></div></article>`}`;
  }
  function afterImport(v) {
    const f = $('#impFile', v), drop = $('#drop', v); if (!f) return;
    const start = (name) => {
      S.imp = { step: 0, loading: true, file: name }; B.render(); let pct = 0;
      const t = setInterval(() => { pct = Math.min(100, pct + 9 + Math.random() * 12); const bar = $('#impBar'), lab = $('#impPct'); if (bar) bar.style.width = pct + '%'; if (lab) lab.textContent = Math.round(pct) + '%'; if (pct >= 100) { clearInterval(t); S.imp = { step: 1, file: name }; save(); B.render(); toast('ตรวจสอบข้อมูลเสร็จ 43 รายการ'); } }, 140);
    };
    f.addEventListener('change', () => f.files[0] && start(f.files[0].name));
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => { const fl = e.dataTransfer.files[0]; if (fl) start(fl.name); });
    const demo = $('[data-impdemo]', v); if (demo) demo.addEventListener('click', () => start('สินค้า_ธันวาคม2569.xlsx'));
  }

  /* =====================================================================
     6) สร้างสื่อประชาสัมพันธ์
     ===================================================================== */
  const TPL = [['ลดราคาพิเศษ', '#C4040A', 'SALE'], ['สินค้าใหม่', '#0F0F0F', 'NEW'], ['ของฝากเทศกาล', '#8A5A00', 'GIFT'], ['ส่งฟรีทั่วไทย', '#065FD4', 'FREE']];
  const PLACES = [['store', 'หน้าร้านของฉัน', false], ['product', 'หน้าสินค้า', false], ['home', 'Banner หน้าแรก', true], ['feed', 'Feed', false]];
  function vContent() {
    const C = S.cdraft || (S.cdraft = { tpl: 0, title: 'ลดพิเศษส่งท้ายปี', sub: 'งานฝีมือผู้สูงอายุ บางละมุง ลดสูงสุด 30%', img: MINE[0].id, places: ['store', 'feed'] });
    const t = TPL[C.tpl], img = (findP(C.img) || MINE[0]).img;
    return ph('สร้างสื่อประชาสัมพันธ์', 'เลือกแม่แบบ ใส่ข้อความ เลือกรูปสินค้า แล้วส่งตรวจสอบ เจ้าหน้าที่จะตรวจเนื้อหาก่อนเผยแพร่') +
    `<section class="grid g12"><article class="card pad">
      <p class="sec-h">1. แม่แบบ</p><div class="tpls">${TPL.map(([n, c], i) => `<button type="button" class="tpl" style="background:${c}" aria-pressed="${i === C.tpl}" data-tpl="${i}">${n}</button>`).join('')}</div>
      <p class="sec-h">2. ข้อความ</p>
      <div class="fld"><label for="cT">หัวข้อ (ไม่เกิน 40 ตัว)</label><input id="cT" class="in" maxlength="40" value="${esc(C.title)}"></div>
      <div class="fld"><label for="cS">ข้อความรอง</label><input id="cS" class="in" maxlength="80" value="${esc(C.sub)}"></div>
      <p class="hint" id="cWarn" style="color:var(--primary-deep);margin:-8px 0 12px" hidden>พบคำที่อาจเป็นการกล่าวอ้างสรรพคุณทางการแพทย์ เนื้อหาอาจไม่ผ่านการตรวจสอบ</p>
      <p class="sec-h">3. รูปสินค้า</p><div class="pics">${MINE.slice(0, 6).map((p) => `<button type="button" aria-pressed="${p.id === C.img}" data-cimg="${p.id}" aria-label="${esc(p.name)}"><img src="${p.img}" alt=""></button>`).join('')}</div>
      <p class="sec-h">4. ตำแหน่งที่แสดง</p>${PLACES.map(([k, n, appr]) => `<label class="chk"><input type="checkbox" data-place="${k}" ${C.places.includes(k) ? 'checked' : ''}>${n}${appr ? ' <span class="hint">(ต้องอนุมัติ)</span>' : ''}</label>`).join('')}
      <div style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn--red" data-csend>ส่งตรวจสอบเนื้อหา</button></div>
    </article>
    <div><article class="card pad"><div class="card__h"><div><h2>ตัวอย่าง</h2><p>Banner 1584 × 488 px</p></div><span class="live">PREVIEW</span></div>
      <div class="banner" id="cPrev" style="background:${t[1]}"><div class="banner__c"><span class="banner__tag">${t[2]}</span><h3 id="pvT">${esc(C.title)}</h3><p id="pvS">${esc(C.sub)}</p><span class="banner__cta">ช้อปเลย</span></div><img src="${img}" alt=""></div></article>
    <article class="card pad mt"><div class="card__h"><div><h2>สื่อของฉัน</h2></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>สื่อ</th><th>ตำแหน่ง</th><th>สถานะ</th></tr></thead><tbody>
      ${S.media.map((m) => `<tr><td><b>${esc(m.title)}</b><div class="hint">${TPL[m.tpl][0]} · ${B.thDate(m.at)}</div></td><td class="muted">${esc(m.where)}</td><td>${{ ok: st('เผยแพร่แล้ว', 'ok'), wait: st('รอตรวจสอบ', 'wait'), rej: st('ไม่อนุมัติ', 'err') }[m.status]}${m.why ? `<div class="hint">${esc(m.why)}</div>` : ''}</td></tr>`).join('')}
    </tbody></table></div></article></div></section>`;
  }
  const BANNED = /รักษา|หายขาด|ป้องกันโรค|100%/;
  function afterContent(v) {
    const C = S.cdraft;
    const upd = () => { C.title = $('#cT').value; C.sub = $('#cS').value; $('#pvT').textContent = C.title || 'หัวข้อ'; $('#pvS').textContent = C.sub; $('#cWarn').hidden = !BANNED.test(C.title + C.sub); save(); };
    $('#cT', v).addEventListener('input', upd); $('#cS', v).addEventListener('input', upd); upd();
    $$('[data-place]', v).forEach((c) => c.addEventListener('change', () => { C.places = $$('[data-place]:checked').map((x) => x.dataset.place); save(); }));
  }
  function sendContent() {
    const C = S.cdraft; if (!C.title.trim()) { toast('กรุณาใส่หัวข้อ'); return; } if (!C.places.length) { toast('เลือกตำแหน่งที่แสดงอย่างน้อย 1 ตำแหน่ง'); return; }
    const where = PLACES.filter((p) => C.places.includes(p[0])).map((p) => p[1]).join(', ');
    S.media.unshift({ id: 'm' + Date.now(), title: C.title, tpl: C.tpl, where, at: Date.now(), status: 'wait' });
    pushMod({ id: 'q' + Date.now(), kind: C.places.includes('home') ? 'Banner หน้าแรก' : 'Feed / หน้าร้าน', title: C.title + ' — ' + C.sub, by: ME_S, img: findP(C.img).img, at: Date.now() });
    save(); B.render(); toast('ส่งตรวจสอบเนื้อหาแล้ว เจ้าหน้าที่จะแจ้งผลภายใน 1 วันทำการ');
  }

  /* =====================================================================
     7) ยอดเงินที่จะได้รับ
     ===================================================================== */
  function vFinance() {
    const rounds = [['16–30 พ.ย. 2569', 18420, 260, 'รอโอน (5 ธ.ค.)', 'wait'], ['1–15 พ.ย. 2569', 8340, 260, 'โอนแล้ว 16 พ.ย.', 'ok'], ['16–31 ต.ค. 2569', 11250, 0, 'โอนแล้ว 1 พ.ย.', 'ok'], ['1–15 ต.ค. 2569', 9680, 120, 'โอนแล้ว 16 ต.ค.', 'ok']];
    const m = ['ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    return ph('ยอดเงินที่จะได้รับ', 'กองทุนไม่เก็บค่าธรรมเนียมการขาย · โอนเงินเข้าบัญชีผู้ขายทุกวันที่ 1 และ 16 ของเดือน',
      `<button type="button" class="btn btn--ghost" data-export="รายการเงินเข้า.pdf">${icon('down', 18)}ส่งออก PDF</button>`) +
    `<section class="grid g4">
      ${kpi({ icon: 'money', tone: 'red', label: 'ยอดขายรวม', value: '฿18,420', delta: '+12%', sub: 'รอบ 16–30 พ.ย.' })}
      ${kpi({ icon: 'tag', tone: 'blue', label: 'ค่าธรรมเนียม', value: '฿0', delta: 'ฟรี', dir: 'flat', sub: 'กองทุนไม่เก็บค่าธรรมเนียม' })}
      ${kpi({ icon: 'refresh', tone: 'amber', label: 'คืนเงิน', value: '฿260', delta: '1 รายการ', dir: 'down', sub: 'ORD-2569-000109' })}
      ${kpi({ icon: 'wallet', tone: 'green', label: 'สุทธิรอโอน', value: '฿18,160', delta: '5 ธ.ค.', dir: 'flat', sub: 'กรุงไทย xxx-x-x4521-x' })}
    </section>
    <section class="grid g21 mt"><article class="card pad"><div class="card__h"><div><h2>รายการโอนเงิน</h2><p>ตามรอบการโอน</p></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>รอบ</th><th class="r">ยอดขาย</th><th class="r">คืนเงิน</th><th class="r">สุทธิ</th><th>สถานะ</th><th class="r">เอกสาร</th></tr></thead><tbody>
      ${rounds.map(([r, a, ref, s, t]) => `<tr><td><b>${r}</b></td><td class="r num">${baht(a)}</td><td class="r">${ref ? baht(ref) : '—'}</td><td class="r num">${baht(a - ref)}</td><td>${st(s, t)}</td><td class="r"><button type="button" class="btn btn--soft btn--sm" data-export="ใบแจ้งยอด ${r}.pdf">ใบแจ้งยอด</button></td></tr>`).join('')}
    </tbody></table></div></article>
    <article class="card pad"><div class="card__h"><div><h2>รายได้ 6 เดือน</h2><p>ยอดสุทธิที่โอนเข้าบัญชี</p></div></div>${B.bars(m.map((x, i) => [x, [12400, 15900, 14300, 20930, 26500, 18160][i], i === 5 ? '#C4040A' : '#0F0F0F', baht([12400, 15900, 14300, 20930, 26500, 18160][i])]))}
      <div class="card pad mt" style="background:var(--surface);box-shadow:none"><b>บัญชีรับเงิน</b><p class="muted" style="margin-top:4px">ธนาคารกรุงไทย · xxx-x-x4521-x<br>ชื่อบัญชี ${esc(ME)}</p><button type="button" class="link" style="margin-top:8px" data-toast="การเปลี่ยนบัญชีรับเงินต้องยืนยันตัวตนผ่าน ThaiD และเจ้าหน้าที่อนุมัติ">เปลี่ยนบัญชีรับเงิน</button></div></article></section>`;
  }

  /* =====================================================================
     8) การแจ้งเตือน
     ===================================================================== */
  const NT = { order: ['cart', 'red'], chat: ['chat', 'blue'], stock: ['box', 'amber'], content: ['image', 'green'], money: ['wallet', 'green'], system: ['gear', 'blue'] };
  function vNotif() {
    const sysT = ['system'], tab = S.ntab;
    const L = S.notifs.filter((n) => (tab === 'unread' ? !n.r : tab === 'act' ? !sysT.includes(n.t) : tab === 'sys' ? sysT.includes(n.t) : true));
    const un = S.notifs.filter((n) => !n.r).length;
    return ph('การแจ้งเตือน', 'คำสั่งซื้อ แชท สต็อก ผลตรวจสอบเนื้อหา และการโอนเงิน', `<button type="button" class="btn btn--soft" data-nall ${un ? '' : 'disabled'}>อ่านทั้งหมด</button>`) +
    `<section class="grid g21"><article class="card" style="padding-top:8px"><div style="padding:0 28px">${tabs([['all', 'ทั้งหมด'], ['unread', `ยังไม่อ่าน (${un})`], ['act', 'กิจกรรม'], ['sys', 'จากระบบ']], tab, 'ntab')}</div>
      <div style="margin-top:-20px">${L.map((n) => { const [ic, tone] = NT[n.t] || NT.system; return `<button type="button" class="nrow${n.r ? '' : ' un'}" data-nid="${n.id}"><span class="nrow__ic kpi__ic--${tone}">${icon(ic, 20)}</span><span class="nrow__b"><small>${ago(n.at)}</small>${esc(n.x)}</span>${n.r ? '' : '<span class="udot" aria-label="ยังไม่อ่าน"></span>'}</button>`; }).join('') || '<p class="muted" style="padding:40px;text-align:center">ไม่มีการแจ้งเตือน</p>'}</div></article>
    <article class="card pad"><div class="card__h"><div><h2>ช่องทางการแจ้งเตือน</h2><p>เลือกช่องทางที่ต้องการรับ</p></div></div>
      ${[['app', 'แจ้งเตือนในระบบ'], ['sms', 'SMS'], ['email', 'อีเมล'], ['line', 'LINE Official']].map(([k, n]) => `<div class="todo"><span>${n}</span>${sw(S.ch[k], `data-ch="${k}"`, n)}</div>`).join('')}</article></section>`;
  }

  /* ---------------- เหตุการณ์ ---------------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return;
    const d = t.dataset;
    if (d.add != null) { addModal(); }
    else if (d.saveadd != null) saveAdd();
    else if (d.otab) { S.otab = d.otab; save(); B.render(); }
    else if (d.shipm) shipModal(d.shipm);
    else if (d.doship) doShip(d.doship);
    else if (d.api != null) { $('#trkno').value = ({ 'ไปรษณีย์ไทย': 'TH', 'Kerry Express': 'KEX', 'Flash Express': 'TH', 'J&T Express': '82' }[$('#carr').value]) + Math.floor(1e9 + Math.random() * 9e9); toast('จองขนส่งผ่าน API สำเร็จ ได้รับเลขพัสดุแล้ว'); }
    else if (d.hook) hook(d.hook);
    else if (d.odetail) orderDetail(d.odetail);
    else if (d.thread) { S.cur = d.thread; save(); B.render(); }
    else if (d.quick) { $('#chatIn').value = d.quick; send(d.quick); }
    else if (d.on) { const x = (S.prod[d.on] = prodOf(findP(d.on))); x.on = !x.on; save(); t.setAttribute('aria-checked', x.on); toast(x.on ? 'เปิดขายแล้ว' : 'ปิดการขายชั่วคราว'); }
    else if (d.edit) editModal(d.edit);
    else if (d.saveedit) saveEdit(d.saveedit);
    else if (d.disc) discModal(d.disc);
    else if (d.savedisc) { const x = (S.prod[d.savedisc] = prodOf(findP(d.savedisc))); x.disc = +$('[data-dpick][aria-pressed="true"]').dataset.dpick; save(); closeModal(); B.render(); toast(x.disc ? `ตั้งส่วนลด ${x.disc}% แล้ว` : 'ยกเลิกส่วนลดแล้ว'); }
    else if (d.impfix != null) { S.imp.step = 2; save(); B.render(); toast('แก้ไข 2 รายการเรียบร้อย'); }
    else if (d.impsend != null) { S.imp.step = 3; pushMod({ id: 'q' + Date.now(), kind: 'นำเข้าสินค้า (Bulk)', title: `${S.imp.file || 'ไฟล์นำเข้า'} · 40 รายการ`, by: ME_S, img: MINE[1].img, at: Date.now() }); save(); B.render(); toast('ส่งให้เจ้าหน้าที่อนุมัติแล้ว 40 รายการ'); }
    else if (d.impreset != null) { S.imp = { step: 0 }; save(); B.render(); }
    else if (d.tpl) { S.cdraft.tpl = +d.tpl; save(); B.render(); }
    else if (d.cimg) { S.cdraft.img = +d.cimg; save(); B.render(); }
    else if (d.csend != null) sendContent();
    else if (d.ntab) { S.ntab = d.ntab; save(); B.render(); }
    else if (d.nall != null) { S.notifs.forEach((n) => (n.r = true)); save(); B.render(); toast('อ่านการแจ้งเตือนทั้งหมดแล้ว'); }
    else if (d.nid) { const n = S.notifs.find((x) => String(x.id) === d.nid); n.r = true; save(); if (n.go && n.go.startsWith('url:')) location.href = n.go.slice(4); else if (n.go) B.go(n.go); else B.render(); }
    else if (d.ch) { S.ch[d.ch] = !S.ch[d.ch]; save(); t.setAttribute('aria-checked', S.ch[d.ch]); toast('บันทึกการตั้งค่าแล้ว'); }
    else if (d.export) toast(`ส่งออก ${d.export} แล้ว`);
    else if (d.toast) toast(d.toast);
  });

  B.init({
    brand: 'หลังร้านผู้ขาย', brandSub: 'Seller Center', home: 'seller.html', start: 's-dash', notifView: 's-notif',
    user: { name: ME_S, role: 'ผู้ขาย · ชลบุรี' }, searchPh: 'ค้นหาสินค้า หรือเลขที่คำสั่งซื้อ',
    switchHref: 'index.html', switchTxt: 'ไปหน้าร้าน Outlet',
    promo: `<b>ต้องการความช่วยเหลือ?</b><p>เจ้าหน้าที่กองทุนช่วยถ่ายรูป ลงสินค้า และจัดส่งได้ โทร 02-354-6100</p><button type="button" class="btn btn--red btn--sm" data-toast="ส่งคำขอความช่วยเหลือแล้ว เจ้าหน้าที่จะติดต่อกลับภายในวันนี้">ขอความช่วยเหลือ</button>`,
    nav: [
      { t: 'การสื่อสาร', items: [['s-chat', 'แชทกับลูกค้า', 'chat', 1], ['s-notif', 'การแจ้งเตือน', 'bell', 1]] },
      { t: 'ร้านค้าของฉัน', items: [['s-dash', 'ภาพรวมร้านค้า', 'dash'], ['s-orders', 'คำสั่งซื้อ/จัดส่ง', 'order', 1], ['s-products', 'สินค้าของฉัน', 'box'], ['s-import', 'นำเข้าสินค้า (Bulk)', 'upload'], ['s-content', 'สร้างสื่อประชาสัมพันธ์', 'image'], ['s-finance', 'ยอดเงินที่จะได้รับ', 'wallet']] }
    ],
    views: { 's-dash': vDash, 's-orders': vOrders, 's-chat': vChat, 's-products': vProducts, 's-import': vImport, 's-content': vContent, 's-finance': vFinance, 's-notif': vNotif },
    after: { 's-chat': afterChat, 's-products': afterProducts, 's-import': afterImport, 's-content': afterContent },
    badges: () => ({ 's-chat': S.threads.reduce((a, t) => a + t.unread, 0), 's-notif': S.notifs.filter((n) => !n.r).length, 's-orders': S.orders.filter((o) => o.status === 'wait').length }),
    onSearch: (q) => {
      const o = S.orders.find((x) => x.id.toLowerCase().includes(q.toLowerCase()) && q.length > 3);
      if (o) { B.go('s-orders'); setTimeout(() => orderDetail(o.id), 50); return; }
      PF.q = q; PF.cat = ''; PF.st = ''; if (B.cur === 's-products') B.render(); else B.go('s-products');
    }
  });
  if (new URLSearchParams(location.search).get('add') === '1') setTimeout(addModal, 60);
})();
