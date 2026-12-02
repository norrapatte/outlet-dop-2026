/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — shop.js (หน้าสินค้าทั้งหมด)
   รองรับพารามิเตอร์ใน URL:
     ?cat=craft|fab|food|herb  ?reg=N,E  ?prov=ลำปาง,น่าน  ?q=คำค้น
     ?min=100&max=500  ?sale=1  ?new=1  ?seller=ชื่อร้าน  ?occasion=gift
     ?sort=rec|pop|new|lo|hi|disc  ?page=2  ?view=shops
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  const { D, P, $, $$, fmt, esc, sale, card, shortSeller, regKeys } = O;
  const PER = 20;
  const PRICE = [['', 'ทุกราคา'], ['0-99', 'ต่ำกว่า ฿100'], ['100-300', '฿100 – ฿300'], ['300-1000', '฿300 – ฿1,000'], ['1000-', '฿1,000 ขึ้นไป']];

  /* ---------------- state ---------------- */
  const F = { q: '', cat: '', reg: new Set(), prov: new Set(), min: '', max: '', sale: false, isNew: false, seller: '', occasion: '', sort: 'rec', page: 1, view: 'products' };
  function fromURL() {
    const u = new URLSearchParams(location.search);
    F.q = u.get('q') || ''; F.cat = u.get('cat') || '';
    F.reg = new Set((u.get('reg') || '').split(',').filter((k) => D.regions[k]));
    F.prov = new Set((u.get('prov') || '').split(',').filter(Boolean));
    F.min = u.get('min') || ''; F.max = u.get('max') || '';
    F.sale = u.get('sale') === '1'; F.isNew = u.get('new') === '1';
    F.seller = u.get('seller') || ''; F.occasion = u.get('occasion') || '';
    F.sort = u.get('sort') || 'rec'; F.page = Math.max(1, +u.get('page') || 1);
    F.view = u.get('view') === 'shops' ? 'shops' : 'products';
  }
  function toURL() {
    const u = new URLSearchParams();
    if (F.view === 'shops') u.set('view', 'shops');
    if (F.q) u.set('q', F.q); if (F.cat) u.set('cat', F.cat);
    if (F.reg.size) u.set('reg', [...F.reg].join(',')); if (F.prov.size) u.set('prov', [...F.prov].join(','));
    if (F.min) u.set('min', F.min); if (F.max) u.set('max', F.max);
    if (F.sale) u.set('sale', '1'); if (F.isNew) u.set('new', '1');
    if (F.seller) u.set('seller', F.seller); if (F.occasion) u.set('occasion', F.occasion);
    if (F.sort !== 'rec') u.set('sort', F.sort); if (F.page > 1) u.set('page', F.page);
    const s = u.toString();
    history.replaceState(null, '', 'shop.html' + (s ? '?' + s : ''));
  }
  function reset() { Object.assign(F, { q: '', cat: '', reg: new Set(), prov: new Set(), min: '', max: '', sale: false, isNew: false, seller: '', occasion: '', page: 1 }); }

  /* ---------------- filtering ---------------- */
  const priceKey = () => (F.min || F.max ? `${F.min}-${F.max}` : '');
  function match(p, skip = '') {
    if (skip !== 'cat' && F.cat && p.cat !== F.cat) return false;
    if (skip !== 'reg' && F.reg.size && !F.reg.has(p.reg)) return false;
    if (skip !== 'prov' && F.prov.size && !F.prov.has(p.prov)) return false;
    if (F.seller && p.seller !== F.seller) return false;
    if (F.occasion) { const o = D.occasions.find((x) => x.key === F.occasion); if (o && !o.ids.includes(p.id)) return false; }
    if (F.sale && !p.disc) return false;
    if (F.isNew && !p.isNew) return false;
    if (skip !== 'price') { if ((F.min !== '' || F.max !== '') && p.price == null) return false; const s = sale(p); if (F.min !== '' && s < +F.min) return false; if (F.max !== '' && s > +F.max) return false; }
    if (F.q) { const q = F.q.toLowerCase(); if (!(p.name + p.prov + p.seller + D.categories[p.cat] + D.regions[p.reg].name).toLowerCase().includes(q)) return false; }
    return true;
  }
  const SORT = {
    rec: (a, b) => a.id - b.id,
    pop: (a, b) => b.sold - a.sold,
    new: (a, b) => (b.isNew - a.isNew) || b.id - a.id,
    lo: (a, b) => (a.price == null ? 1e9 : sale(a)) - (b.price == null ? 1e9 : sale(b)),
    hi: (a, b) => (b.price == null ? -1 : sale(b)) - (a.price == null ? -1 : sale(a)),
    disc: (a, b) => b.disc - a.disc || b.sold - a.sold
  };
  const list = () => P.filter((p) => match(p)).sort(SORT[F.sort] || SORT.rec);

  /* ---------------- page head ---------------- */
  function head(L) {
    let title = 'สินค้าทั้งหมด', sub = 'งานทำมือจากผู้สูงอายุ ลูกหนี้กองทุน และชมรมผู้สูงอายุทั่วประเทศ ทุกร้านยืนยันตัวตนผ่านกองทุน', tail = '';
    const one = (s) => (s.size === 1 ? [...s][0] : null);
    if (F.view === 'shops') { title = 'ร้านค้าทั้งหมด'; sub = 'ผู้สูงอายุ กลุ่มอาชีพ และศูนย์พัฒนาคุณภาพชีวิตในชุมชน ที่ยืนยันตัวตนผ่านกองทุนแล้ว'; tail = 'ร้านค้า'; }
    else if (F.seller) { title = shortSeller(F.seller); sub = `${F.seller} · ยืนยันตัวตนผ่านกองทุนแล้ว`; tail = 'ร้านค้า'; }
    else if (F.occasion) { const o = D.occasions.find((x) => x.key === F.occasion); if (o) { title = o.title; sub = o.text; tail = 'เลือกตามโอกาส'; } }
    else if (F.q) { title = `“${F.q}”`; sub = 'ผลการค้นหาจากชื่อสินค้า ร้านค้า จังหวัด และหมวดหมู่'; tail = 'ค้นหา'; }
    else if (F.cat) { title = D.categories[F.cat]; tail = title; if (one(F.reg)) sub = `จาก${D.regions[one(F.reg)].name}`; }
    else if (one(F.reg)) { const r = D.regions[one(F.reg)]; title = r.name; sub = r.craft.replace(/ · /g, ' · '); tail = title; }
    else if (F.isNew) { title = 'สินค้าใหม่'; sub = 'ชิ้นงานล่าสุดจากผู้ขายนำร่องทั้ง 4 ภาค'; tail = title; }
    else if (F.sale) { title = 'โปรโมชัน'; sub = 'ส่วนลดจากร้านค้าสูงสุด 20% ถึง 31 ธ.ค. 2569 และใช้โค้ดส่วนลดร่วมได้'; tail = title; }
    else if (F.sort === 'pop') { title = 'สินค้าขายดี'; sub = 'ชิ้นงานที่ผู้ซื้อเลือกมากที่สุด'; tail = title; }
    $('#phTitle').textContent = title;
    $('#phSub').textContent = sub;
    $('#crumbTail').innerHTML = tail ? `<span>/</span>${esc(tail)}` : '';
    document.title = `${title} — Outlet กองทุนผู้สูงอายุ`;
    const pics = (F.view === 'shops' ? P : L).slice(0, 3);
    $('#phStack').innerHTML = pics.map((p) => `<img src="${p.img}" alt="">`).join('');
    $$('[data-view]').forEach((b) => b.setAttribute('aria-selected', b.dataset.view === F.view));
    // mode chips
    const modes = [['all', 'ทั้งหมด', !F.isNew && !F.sale && F.sort !== 'pop'], ['new', 'สินค้าใหม่', F.isNew], ['pop', 'ขายดี', F.sort === 'pop' && !F.isNew && !F.sale], ['sale', 'โปรโมชัน', F.sale]];
    $('#modeChips').innerHTML = F.view === 'shops' ? '' : modes.map(([k, v, on]) => `<button class="chip ${on ? 'on' : ''}" data-mode="${k}">${v}</button>`).join('');
    // nav active
    $$('#nav [data-nav]').forEach((a) => a.classList.toggle('on', (a.dataset.nav === 'new' && F.isNew) || (a.dataset.nav === 'sale' && F.sale) || (a.dataset.nav === 'shops' && F.view === 'shops') || (a.dataset.nav === 'best' && F.sort === 'pop' && !F.isNew && !F.sale && F.view !== 'shops')));
  }

  /* ---------------- sidebar ---------------- */
  let provQ = '', provAll = false;
  function side() {
    const cnt = (fn, skip) => P.filter((p) => match(p, skip) && fn(p)).length;
    const regs = F.reg.size ? [...F.reg] : regKeys;
    const provs = regs.map((k) => ({ k, ps: [...new Set(P.filter((p) => p.reg === k).map((p) => p.prov))].sort((a, b) => a.localeCompare(b, 'th')) }));
    const visProv = provs.map((g) => ({ ...g, ps: g.ps.filter((p) => !provQ || p.includes(provQ)) })).filter((g) => g.ps.length);
    let shown = 0; const LIMIT = provAll || provQ ? 99 : 8;
    $('#sideBody').innerHTML = `
      <div class="fg"><label class="field-search field-search--sm">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>
        <input type="search" id="fq" value="${esc(F.q)}" placeholder="ค้นหาในผลลัพธ์" aria-label="ค้นหาสินค้า"></label></div>

      <fieldset class="fg"><legend>หมวดสินค้า</legend>
        ${[['', 'ทุกหมวด'], ...Object.entries(D.categories)].map(([k, v]) => `<label class="opt"><input type="radio" name="fcat" value="${k}" ${F.cat === k ? 'checked' : ''}><span>${v}</span><em>${k ? cnt((p) => p.cat === k, 'cat') : cnt(() => true, 'cat')}</em></label>`).join('')}
      </fieldset>

      <fieldset class="fg"><legend>ภูมิภาค</legend>
        ${regKeys.map((k) => `<label class="opt"><input type="checkbox" name="freg" value="${k}" ${F.reg.has(k) ? 'checked' : ''}><span>${O.regIcon(k, 13, 'ri--sm')}${D.regions[k].name}</span><em>${cnt((p) => p.reg === k, 'reg')}</em></label>`).join('')}
      </fieldset>

      <fieldset class="fg"><legend>จังหวัด ${F.prov.size ? `<button type="button" class="link" id="provClear">ล้าง (${F.prov.size})</button>` : ''}</legend>
        <input class="fg__q" id="provQ" value="${esc(provQ)}" placeholder="ค้นหาจังหวัด" aria-label="ค้นหาจังหวัด">
        <div class="provs">${visProv.map((g) => {
          const items = g.ps.filter(() => shown++ < LIMIT);
          return items.length ? `<p class="provs__h">${O.regIcon(g.k, 11, 'ri--xs')}${D.regions[g.k].name}</p>${items.map((pv) => `<label class="opt"><input type="checkbox" name="fprov" value="${esc(pv)}" ${F.prov.has(pv) ? 'checked' : ''}><span>${esc(pv)}</span><em>${cnt((p) => p.prov === pv, 'prov')}</em></label>`).join('')}` : '';
        }).join('') || '<p class="caption">ไม่พบจังหวัด</p>'}</div>
        ${!provQ && provs.reduce((a, g) => a + g.ps.length, 0) > 8 ? `<button type="button" class="link" id="provMore">${provAll ? 'แสดงน้อยลง' : `แสดงทั้งหมด ${provs.reduce((a, g) => a + g.ps.length, 0)} จังหวัด`}</button>` : ''}
      </fieldset>

      <fieldset class="fg"><legend>ช่วงราคา</legend>
        ${PRICE.map(([k, v]) => `<label class="opt"><input type="radio" name="fprice" value="${k}" ${priceKey() === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}
        <div class="price-in"><input type="number" inputmode="numeric" min="0" id="fmin" value="${esc(F.min)}" placeholder="ต่ำสุด" aria-label="ราคาต่ำสุด"><span>–</span><input type="number" inputmode="numeric" min="0" id="fmax" value="${esc(F.max)}" placeholder="สูงสุด" aria-label="ราคาสูงสุด"><button type="button" class="pill pill--line" id="priceGo">ตกลง</button></div>
      </fieldset>

      <fieldset class="fg"><legend>ตัวเลือก</legend>
        <label class="opt opt--sw"><span>เฉพาะสินค้าลดราคา</span><input type="checkbox" class="sw" name="fsale" ${F.sale ? 'checked' : ''}></label>
        <label class="opt opt--sw"><span>เฉพาะสินค้าใหม่</span><input type="checkbox" class="sw" name="fnew" ${F.isNew ? 'checked' : ''}></label>
      </fieldset>`;
  }

  /* ---------------- results ---------------- */
  function activeChips() {
    const c = [];
    if (F.q) c.push(['q', '', `“${F.q}”`]);
    if (F.cat) c.push(['cat', '', D.categories[F.cat]]);
    F.reg.forEach((k) => c.push(['reg', k, D.regions[k].name]));
    F.prov.forEach((k) => c.push(['prov', k, `จ.${k}`]));
    if (F.min || F.max) c.push(['price', '', `฿${F.min || 0} – ${F.max ? '฿' + F.max : 'ขึ้นไป'}`]);
    if (F.sale) c.push(['sale', '', 'ลดราคา']);
    if (F.isNew) c.push(['new', '', 'สินค้าใหม่']);
    if (F.seller) c.push(['seller', '', `ร้าน ${shortSeller(F.seller)}`]);
    if (F.occasion) { const o = D.occasions.find((x) => x.key === F.occasion); if (o) c.push(['occasion', '', o.title]); }
    $('#activeChips').innerHTML = c.length ? c.map(([k, v, t]) => `<button class="chip chip--static" data-rm="${k}" data-v="${esc(v)}" aria-label="ลบตัวกรอง ${esc(t)}">${esc(t)} <span aria-hidden="true">✕</span></button>`).join('') + '<button class="link" data-rm="all">ล้างทั้งหมด</button>' : '';
    const n = c.length; $('#filterCount').textContent = n; $('#filterCount').hidden = !n;
  }
  function products() {
    const L = list();
    const pages = Math.max(1, Math.ceil(L.length / PER));
    F.page = Math.min(F.page, pages);
    const from = (F.page - 1) * PER;
    head(L);
    $('#resultCount').innerHTML = L.length ? `<b>${L.length}</b> รายการ${pages > 1 ? ` · หน้า ${F.page} จาก ${pages}` : ''}` : 'ไม่พบสินค้า';
    $('#grid').innerHTML = L.slice(from, from + PER).map(card).join('') ||
      `<div class="empty"><p class="h3">ไม่พบสินค้าที่ตรงกับตัวกรอง</p><p>ลองล้างตัวกรองบางรายการ หรือค้นหาด้วยคำอื่น</p><button class="pill pill--dark" data-rm="all">ล้างตัวกรองทั้งหมด</button></div>`;
    $('#sideApply').textContent = `แสดง ${L.length} รายการ`;
    const btn = (n, t = n, dis = false, cur = false) => `<button ${dis ? 'disabled' : ''} ${cur ? 'aria-current="page" class="on"' : ''} data-pg="${n}" aria-label="${typeof t === 'number' ? 'หน้า ' + t : t === 'prev' ? 'หน้าก่อนหน้า' : 'หน้าถัดไป'}">${t === 'prev' ? O.arrow('left') : t === 'next' ? O.arrow('right') : t}</button>`;
    $('#pager').innerHTML = pages > 1 ? btn(F.page - 1, 'prev', F.page === 1) + Array.from({ length: pages }, (_, i) => btn(i + 1, i + 1, false, i + 1 === F.page)).join('') + btn(F.page + 1, 'next', F.page === pages) : '';
    side(); activeChips(); toURL();
  }

  /* ---------------- shops view ---------------- */
  let shopReg = '', shopQ = '';
  function shops() {
    head([]);
    const all = [...new Set(P.map((p) => p.seller))].map((s) => {
      const items = P.filter((p) => p.seller === s);
      return { s, items, reg: items[0].reg, prov: items[0].prov, rating: (items.reduce((a, p) => a + p.rating, 0) / items.length).toFixed(1), sold: items.reduce((a, p) => a + p.sold, 0) };
    }).filter((x) => (!shopReg || x.reg === shopReg) && (!shopQ || (x.s + x.prov).includes(shopQ)))
      .sort((a, b) => b.items.length - a.items.length || b.sold - a.sold);
    $('#shopRegChips').innerHTML = [['', 'ทุกภาค'], ...regKeys.map((k) => [k, D.regions[k].name])].map(([k, v]) => `<button class="chip ${shopReg === k ? 'on' : ''}" data-sreg="${k}">${k ? `<span class="dot" style="background:${D.regions[k].color}"></span>` : ''}${v}</button>`).join('');
    $('#shopCount').innerHTML = `<b>${all.length}</b> ร้านค้า`;
    $('#stores').innerHTML = all.map((x) => `<article class="store">
      <a class="store__img" href="shop.html?seller=${encodeURIComponent(x.s)}" data-seller="${esc(x.s)}">${x.items.slice(0, 3).map((p) => `<img src="${p.img}" alt="" loading="lazy">`).join('')}</a>
      <div class="store__b"><span class="store__reg">${O.regIcon(x.reg, 11, 'ri--xs')}${D.regions[x.reg].name} · จ.${esc(x.prov)}</span>
        <h3>${esc(x.s)}</h3>
        <p>${x.items.length} สินค้า · ★ ${x.rating} · ขายแล้ว ${fmt(x.sold)} ชิ้น</p>
        <div class="store__act"><span class="maker__ok">ยืนยันตัวตนแล้ว</span><a class="link" href="shop.html?seller=${encodeURIComponent(x.s)}" data-seller="${esc(x.s)}">ดูสินค้าของร้าน ${O.arrow('ne', 'arw-ico--sm')}</a></div></div></article>`).join('') || '<div class="empty"><p class="h3">ไม่พบร้านค้า</p></div>';
    toURL();
  }

  /* ---------------- render ---------------- */
  function render(scroll) {
    $('#viewProducts').hidden = F.view !== 'products';
    $('#viewShops').hidden = F.view !== 'shops';
    if (F.view === 'shops') shops(); else products();
    if (scroll) $('#main').scrollIntoView({ behavior: O.smooth() });
  }
  function scrollGrid() {
    const y = $('.shop__main').getBoundingClientRect().top + scrollY - 110;
    if (scrollY > y) scrollTo({ top: y, behavior: O.smooth() });
  }

  /* ตัวกรองจาก header / ค้นหา / ลิงก์ในหน้า */
  O.onFilter = (params) => {
    reset(); F.view = 'products';
    if (params.q) F.q = params.q;
    if (params.reg) F.reg = new Set([params.reg]);
    if (params.seller) F.seller = params.seller;
    if (params.occasion) F.occasion = params.occasion;
    render(true);
  };

  /* ---------------- events ---------------- */
  $('#sideBody').addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'fcat') F.cat = t.value;
    if (t.name === 'freg') { t.checked ? F.reg.add(t.value) : F.reg.delete(t.value); }
    if (t.name === 'fprov') { t.checked ? F.prov.add(t.value) : F.prov.delete(t.value); }
    if (t.name === 'fprice') { const [a, b] = t.value.split('-'); F.min = a || ''; F.max = b || ''; }
    if (t.name === 'fsale') F.sale = t.checked;
    if (t.name === 'fnew') F.isNew = t.checked;
    if (['fcat', 'freg', 'fprov', 'fprice', 'fsale', 'fnew'].includes(t.name)) { F.page = 1; products(); }
  });
  let qT;
  $('#sideBody').addEventListener('input', (e) => {
    if (e.target.id === 'fq') { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => { F.q = v.trim(); F.page = 1; products(); const f = $('#fq'); f.focus(); f.setSelectionRange(v.length, v.length); }, 300); }
    if (e.target.id === 'provQ') { provQ = e.target.value.trim(); side(); const f = $('#provQ'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
  });
  $('#sideBody').addEventListener('click', (e) => {
    if (e.target.id === 'provMore') { provAll = !provAll; side(); }
    if (e.target.id === 'provClear') { F.prov.clear(); F.page = 1; products(); }
    if (e.target.id === 'priceGo') { F.min = $('#fmin').value; F.max = $('#fmax').value; F.page = 1; products(); }
  });
  $('#sideBody').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target.id === 'fmin' || e.target.id === 'fmax')) { F.min = $('#fmin').value; F.max = $('#fmax').value; F.page = 1; products(); } });

  document.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const k = rm.dataset.rm, v = rm.dataset.v;
      if (k === 'all') { const s = F.sort; reset(); F.sort = s; }
      if (k === 'q') F.q = ''; if (k === 'cat') F.cat = '';
      if (k === 'reg') F.reg.delete(v); if (k === 'prov') F.prov.delete(v);
      if (k === 'price') { F.min = ''; F.max = ''; }
      if (k === 'sale') F.sale = false; if (k === 'new') F.isNew = false;
      if (k === 'seller') F.seller = ''; if (k === 'occasion') F.occasion = '';
      F.page = 1; products(); return;
    }
    const pg = e.target.closest("[data-pg]");
    if (pg && !pg.disabled) { F.page = +pg.dataset.pg; products(); scrollGrid(); return; }
    const md = e.target.closest('[data-mode]');
    if (md) {
      const m = md.dataset.mode; F.isNew = m === 'new'; F.sale = m === 'sale';
      F.sort = m === 'pop' ? 'pop' : m === 'new' ? 'new' : (F.sort === 'pop' || F.sort === 'new' ? 'rec' : F.sort);
      $('#sortSel').value = F.sort; F.page = 1; products(); return;
    }
    const vw = e.target.closest('[data-view]');
    if (vw) { F.view = vw.dataset.view; render(); return; }
    const sr = e.target.closest('[data-sreg]');
    if (sr) { shopReg = sr.dataset.sreg; shops(); }
  });
  $('#sortSel').addEventListener('change', (e) => { F.sort = e.target.value; F.page = 1; products(); });
  $('#shopQ').addEventListener('input', (e) => { shopQ = e.target.value.trim(); shops(); });

  /* mobile filter sheet */
  const sideEl = $('#side');
  function sideOpen(open) {
    sideEl.classList.toggle('open', open); document.body.classList.toggle('lock', open);
    $('#filterBtn').setAttribute('aria-expanded', String(open));
    if (open) setTimeout(() => $('#sideClose').focus(), 50);
  }
  $('#filterBtn').addEventListener('click', () => sideOpen(true));
  $('#sideClose').addEventListener('click', () => sideOpen(false));
  $('#sideApply').addEventListener('click', () => { sideOpen(false); scrollGrid(); });
  $('#sideClear').addEventListener('click', () => { const s = F.sort; reset(); F.sort = s; products(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sideEl.classList.contains('open')) sideOpen(false); });

  /* init */
  fromURL();
  $('#sortSel').value = F.sort;
  render();
})();
