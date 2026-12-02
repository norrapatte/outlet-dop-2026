/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — admin-bo.js (ระบบเจ้าหน้าที่กองทุน)
   UX ตามต้นแบบ (ไฟล์ zip): Dashboard · รายงานสถิติ · รับชำระ/กระทบยอด ·
   ผู้ขาย/Onboard 4 ภาค · ตรวจสอบเนื้อหา · SEO · ผู้ใช้งานและสิทธิ์ · Log
   ตามคำขอ: ตัดเมนู "การเชื่อมต่อระบบ (API)" และ "ตั้งค่าความปลอดภัย" ออก
   ===================================================================== */
(function () {
  'use strict';
  const B = window.BO;
  const { D, P, $, $$, esc, fmt, baht, sale, store, short, icon, toast, modal, closeModal, st, sw, tabs, chips, ph, kpi, av } = B;
  const RC = { N: '#2BA640', C: '#065FD4', E: '#C4040A', S: '#FB8C00' };
  const RN = { N: 'ภาคเหนือ', C: 'ภาคกลาง', E: 'ภาคอีสาน', S: 'ภาคใต้' };
  const SEED_V = 2;

  function seed() {
    return {
      v: SEED_V, rep: '6.6', rtab: 'tx', utab: 'role', mtab: 'wait',
      tx: [
        ['PAY-2569-000124-01', 'ORD-2569-000124', 'REF00000124TQR', 'คุณวิไล', 'กลุ่มผู้สูงอายุตำบลหนองกุลา', 'Thai QR', 440, 'ok', 'ตรง'],
        ['PAY-2569-000123-01', 'ORD-2569-000123', 'REF00000123TQR', 'คุณสมชาย', 'ศพส.ปทุมธานี', 'Thai QR', 560, 'ok', 'ตรง'],
        ['PAY-2569-000122-01', 'ORD-2569-000122', 'REF00000122BPM', 'คุณมานพ', 'อบต.อีเซ', 'Bill Payment', 1890, 'wait', '—'],
        ['PAY-2569-000119-01', 'ORD-2569-000119', 'REF00000119TQR', 'คุณอรุณ', 'วิสาหกิจชุมชนเห็ด', 'Thai QR', 145, 'exp', '—'],
        ['PAY-2569-000117-01', 'ORD-2569-000117', 'REF00000117TQR', 'คุณปรีชา', 'ชมรมผู้สูงอายุเทศบาลเมืองบางริ้น', 'Thai QR', 550, 'err', 'ไม่ตรง'],
        ['PAY-2569-000115-01', 'ORD-2569-000115', 'REF00000115TQR', 'คุณนิดา', 'ศพส.จ.สงขลา', 'Thai QR', 320, 'refund', 'ตรง']
      ],
      settle: [['ศพส.ปทุมธานี', 42, 18420, 260, 'wait'], ['กลุ่มผู้สูงอายุตำบลหนองกุลา', 31, 12880, 0, 'wait'], ['ศพส.บางละมุง', 26, 9840, 260, 'wait'], ['ศพส.จ.สงขลา', 18, 7640, 320, 'ok'], ['ชมรมผู้สูงอายุเทศบาลเมืองบางริ้น', 14, 5210, 0, 'ok']],
      refunds: [['RF-2569-0021', 'ORD-2569-000115', 'คุณนิดา', 320, 'สินค้าชำรุดระหว่างขนส่ง', 'ok'], ['RF-2569-0022', 'ORD-2569-000109', 'คุณกมล', 260, 'ผู้ขายไม่มีสินค้า', 'ok'], ['RF-2569-0023', 'ORD-2569-000126', 'คุณสุนีย์', 480, 'ยกเลิกก่อนจัดส่ง', 'wait']],
      reqs: [
        { id: 'r1', name: 'นางบุญมา ใจงาม', type: 'ลูกหนี้กองทุน (กู้ยืมประกอบอาชีพ)', prov: 'ลำพูน', reg: 'N', api: 'ok', thaid: true, consent: true, status: 'wait' },
        { id: 'r2', name: 'ชมรมผู้สูงอายุบ้านหนองแวง', type: 'ชมรม/องค์กรที่ได้รับเงินสนับสนุน', prov: 'ขอนแก่น', reg: 'E', api: 'ok', thaid: true, consent: true, status: 'wait' },
        { id: 'r3', name: 'นายสมพงษ์ ทองคำ', type: 'ผู้สูงอายุทั่วไป', prov: 'สุพรรณบุรี', reg: 'C', api: 'none', thaid: true, consent: true, status: 'wait' },
        { id: 'r4', name: 'กลุ่มทอผ้าบ้านนาเกลือ', type: 'ชมรม/องค์กรที่ได้รับเงินสนับสนุน', prov: 'ตรัง', reg: 'S', api: 'ok', thaid: false, consent: true, status: 'wait' }
      ],
      mod: [
        { id: 'm1', kind: 'Banner หน้าแรก', title: 'สินค้าใหม่ กระเป๋าสานญี่ปุ่น — งานฝีมือผู้สูงอายุ', by: 'ศพส.ปทุมธานี', img: P[2].img, at: Date.now() - 3 * 36e5, status: 'wait' },
        { id: 'm2', kind: 'สินค้าใหม่', title: 'ผ้าไหมมัดหมี่ลายโบราณ 2 เมตร', by: 'กลุ่มผู้สูงอายุตำบลหนองกุลา', img: (P.find((p) => p.cat === 'fab') || P[0]).img, at: Date.now() - 5 * 36e5, status: 'wait' },
        { id: 'm3', kind: 'Feed', title: 'โปรส่งฟรีปลายปี ซื้อครบ 300 บาท', by: 'ศพส.จ.สงขลา', img: P[10].img, at: Date.now() - 8 * 36e5, status: 'wait' },
        { id: 'm4', kind: 'สินค้าใหม่', title: 'แชมพูสมุนไพร รักษาผมร่วง 100%', by: 'วิสาหกิจชุมชนสมุนไพรบ้านดง', img: (P.find((p) => p.cat === 'herb') || P[0]).img, at: Date.now() - 20 * 36e5, status: 'wait', flag: 'รักษา' }
      ],
      perm: null,
      audit: [
        ['26/11/69 10:44:12', 'สุดา มีสุข', 'อนุมัติเนื้อหา "โปรส่งฟรีปลายปี"', '/admin/moderation', '10.21.4.18', 'แก้ไข'],
        ['26/11/69 10:41:03', 'วิชัย การเงิน', 'ดาวน์โหลด รายงาน Reconciliation.xlsx', '/admin/payment/recon', '10.21.4.22', 'ดาวน์โหลด'],
        ['26/11/69 10:38:47', 'ศพส.ปทุมธานี', 'แก้ไขข้อมูล ราคาสินค้า SKU LP-0009', '/seller/products', '171.96.x.x', 'แก้ไข'],
        ['26/11/69 10:30:15', 'ระบบ (Payment Callback)', 'อัปเดตสถานะ ORD-2569-000123 → ชำระเงินสำเร็จ', '/api/payment/callback', 'PSP Gateway', 'แก้ไข'],
        ['26/11/69 10:12:58', 'admin01', 'เพิ่มข้อมูล กลุ่มสิทธิ์ "ผู้บริหาร"', '/admin/roles', '10.21.4.2', 'เพิ่ม'],
        ['26/11/69 09:55:31', 'ไม่ทราบ', 'เข้าสู่ระบบล้มเหลว 5 ครั้ง (ล็อกบัญชี 15 นาที)', '/login', '203.150.x.x', 'เข้าสู่ระบบ'],
        ['26/11/69 09:02:07', 'สุดา มีสุข', 'เข้าสู่ระบบ (2FA)', '/login', '10.21.4.18', 'เข้าสู่ระบบ']
      ]
    };
  }
  let S = store.get('bo:admin', null);
  if (!S || S.v !== SEED_V) { S = seed(); save(); }
  function save() { store.set('bo:admin', S); }
  /* รับรายการที่ผู้ขายส่งเข้ามาจาก seller.html */
  function pullQueue() {
    const q = store.get('bo:modq', []); if (!q.length) return;
    q.forEach((x) => { if (!S.mod.find((m) => m.id === x.id)) S.mod.unshift(Object.assign({ status: 'wait' }, x)); });
    store.set('bo:modq', []); save();
  }
  pullQueue();
  const log = (who, what, page, kind) => { const d = new Date(); S.audit.unshift([`${d.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })} ${d.toLocaleTimeString('th-TH')}`, who, what, page, '10.21.4.18', kind]); save(); };
  const ME = 'สุดา มีสุข';

  /* =====================================================================
     Dashboard
     ===================================================================== */
  function vDash() {
    const m = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.'];
    const sales = [210, 265, 318, 402, 455, 520, 610, 742, 860, 1065, 1284].map((x) => x * 1000);
    const target = [250, 300, 350, 400, 480, 560, 640, 720, 820, 940, 1100].map((x) => x * 1000);
    const ost = [['สำเร็จ', 2984, '#2BA640'], ['กำลังจัดส่ง', 286, '#065FD4'], ['รอชำระ', 88, '#FB8C00'], ['ยกเลิก/คืนเงิน', 54, '#C4040A']];
    const reg = [['N', 412], ['C', 538], ['E', 621], ['S', 347]];
    const cats = Object.entries(D.categories).map(([k, v]) => [v, P.filter((p) => p.cat === k).reduce((a, p) => a + p.sold * sale(p), 0)]);
    const top = P.slice().sort((a, b) => b.sold - a.sold).slice(0, 6);
    const pend = S.mod.filter((x) => x.status === 'wait').length + S.reqs.filter((x) => x.status === 'wait').length;
    return ph('ภาพรวมระบบ', `ข้อมูล ณ ${new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })} · มี <em>${pend} รายการ</em> รอเจ้าหน้าที่ดำเนินการ`,
      `<button type="button" class="btn btn--soft">${icon('cal', 18)}ปี 2569</button><button type="button" class="btn btn--red" data-export="Dashboard.pdf">${icon('down', 18)}ส่งออก PDF</button>`) +
    `<section class="grid g4" aria-label="ตัวชี้วัดหลัก">
      ${kpi({ icon: 'money', tone: 'red', label: 'ยอดขายรวม', value: '฿1,284,560', delta: '+18.2%', sub: 'สะสมทั้งปี' })}
      ${kpi({ icon: 'cart', tone: 'blue', label: 'คำสั่งซื้อ', value: '3,412', delta: '+9.4%', sub: 'เฉลี่ย ฿376 ต่อคำสั่งซื้อ' })}
      ${kpi({ icon: 'store', tone: 'green', label: 'ผู้ขายที่เปิดร้าน', value: '186', delta: '+12', sub: '4 ภาค · 54 จังหวัด' })}
      ${kpi({ icon: 'users', tone: 'amber', label: 'ผู้ซื้อลงทะเบียน', value: '12,906', delta: '+6.1%', sub: 'ใช้งานใน 30 วัน 4,218 ราย' })}
    </section>
    <section class="grid g21 mt">
      <article class="card pad"><div class="card__h"><div><h2>ยอดขายรายเดือน</h2><p>ยอดขายจริงเทียบเป้าหมาย ปี 2569</p></div>${B.legend([['ยอดขาย', 1, '#C4040A'], ['เป้าหมาย', 1, '#BDBDBD']])}</div>
        <div class="chart-box">${B.line([{ name: 'ยอดขาย', data: sales, color: '#C4040A' }, { name: 'เป้าหมาย', data: target, color: '#BDBDBD' }], m, { money: true, ticks: 11, label: 'ยอดขายรายเดือน' })}</div></article>
      <article class="card pad"><div class="card__h"><div><h2>สถานะคำสั่งซื้อ</h2><p>ทั้งหมด 3,412 รายการ</p></div></div>
        ${B.donut(ost, '87%', 'สำเร็จ', { label: 'สัดส่วนสถานะคำสั่งซื้อ' })}${B.legend(ost, true, true)}</article>
    </section>
    <section class="grid g3 mt">
      <article class="card pad"><div class="card__h"><div><h2>ยอดขายตามภูมิภาค</h2><p>คำสั่งซื้อ × ฿</p></div></div>${B.bars(reg.map(([k, v]) => [RN[k], v * 5, RC[k], baht(v * 500)]))}</article>
      <article class="card pad"><div class="card__h"><div><h2>ตามหมวดสินค้า</h2><p>มูลค่าขายสะสม</p></div></div>${B.bars(cats.map(([n, v], i) => [n, v, ['#C4040A', '#0F0F0F', '#065FD4', '#2BA640'][i], baht(v)]))}</article>
      <article class="card pad" style="background:#F7E3E3;box-shadow:none"><div class="card__h"><div><h2>ลูกหนี้กองทุนที่มีรายได้</h2><p>ผลลัพธ์ทางสังคม</p></div><span class="live">LIVE</span></div>
        <b class="kpi__v" style="display:block">124 ราย</b><p class="muted" style="margin:4px 0 16px">มีรายได้เฉลี่ย <b style="color:var(--text)">฿6,840</b> ต่อเดือนจากการขาย</p>
        <div class="card__h" style="margin-bottom:8px"><span>ชำระหนี้ตรงงวด</span><b>87%</b></div><div class="prog" style="background:#fff"><i style="width:87%"></i></div></article>
    </section>
    <section class="grid g21 mt">
      <article class="card pad"><div class="card__h"><div><h2>รายการชำระเงินล่าสุด</h2><p>Transaction Log จาก Payment Gateway</p></div><a class="btn btn--blue btn--sm" href="#a-recon">ดูทั้งหมด</a></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ผู้ซื้อ</th><th>ผู้ขาย</th><th class="r">ยอด</th><th>สถานะ</th><th class="r">จัดการ</th></tr></thead><tbody>
        ${S.tx.slice(0, 5).map((t) => `<tr><td><div class="who">${av(t[3], 36)}<span><b>${esc(t[3])}</b><br><span class="hint">${t[1]}</span></span></div></td><td class="muted">${esc(t[4])}</td><td class="r num">${baht(t[6])}</td><td>${txSt(t[7])}</td><td class="r"><button type="button" class="btn btn--soft btn--sm" data-tx="${t[0]}">รายละเอียด</button></td></tr>`).join('')}</tbody></table></div></article>
      <article class="card pad"><div class="card__h"><div><h2>สินค้าขายดี</h2><p>Top 6 ทั้งระบบ</p></div></div>
        ${top.map((p, i) => `<div class="rowi"><b style="width:18px;color:var(--text-2)">${i + 1}</b><img src="${p.img}" alt="" loading="lazy"><div class="rowi__b"><b>${esc(p.name)}</b><span class="hint">${esc(short(p.seller))} · ${esc(p.prov)}</span></div><b>${fmt(p.sold)}</b></div>`).join('')}</article>
    </section>`;
  }
  const TXS = { ok: ['ชำระสำเร็จ', 'ok'], wait: ['รอชำระ', 'wait'], exp: ['หมดอายุ', 'mute'], err: ['ไม่ได้รับผลยืนยัน', 'err'], refund: ['คืนเงิน', 'info'] };
  const txSt = (k) => st(...TXS[k]);

  /* =====================================================================
     รายงานสถิติ
     ===================================================================== */
  const REP = [['6.1', 'จำนวนผู้ใช้บริการรวม / แยกตามช่องทาง'], ['6.2', 'ผู้ใช้งานแยกตามสถานะผู้ขาย-ผู้ซื้อ'], ['6.3', 'ประเภทสินค้าผู้ขาย แยกหมวดหมู่'], ['6.4', 'รายการรับชำระของผู้ขาย รายวัน/เดือน/ปี'], ['6.5', 'รายการรับชำระของผู้ซื้อ รายวัน/เดือน/ปี'], ['6.6', 'รายการรับชำระรวม แยกผู้ขาย ผู้ซื้อ ตำบล อำเภอ จังหวัด'], ['6.7', 'สถานการณ์จัดซื้อ (สำเร็จ/ไม่สำเร็จ/ยกเลิก) แยกพื้นที่']];
  const PROVS = [['เชียงใหม่', 184200], ['ขอนแก่น', 162800], ['นครศรีธรรมราช', 141300], ['ปทุมธานี', 98400], ['สกลนคร', 91200], ['ราชบุรี', 86500], ['ภูเก็ต', 74100], ['สุรินทร์', 69800]];
  function vReports() {
    const sel = S.rep, r = REP.find((x) => x[0] === sel);
    const cols = PROVS.map(([l, v]) => ({ l, v: [Math.round(v * 0.68), Math.round(v * 0.32)] }));
    return ph('รายงานสถิติ', 'ดูบนหน้าจอ พิมพ์ หรือส่งออก Excel / PDF / XML') +
    `<section class="grid gside"><nav class="card" aria-label="รายการรายงาน" style="padding:12px">${REP.map(([k, t]) => `<button type="button" class="chat__ti" style="border:0;border-radius:12px" aria-current="${k === sel}" data-rep="${k}"><b style="color:var(--primary-deep);width:30px;flex:none">${k}</b><span>${t}</span></button>`).join('')}
      <div style="padding:16px 20px"><p class="kpi__l" style="margin-bottom:8px">รายงานธุรกรรมการชำระเงิน</p>${['Settlement', 'Reconciliation', 'โอนเงินให้ผู้ขาย', 'การคืนเงิน', 'ชำระไม่สำเร็จ'].map((x) => `<a class="link" style="display:block;padding:4px 0" href="#a-recon">› ${x}</a>`).join('')}</div></nav>
    <article class="card pad"><div class="card__h" style="flex-wrap:wrap"><div><h2>${r[0]} ${esc(r[1])}</h2><p>ช่วง 1 ต.ค. – 30 พ.ย. 2569 · ทุกภูมิภาค</p></div><div class="ph__act">${['Excel', 'PDF', 'XML'].map((x) => `<button type="button" class="btn btn--ghost btn--sm" data-export="รายงาน ${r[0]}.${x.toLowerCase().replace('excel', 'xlsx')}">${x}</button>`).join('')}<button type="button" class="btn btn--ghost btn--sm" data-print>${icon('print', 16)}พิมพ์</button></div></div>
      <div class="tool"><select class="in" aria-label="ช่วงเวลา"><option>รายเดือน</option><option>รายวัน</option><option>รายปี</option></select><input class="in" type="date" value="2026-10-01" aria-label="ตั้งแต่"><input class="in" type="date" value="2026-11-30" aria-label="ถึง">
        <select class="in" aria-label="ภูมิภาค"><option>ทุกภูมิภาค</option>${Object.values(RN).map((x) => `<option>${x}</option>`).join('')}</select><select class="in" aria-label="จังหวัด"><option>ทุกจังหวัด</option>${PROVS.map((p) => `<option>${p[0]}</option>`).join('')}</select><select class="in" aria-label="เรียงลำดับ"><option>ยอดมากไปน้อย</option><option>ยอดน้อยไปมาก</option><option>ตามชื่อจังหวัด</option></select></div>
      <div class="chart-box">${B.vstack(cols, ['#C4040A', '#0F0F0F'], { label: 'ยอดรับชำระแยกจังหวัด' })}</div><div style="margin:12px 0 20px">${B.legend([['Thai QR', 1, '#C4040A'], ['Bill Payment', 1, '#0F0F0F']])}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>จังหวัด</th><th class="r">Thai QR</th><th class="r">Bill Payment</th><th class="r">รวม</th><th class="r">ผู้ขาย</th><th class="r">ผู้ซื้อ</th></tr></thead><tbody>
      ${cols.map((c, i) => `<tr><td><b>${c.l}</b></td><td class="r">${baht(c.v[0])}</td><td class="r">${baht(c.v[1])}</td><td class="r num">${baht(c.v[0] + c.v[1])}</td><td class="r">${18 - i * 2}</td><td class="r">${fmt(Math.round((c.v[0] + c.v[1]) / 380))}</td></tr>`).join('')}
      <tr><td><b>รวม</b></td><td class="r num">${baht(cols.reduce((a, c) => a + c.v[0], 0))}</td><td class="r num">${baht(cols.reduce((a, c) => a + c.v[1], 0))}</td><td class="r num">${baht(PROVS.reduce((a, p) => a + p[1], 0))}</td><td class="r num">88</td><td class="r num">${fmt(Math.round(PROVS.reduce((a, p) => a + p[1], 0) / 380))}</td></tr></tbody></table></div></article></section>`;
  }

  /* =====================================================================
     รับชำระ / กระทบยอด
     ===================================================================== */
  function vRecon() {
    const t = S.rtab;
    let body = '';
    if (t === 'tx') body = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Payment ID</th><th>คำสั่งซื้อ</th><th>Ref</th><th>ผู้ซื้อ → ผู้ขาย</th><th>ช่องทาง</th><th class="r">ยอด</th><th>สถานะ</th><th>กระทบยอด</th><th class="r">จัดการ</th></tr></thead><tbody>
      ${S.tx.map((x) => `<tr><td><b>${x[0]}</b></td><td class="muted">${x[1]}</td><td class="muted">${x[2]}</td><td>${esc(x[3])} → ${esc(x[4])}</td><td>${x[5]}</td><td class="r num">${baht(x[6])}</td><td>${txSt(x[7])}</td><td>${x[8] === 'ตรง' ? st('ตรง', 'ok') : x[8] === 'ไม่ตรง' ? st('ไม่ตรง', 'err') : '<span class="muted">—</span>'}</td>
        <td class="r">${x[7] === 'err' ? `<button type="button" class="btn btn--red btn--sm" data-inq="${x[0]}">${icon('refresh', 16)}ตรวจสอบสถานะซ้ำ</button>` : `<button type="button" class="btn btn--soft btn--sm" data-tx="${x[0]}">รายละเอียด</button>`}</td></tr>`).join('')}</tbody></table></div>`;
    if (t === 'rec') body = `<div class="grid g3" style="padding:0 28px 28px">${[['ยอดในระบบ', '฿42,380', '128 รายการ'], ['ยอดจากธนาคาร (Statement)', '฿41,830', '127 รายการ'], ['ผลต่าง', '฿550', '1 รายการ ไม่ได้รับผลยืนยัน']].map(([l, v, s], i) => `<div class="card pad" style="box-shadow:none;background:${i === 2 ? 'var(--error-bg)' : 'var(--surface)'}"><span class="kpi__l">${l}</span><b class="kpi__v" style="display:block">${v}</b><span class="hint">${s}</span></div>`).join('')}</div>
      <div style="padding:0 28px 28px"><p class="sec-h">รายการที่ไม่ตรง</p><div class="todo"><span>PAY-2569-000117-01 · ฿550 · ชมรมผู้สูงอายุเทศบาลเมืองบางริ้น</span><button type="button" class="btn btn--red btn--sm" data-inq="PAY-2569-000117-01">ตรวจสอบสถานะซ้ำ</button></div><div class="todo"><span>ไฟล์ Statement ล่าสุด: KTB_20261202.csv · นำเข้าเมื่อ 06:00</span><button type="button" class="btn btn--ghost btn--sm" data-toast="นำเข้า Statement ใหม่แล้ว">นำเข้า Statement</button></div></div>`;
    if (t === 'set') body = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ผู้ขาย</th><th class="r">คำสั่งซื้อ</th><th class="r">ยอดขาย</th><th class="r">หักคืนเงิน</th><th class="r">สุทธิ</th><th>สถานะ</th></tr></thead><tbody>
      ${S.settle.map((x) => `<tr><td><b>${esc(x[0])}</b></td><td class="r">${x[1]}</td><td class="r">${baht(x[2])}</td><td class="r">${x[3] ? baht(x[3]) : '—'}</td><td class="r num">${baht(x[2] - x[3])}</td><td>${x[4] === 'ok' ? st('โอนแล้ว', 'ok') : st('รอโอน', 'wait')}</td></tr>`).join('')}</tbody></table></div>
      <div style="padding:20px 28px;display:flex;justify-content:flex-end"><button type="button" class="btn btn--red" data-settle ${S.settle.some((x) => x[4] === 'wait') ? '' : 'disabled'}>สร้างรายการโอนเงินให้ผู้ขาย</button></div>`;
    if (t === 'ref') body = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>เลขที่</th><th>คำสั่งซื้อ</th><th>ผู้ซื้อ</th><th class="r">ยอด</th><th>เหตุผล</th><th>สถานะ</th><th class="r">จัดการ</th></tr></thead><tbody>
      ${S.refunds.map((x, i) => `<tr><td><b>${x[0]}</b></td><td class="muted">${x[1]}</td><td>${x[2]}</td><td class="r num">${baht(x[3])}</td><td>${x[4]}</td><td>${x[5] === 'ok' ? st('คืนเงินแล้ว', 'ok') : st('รออนุมัติ', 'wait')}</td><td class="r">${x[5] === 'wait' ? `<button type="button" class="btn btn--red btn--sm" data-refund="${i}">อนุมัติคืนเงิน</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    const waitSettle = S.settle.filter((x) => x[4] === 'wait').reduce((a, x) => a + x[2] - x[3], 0);
    return ph('รับชำระ / กระทบยอด', 'Thai QR และ Bill Payment · กระทบยอดอัตโนมัติกับ Statement ธนาคารทุกวัน 06:00 น.', `<button type="button" class="btn btn--ghost" data-export="Reconciliation.xlsx">${icon('down', 18)}ส่งออก Excel</button>`) +
    `<section class="grid g4">
      ${kpi({ icon: 'money', tone: 'red', label: 'รับชำระวันนี้', value: '฿42,380', delta: '128 รายการ', dir: 'flat' })}
      ${kpi({ icon: 'check', tone: 'green', label: 'กระทบยอดตรง', value: `${S.tx.some((x) => x[7] === 'err') ? 126 : 127}/128`, delta: S.tx.some((x) => x[7] === 'err') ? '98.4%' : '99.2%' })}
      ${kpi({ icon: 'refresh', tone: 'amber', label: 'รอตรวจสอบ', value: String(S.tx.filter((x) => x[7] === 'err' || x[7] === 'wait').length), delta: 'ต้องดำเนินการ', dir: 'down' })}
      ${kpi({ icon: 'wallet', tone: 'blue', label: 'รอโอนให้ผู้ขาย', value: waitSettle ? '฿318,240' : '฿0', delta: 'รอบ 1 ธ.ค.', dir: 'flat' })}
    </section>
    <article class="card mt" style="padding-top:8px"><div style="padding:0 28px">${tabs([['tx', 'Transaction Log'], ['rec', 'Reconciliation'], ['set', 'Settlement ผู้ขาย'], ['ref', 'คืนเงิน/ยกเลิก']], t, 'rtab')}</div>${body}</article>`;
  }
  function txDetail(id) {
    const x = S.tx.find((t) => t[0] === id);
    modal(`<h2>${x[0]}</h2><p class="muted" style="margin-bottom:16px">${x[1]} · ${x[5]}</p>
      ${[['Reference', x[2]], ['ผู้ซื้อ', x[3]], ['ผู้ขาย', x[4]], ['ยอดชำระ', baht(x[6])], ['สถานะ', TXS[x[7]][0]], ['กระทบยอด', x[8]]].map(([a, b]) => `<div class="todo"><span class="muted">${a}</span><b>${esc(b)}</b></div>`).join('')}
      <div class="modal__act"><button type="button" class="btn btn--soft" data-close>ปิด</button></div>`);
  }

  /* =====================================================================
     ผู้ขาย / Onboard 4 ภาค
     ===================================================================== */
  function vSellers() {
    const cnt = { N: 52, C: 61, E: 47, S: 38 };
    S.reqs.filter((r) => r.status === 'ok').forEach((r) => cnt[r.reg]++);
    return ph('ผู้ขาย / Onboard 4 ภาค', 'ตรวจสอบสิทธิ์ผู้ขายกับระบบกู้ยืมเงินทุนฯ และระบบขอรับเงินสนับสนุนโครงการ ยืนยันตัวตนด้วย ThaiD', `<button type="button" class="btn btn--ghost" data-export="รายชื่อผู้ขาย.xlsx">${icon('down', 18)}ส่งออก</button>`) +
    `<section class="grid g4">${Object.keys(RN).map((k) => `<article class="card regc" style="--c:${RC[k]}"><span class="kpi__l">${RN[k]}</span><b class="big">${cnt[k]}</b><span class="hint">ผู้ขายที่เปิดร้าน</span><div class="card__h" style="margin:16px 0 6px"><span class="hint">สินค้านำร่อง</span><b>10/10</b></div><div class="prog"><i style="width:100%;background:${RC[k]}"></i></div></article>`).join('')}</section>
    <article class="card pad mt"><div class="card__h"><div><h2>คำขอเปิดร้าน</h2><p>${S.reqs.filter((r) => r.status === 'wait').length} คำขอรอพิจารณา</p></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ผู้สมัคร</th><th>ประเภท</th><th>จังหวัด</th><th>ผลตรวจสอบ API กองทุน</th><th>ThaiD</th><th>Consent</th><th class="r">จัดการ</th></tr></thead><tbody>
      ${S.reqs.map((r) => `<tr><td><div class="who">${av(r.name, 36)}<b>${esc(r.name)}</b></div></td><td class="muted">${esc(r.type)}</td><td>${esc(r.prov)}<div class="hint">${RN[r.reg]}</div></td>
        <td>${r.api === 'ok' ? st('พบข้อมูล · มีสิทธิ์', 'ok') : st('ไม่พบในระบบกองทุน', 'wait')}</td><td>${r.thaid ? st('ยืนยันแล้ว', 'ok') : st('ยังไม่ยืนยัน', 'err')}</td><td>${r.consent ? st('ให้ความยินยอม', 'ok') : st('ยังไม่ให้', 'err')}</td>
        <td class="r">${r.status === 'wait' ? `<div class="ph__act" style="justify-content:flex-end"><button type="button" class="btn btn--ghost btn--sm" data-reqdoc="${r.id}">ขอเอกสารเพิ่ม</button><button type="button" class="btn btn--red btn--sm" data-reqok="${r.id}">อนุมัติ</button></div>` : r.status === 'ok' ? st('อนุมัติแล้ว', 'ok') : st('รอเอกสาร', 'wait')}</td></tr>`).join('')}</tbody></table></div></article>`;
  }

  /* =====================================================================
     ตรวจสอบเนื้อหา
     ===================================================================== */
  const BANNED = /รักษา|หายขาด|ป้องกันโรค|100%/;
  function vModeration() {
    pullQueue();
    const t = S.mtab, L = S.mod.filter((m) => (t === 'wait' ? m.status === 'wait' : m.status !== 'wait'));
    return ph('ตรวจสอบเนื้อหา', 'สินค้าใหม่ Banner และ Feed ต้องผ่านการตรวจสอบก่อนเผยแพร่ · ระบบตรวจคำต้องห้ามตาม พ.ร.บ.ยา / อาหาร / เครื่องสำอาง ให้อัตโนมัติ') +
    chips([['wait', `รอตรวจสอบ <em>${S.mod.filter((m) => m.status === 'wait').length}</em>`], ['done', 'ตรวจสอบแล้ว']], t, 'mtab') +
    `<section class="grid g2">${L.map((m) => { const bad = m.flag || (BANNED.exec(m.title) || [])[0]; return `<article class="card pad"><div class="mod"><img src="${m.img}" alt="" loading="lazy"><div style="flex:1;min-width:0">
      <div style="display:flex;gap:8px;flex-wrap:wrap">${st(m.kind, 'mute')}${bad ? st(`พบคำต้องห้าม "${bad}"`, 'err') : ''}${m.status === 'ok' ? st('อนุมัติแล้ว', 'ok') : m.status === 'rej' ? st('ไม่อนุมัติ', 'err') : ''}</div>
      <h3>${esc(m.title)}</h3><p class="hint">${esc(m.by)} · ส่งเมื่อ ${B.thDate(m.at)} ${B.thTime(m.at)}</p>
      ${m.status === 'wait' ? `<div class="ph__act" style="margin-top:14px"><button type="button" class="btn btn--ghost btn--sm" data-mod="${m.id}" data-to="rej">ไม่อนุมัติ</button><button type="button" class="btn btn--red btn--sm" data-mod="${m.id}" data-to="ok" ${bad ? 'title="เนื้อหามีคำต้องห้าม"' : ''}>อนุมัติ</button></div>` : ''}</div></div></article>`; }).join('') || '<p class="muted">ไม่มีรายการ</p>'}</section>`;
  }

  /* =====================================================================
     SEO
     ===================================================================== */
  function vSEO() {
    const L = P.slice(0, 8);
    const wk = ['สัปดาห์ 1', 'สัปดาห์ 2', 'สัปดาห์ 3', 'สัปดาห์ 4', 'สัปดาห์ 5', 'สัปดาห์ 6', 'สัปดาห์ 7', 'สัปดาห์ 8'];
    return ph('SEO', 'จัดการ Meta Title / Description ของสินค้าและหน้าเว็บ ติดตามผลจาก Search Console', `<button type="button" class="btn btn--red" data-toast="ส่ง Sitemap ใหม่ให้ Search Console แล้ว">ส่ง Sitemap</button>`) +
    `<section class="grid g4">
      ${kpi({ icon: 'users', tone: 'red', label: 'ผู้เข้าชมจาก Search', value: '24,810', delta: '+21%' })}
      ${kpi({ icon: 'log', tone: 'blue', label: 'หน้าที่ถูก Index', value: '1,286', delta: '+64' })}
      ${kpi({ icon: 'report', tone: 'green', label: 'Page Speed', value: '92', delta: 'ดีมาก', dir: 'up' })}
      ${kpi({ icon: 'seo', tone: 'amber', label: 'อันดับเฉลี่ย', value: '8.4', delta: '+1.2' })}
    </section>
    <section class="grid g21 mt"><article class="card pad"><div class="card__h"><div><h2>Meta สินค้า</h2><p>แก้ไขได้ทันที · ความยาวที่แนะนำ Title ≤ 60 ตัว</p></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>สินค้า</th><th>Meta Title</th><th>Description</th><th>คะแนน</th></tr></thead><tbody>
      ${L.map((p, i) => `<tr><td><div class="who"><img class="thumb" src="${p.img}" alt="" loading="lazy"><b>${esc(p.name)}</b></div></td><td><input class="in" style="width:100%;min-width:220px" aria-label="Meta Title ${esc(p.name)}" value="${esc(`${p.name} จาก${p.prov} | Outlet กองทุนผู้สูงอายุ`)}"></td><td class="muted">${i % 3 === 2 ? st('ยังไม่มี', 'wait') : 'งานฝีมือผู้สูงอายุ…'}</td><td>${i % 3 === 2 ? st('68', 'wait') : st(String(90 + (i % 5)), 'ok')}</td></tr>`).join('')}</tbody></table></div>
      <div style="padding-top:20px;display:flex;justify-content:flex-end"><button type="button" class="btn btn--dark" data-toast="บันทึก Meta แล้ว">บันทึก Meta</button></div></article>
    <article class="card pad"><div class="card__h"><div><h2>ผู้เข้าชมจาก Search</h2><p>8 สัปดาห์ล่าสุด</p></div></div><div class="chart-box">${B.line([{ name: 'ผู้เข้าชม', data: [1820, 2140, 2380, 2610, 2950, 3220, 3610, 4080], color: '#C4040A' }], wk.map((w, i) => 'W' + (i + 1)), { h: 240, w: 480, label: 'ผู้เข้าชมจาก Search' })}</div>
      <p class="sec-h mt">คำค้นยอดนิยม</p>${B.bars([['ผ้าไหม', 4210], ['ของฝากผู้สูงอายุ', 3180], ['ตะกร้าสาน', 2540], ['น้ำพริก', 1990], ['ลูกประคบ', 1450]].map(([a, b]) => [a, b, '#0F0F0F']))}</article></section>`;
  }

  /* =====================================================================
     ผู้ใช้งานและสิทธิ์ (ตัดคอลัมน์ "ตั้งค่าความปลอดภัย" ออก)
     ===================================================================== */
  const ROLES = [['ผู้ดูแลระบบ (Admin)', 'จัดการทุกส่วนของระบบ'], ['เจ้าหน้าที่กองทุน', 'ดูแลผู้ขายและเนื้อหา'], ['เจ้าหน้าที่การเงิน', 'ดูแลการรับชำระ กระทบยอด โอนเงิน'], ['ผู้บริหาร', 'ดูภาพรวมและรายงาน'], ['ผู้ขาย', 'จัดการร้านค้าของตนเอง'], ['ผู้ซื้อ', 'ซื้อสินค้า แชท']];
  const MENUS = ['Dashboard', 'รายงานสถิติ', 'กระทบยอด/การเงิน', 'อนุมัติคืนเงิน', 'ผู้ขาย/Onboard', 'ตรวจสอบเนื้อหา', 'SEO', 'จัดการผู้ใช้', 'Log การใช้งาน'];
  function vUsers() {
    if (!S.perm || S.perm[0].length !== MENUS.length) S.perm = ROLES.map((_, r) => MENUS.map((_, m) => r === 0 || (r === 1 && [0, 1, 4, 5, 6].includes(m)) || (r === 2 && [0, 1, 2, 3].includes(m)) || (r === 3 && [0, 1].includes(m))));
    const t = S.utab;
    let body = '';
    if (t === 'role') body = `<div class="tbl-wrap"><table class="tbl perm"><thead><tr><th>กลุ่มสิทธิ์</th>${MENUS.map((m) => `<th class="c" style="white-space:normal;letter-spacing:.04em;min-width:90px">${m}</th>`).join('')}</tr></thead><tbody>
      ${S.perm.map((row, ri) => `<tr><td><b>${ROLES[ri] ? ROLES[ri][0] : row.name}</b><div class="hint">${ROLES[ri] ? ROLES[ri][1] : 'กลุ่มสิทธิ์ใหม่'}</div></td>${MENUS.map((m, mi) => `<td class="c"><button type="button" role="checkbox" aria-checked="${!!S.perm[ri][mi]}" aria-label="${esc((ROLES[ri] || ['กลุ่มใหม่'])[0])} · ${m}" data-perm="${ri}:${mi}">${icon('check', 14)}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (t === 'users') body = `<div class="tool" style="padding:0 28px"><input class="in" placeholder="ค้นหาชื่อ / เบอร์โทร" aria-label="ค้นหาผู้ใช้" style="flex:1"><select class="in" aria-label="กลุ่มสิทธิ์"><option>ทุกกลุ่มสิทธิ์</option>${ROLES.map((r) => `<option>${r[0]}</option>`).join('')}</select><select class="in" aria-label="สถานะ"><option>ทุกสถานะ</option><option>ใช้งาน</option><option>ระงับอัตโนมัติ (ไม่ใช้งานเกินกำหนด)</option></select></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ชื่อ</th><th>กลุ่มสิทธิ์</th><th>2FA</th><th>เข้าใช้ล่าสุด</th><th>สถานะ</th><th class="r">จัดการ</th></tr></thead><tbody>
      ${[['สุดา มีสุข', 'เจ้าหน้าที่กองทุน', true, 'วันนี้ 09:02', 'ok'], ['วิชัย การเงิน', 'เจ้าหน้าที่การเงิน', true, 'วันนี้ 08:41', 'ok'], ['admin01', 'ผู้ดูแลระบบ (Admin)', true, 'วันนี้ 10:12', 'ok'], ['ประภา ผู้บริหาร', 'ผู้บริหาร', true, 'เมื่อวาน 16:20', 'ok'], ['สมศักดิ์ (ย้ายหน่วยงาน)', 'เจ้าหน้าที่กองทุน', false, '92 วันก่อน', 'off']].map((u) => `<tr><td><div class="who">${av(u[0], 36)}<b>${esc(u[0])}</b></div></td><td>${u[1]}</td><td>${u[2] ? st('เปิด', 'ok') : st('ปิด', 'mute')}</td><td class="muted">${u[3]}</td><td>${u[4] === 'ok' ? st('ใช้งาน', 'ok') : st('ระงับอัตโนมัติ', 'err')}</td><td class="r"><button type="button" class="btn btn--soft btn--sm" data-toast="เปิดหน้าแก้ไขผู้ใช้ ${esc(u[0])}">แก้ไข</button></td></tr>`).join('')}</tbody></table></div>`;
    if (t === 'review') body = `<div style="padding:0 28px 20px"><div class="card pad" style="background:var(--warning-bg);box-shadow:none"><b>รอบทบทวนสิทธิ์: ไตรมาส 4/2569</b> · ครบกำหนด 31 ธ.ค. 2569 · ตั้งรอบได้ทุก 3 / 6 / 12 เดือน</div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ผู้ใช้</th><th>กลุ่มสิทธิ์ปัจจุบัน</th><th>สิทธิ์ที่เข้าถึง</th><th class="r">ผลการทบทวน</th></tr></thead><tbody>
      ${[['สุดา มีสุข', 'เจ้าหน้าที่กองทุน', '5 เมนู'], ['วิชัย การเงิน', 'เจ้าหน้าที่การเงิน', '4 เมนู'], ['สมศักดิ์ (ย้ายหน่วยงาน)', 'เจ้าหน้าที่กองทุน', '5 เมนู']].map((u, i) => `<tr><td><b>${u[0]}</b></td><td>${u[1]}</td><td>${u[2]}</td><td class="r">${(S.review || {})[i] ? st((S.review || {})[i], (S.review || {})[i] === 'คงสิทธิ์' ? 'ok' : 'err') : `<div class="ph__act" style="justify-content:flex-end"><button type="button" class="btn btn--ghost btn--sm" data-review="${i}" data-v="เพิกถอนสิทธิ์">เพิกถอน</button><button type="button" class="btn btn--dark btn--sm" data-review="${i}" data-v="คงสิทธิ์">คงสิทธิ์</button></div>`}</td></tr>`).join('')}</tbody></table></div>`;
    if (t === 'req') body = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ผู้ขอ</th><th>สิทธิ์ที่ขอ</th><th>เหตุผล</th><th class="r">จัดการ</th></tr></thead><tbody><tr><td><b>มาลี (กองทุน)</b></td><td>ตรวจสอบเนื้อหา</td><td>ช่วยตรวจสอบ Banner ช่วงเทศกาล</td><td class="r">${S.reqPerm ? st('อนุมัติแล้ว', 'ok') : '<button type="button" class="btn btn--red btn--sm" data-reqperm>อนุมัติ</button>'}</td></tr></tbody></table></div>`;
    return ph('ผู้ใช้งานและสิทธิ์', 'Role & Permission · เพิ่มกลุ่มสิทธิ์ได้ไม่จำกัด · ทบทวนสิทธิ์ตามรอบ', `<button type="button" class="btn btn--red" data-newrole>${icon('plus', 18)}เพิ่มกลุ่มสิทธิ์</button>`) +
      `<article class="card" style="padding-top:8px"><div style="padding:0 28px">${tabs([['role', 'กลุ่มสิทธิ์ (Role & Permission)'], ['users', 'ผู้ใช้งาน'], ['review', 'ทบทวนสิทธิ์ประจำรอบ'], ['req', 'คำขอสิทธิ์']], t, 'utab')}</div>${body}</article>`;
  }

  /* =====================================================================
     Log การใช้งาน
     ===================================================================== */
  const AF = { q: '', k: '' };
  function vAudit() {
    const L = S.audit.filter((a) => (!AF.q || (a[1] + a[4] + a[2]).toLowerCase().includes(AF.q.toLowerCase())) && (!AF.k || a[5] === AF.k));
    return ph('Log การใช้งานระบบ', 'จัดเก็บตาม พ.ร.บ.คอมพิวเตอร์ฯ และ PDPA · บันทึกทุก Transaction ไม่น้อยกว่า 90 วัน', `<button type="button" class="btn btn--ghost" data-export="AuditLog.csv">${icon('down', 18)}ส่งออก</button>`) +
    `<div class="tool"><input id="aq" class="in" type="search" placeholder="ค้นหาชื่อผู้ใช้ / IP / การกระทำ" value="${esc(AF.q)}" aria-label="ค้นหา Log" style="flex:1;min-width:220px"><select id="ak" class="in" aria-label="ประเภทการกระทำ"><option value="">ทุกการกระทำ</option>${['เข้าสู่ระบบ', 'เพิ่ม', 'แก้ไข', 'ลบ', 'ดาวน์โหลด'].map((k) => `<option ${AF.k === k ? 'selected' : ''}>${k}</option>`).join('')}</select><input class="in" type="date" aria-label="วันที่"></div>
    <article class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>วันเวลา</th><th>ชื่อผู้ใช้งาน</th><th>การกระทำ</th><th>หน้าเพจ</th><th>IP Address</th></tr></thead><tbody>
      ${L.map((a) => `<tr><td class="muted" style="white-space:nowrap">${a[0]}</td><td><b>${esc(a[1])}</b></td><td>${/ล้มเหลว/.test(a[2]) ? `<span style="color:var(--primary-deep);font-weight:500">${esc(a[2])}</span>` : esc(a[2])}</td><td><code style="font-family:'Roboto Mono',monospace;font-size:12px">${esc(a[3])}</code></td><td class="muted">${esc(a[4])}</td></tr>`).join('') || '<tr><td colspan="5" class="c muted" style="padding:40px">ไม่พบรายการ</td></tr>'}</tbody></table></div></article>`;
  }
  function afterAudit(v) {
    const q = $('#aq', v); q.addEventListener('input', () => { AF.q = q.value; const pos = q.selectionStart; B.render(); const n = $('#aq'); n.focus(); n.setSelectionRange(pos, pos); });
    $('#ak', v).addEventListener('change', (e) => { AF.k = e.target.value; B.render(); });
  }

  /* ---------------- เหตุการณ์ ---------------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button,a'); if (!t) return;
    const d = t.dataset;
    if (d.rep) { S.rep = d.rep; save(); B.render(); }
    else if (d.rtab) { S.rtab = d.rtab; save(); B.render(); }
    else if (d.utab) { S.utab = d.utab; save(); B.render(); }
    else if (d.mtab) { S.mtab = d.mtab; save(); B.render(); }
    else if (d.tx) txDetail(d.tx);
    else if (d.inq) { const x = S.tx.find((r) => r[0] === d.inq); toast('กำลังสอบถามสถานะจาก Payment Gateway…'); setTimeout(() => { x[7] = 'ok'; x[8] = 'ตรง'; log(ME, `ตรวจสอบสถานะซ้ำ ${x[0]} → ชำระเงินสำเร็จ`, '/admin/payment/recon', 'แก้ไข'); B.render(); toast(`${x[0]} ได้รับผลยืนยันแล้ว · ชำระเงินสำเร็จ`); }, 900); }
    else if (d.settle != null) { modal(`<h2>สร้างรายการโอนเงินให้ผู้ขาย</h2><p class="muted" style="margin-bottom:16px">รอบ 16–30 พ.ย. 2569 · ${S.settle.filter((x) => x[4] === 'wait').length} ผู้ขาย</p>${S.settle.filter((x) => x[4] === 'wait').map((x) => `<div class="todo"><span>${esc(x[0])}</span><b>${baht(x[2] - x[3])}</b></div>`).join('')}<p class="hint" style="margin-top:12px">ระบบจะสร้างไฟล์โอนเงิน (Bulk Payment) ให้เจ้าหน้าที่การเงินอนุมัติในระบบธนาคารอีกครั้ง</p><div class="modal__act"><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-dosettle>สร้างรายการโอน</button></div>`); }
    else if (d.dosettle != null) { S.settle.forEach((x) => (x[4] = 'ok')); log(ME, 'สร้างรายการโอนเงินให้ผู้ขาย รอบ 16–30 พ.ย. 2569', '/admin/payment/settlement', 'เพิ่ม'); closeModal(); B.render(); toast('สร้างไฟล์โอนเงินแล้ว ส่งให้เจ้าหน้าที่การเงินอนุมัติ'); }
    else if (d.refund) { S.refunds[+d.refund][5] = 'ok'; log(ME, `อนุมัติคืนเงิน ${S.refunds[+d.refund][0]}`, '/admin/payment/refund', 'แก้ไข'); B.render(); toast('อนุมัติคืนเงินแล้ว ระบบจะคืนเงินผ่านช่องทางเดิม'); }
    else if (d.reqok) { const r = S.reqs.find((x) => x.id === d.reqok); if (!r.thaid) { toast('ผู้สมัครยังไม่ยืนยันตัวตนด้วย ThaiD — กด "ขอเอกสารเพิ่ม" แทน'); return; } r.status = 'ok'; log(ME, `อนุมัติเปิดร้าน ${r.name}`, '/admin/sellers', 'แก้ไข'); B.render(); toast(`อนุมัติเปิดร้าน ${r.name} แล้ว ระบบส่ง SMS แจ้งผู้ขาย`); }
    else if (d.reqdoc) { const r = S.reqs.find((x) => x.id === d.reqdoc); r.status = 'doc'; save(); B.render(); toast(`ส่งคำขอเอกสารเพิ่มถึง ${r.name} แล้ว`); }
    else if (d.mod) { const m = S.mod.find((x) => x.id === d.mod); m.status = d.to; log(ME, `${d.to === 'ok' ? 'อนุมัติ' : 'ไม่อนุมัติ'}เนื้อหา "${m.title}"`, '/admin/moderation', 'แก้ไข'); B.render(); toast(d.to === 'ok' ? 'อนุมัติแล้ว เนื้อหาเผยแพร่ทันที' : 'ไม่อนุมัติ ระบบแจ้งเหตุผลให้ผู้ขายแล้ว'); }
    else if (d.perm) { const [r, m] = d.perm.split(':').map(Number); S.perm[r][m] = !S.perm[r][m]; save(); t.setAttribute('aria-checked', S.perm[r][m]); }
    else if (d.review) { S.review = Object.assign({}, S.review, { [d.review]: d.v }); log(ME, `ทบทวนสิทธิ์: ${d.v}`, '/admin/roles/review', 'แก้ไข'); B.render(); }
    else if (d.reqperm != null) { S.reqPerm = true; save(); B.render(); toast('อนุมัติสิทธิ์แล้ว'); }
    else if (d.newrole != null) { modal(`<h2>เพิ่มกลุ่มสิทธิ์</h2><div class="fld" style="margin-top:16px"><label for="rn">ชื่อกลุ่มสิทธิ์</label><input id="rn" class="in" placeholder="เช่น เจ้าหน้าที่ประจำภาค"></div><div class="modal__act"><button type="button" class="btn btn--soft" data-close>ยกเลิก</button><button type="button" class="btn btn--red" data-saverole>เพิ่ม</button></div>`); }
    else if (d.saverole != null) { const n = $('#rn').value.trim(); if (!n) { toast('กรุณาใส่ชื่อกลุ่มสิทธิ์'); return; } ROLES.push([n, 'กลุ่มสิทธิ์ที่เพิ่มใหม่']); S.perm.push(MENUS.map((_, i) => i === 0)); S.roles = ROLES.slice(6); S.utab = 'role'; log(ME, `เพิ่มข้อมูล กลุ่มสิทธิ์ "${n}"`, '/admin/roles', 'เพิ่ม'); closeModal(); B.render(); toast('เพิ่มกลุ่มสิทธิ์แล้ว'); }
    else if (d.print != null) print();
    else if (d.export) { log(ME, `ดาวน์โหลด ${d.export}`, location.hash.replace('#', '/admin/'), 'ดาวน์โหลด'); toast(`ส่งออก ${d.export} แล้ว`); }
    else if (d.toast) toast(d.toast);
  });
  (S.roles || []).forEach((r) => ROLES.push(r));

  B.init({
    brand: 'กองทุนผู้สูงอายุ', brandSub: 'ระบบเจ้าหน้าที่', home: 'admin.html', start: 'a-dash', notifView: 'a-moderation',
    user: { name: ME, role: 'เจ้าหน้าที่กองทุน' }, searchPh: 'ค้นหาคำสั่งซื้อ ผู้ขาย หรือ Payment ID',
    switchHref: 'index.html', switchTxt: 'ไปหน้าร้าน Outlet',
    promo: `<b>รอบทบทวนสิทธิ์ Q4/2569</b><p>ครบกำหนด 31 ธ.ค. 2569 · เหลือ 3 ผู้ใช้ที่ยังไม่ได้ทบทวน</p><a class="btn btn--red btn--sm" href="#a-users" data-utab="review">ทบทวนสิทธิ์</a>`,
    nav: [
      { t: 'ภาพรวม', items: [['a-dash', 'Dashboard', 'dash'], ['a-reports', 'รายงานสถิติ', 'report']] },
      { t: 'การเงิน', items: [['a-recon', 'รับชำระ/กระทบยอด', 'recon', 1]] },
      { t: 'ผู้ขายและเนื้อหา', items: [['a-sellers', 'ผู้ขาย/Onboard 4 ภาค', 'store', 1], ['a-moderation', 'ตรวจสอบเนื้อหา', 'shield', 1], ['a-seo', 'SEO', 'seo']] },
      { t: 'ผู้ใช้งาน', items: [['a-users', 'ผู้ใช้งานและสิทธิ์', 'users'], ['a-audit', 'Log การใช้งาน', 'log']] }
    ],
    views: { 'a-dash': vDash, 'a-reports': vReports, 'a-recon': vRecon, 'a-sellers': vSellers, 'a-moderation': vModeration, 'a-seo': vSEO, 'a-users': vUsers, 'a-audit': vAudit },
    after: { 'a-audit': afterAudit },
    badges: () => ({ 'a-recon': S.tx.filter((x) => x[7] === 'err').length, 'a-sellers': S.reqs.filter((r) => r.status === 'wait').length, 'a-moderation': S.mod.filter((m) => m.status === 'wait').length }),
    onSearch: (q) => {
      if (/^PAY|^ORD/i.test(q)) { const x = S.tx.find((r) => r[0].includes(q.toUpperCase()) || r[1].includes(q.toUpperCase())); if (x) { S.rtab = 'tx'; save(); B.go('a-recon'); setTimeout(() => txDetail(x[0]), 50); return; } }
      AF.q = q; AF.k = ''; B.go('a-audit'); if (B.cur === 'a-audit') B.render();
    }
  });
  addEventListener('storage', (e) => { if (e.key === 'outlet:bo:modq') { pullQueue(); B.render(); } });
})();
