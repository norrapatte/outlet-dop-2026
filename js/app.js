/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — app.js
   ไม่มี dependency ภายนอก · ทำงานกับ js/data.js
   ===================================================================== */
(function () {
  'use strict';

  const D = window.OUTLET_DATA;
  const P = D.products;
  const byId = (id) => P.find((p) => p.id === +id);

  /* ---------------- helpers ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = (n) => Number(n).toLocaleString('th-TH');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sale = (p) => (p.disc ? Math.round((p.price * (100 - p.disc)) / 100) : p.price);
  const reduceMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('outlet:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('outlet:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  const shortSeller = (s) => s
    .replace('ศูนย์พัฒนาการจัดสวัสดิการสังคมผู้สูงอายุ', 'ศพส.')
    .replace('ศูนย์พัฒนาคุณภาพชีวิตและส่งเสริมอาชีพผู้สูงอายุ', 'ศพอส.')
    .replace('วิสาหกิจชุมชน', 'วสช.')
    .trim();
  const AV = ['#7b2b20', '#8a6a2e', '#3e7c8c', '#6c7d44', '#a5483a', '#5e1f16'];
  const avColor = (s) => AV[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length];

  function priceHTML(p) {
    if (p.pmax) return `<span class="price">฿${fmt(p.price)}–${fmt(p.pmax)}</span>`;
    if (p.disc) return `<span class="price">฿${fmt(sale(p))}</span><s class="was">฿${fmt(p.price)}</s><span class="off">−${p.disc}%</span>`;
    return `<span class="price">฿${fmt(p.price)}</span>`;
  }

  function card(p) {
    const badge = p.disc ? `<span class="card__badge">ลด ${p.disc}%</span>` : p.sold > 120 ? '<span class="card__badge card__badge--gold">ขายดี</span>' : '';
    return `<article class="card" data-product="${p.id}" tabindex="0" aria-label="${esc(p.name)} ราคา ${fmt(sale(p))} บาท">
      <div class="card__img"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy">${badge}
        <button class="card__add" data-add="${p.id}" aria-label="ใส่ตะกร้า ${esc(p.name)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></button></div>
      <div class="card__meta"><span class="card__cat">${D.categories[p.cat]}</span><span class="card__name">${esc(p.name)}</span>
        <span class="card__from">จ.${esc(p.prov)} · ★ ${p.rating} · ขายแล้ว ${p.sold}</span><span class="card__price">${priceHTML(p)}</span></div></article>`;
  }

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function copy(text) {
    const done = () => toast(`คัดลอกโค้ด ${text} แล้ว`);
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
  }

  /* =====================================================================
     STATE: cart
     ===================================================================== */
  const cart = {
    items: store.get('cart', []).filter((c) => byId(c.id)),
    code: store.get('code', ''),
    save() { store.set('cart', this.items); store.set('code', this.code); updateCount(); },
    add(id, q = 1) {
      const p = byId(id); const it = this.items.find((c) => c.id === p.id);
      if (it) it.q = Math.min(it.q + q, p.stock); else this.items.push({ id: p.id, q: Math.min(q, p.stock) });
      this.save(); toast(`เพิ่ม “${p.name}” ลงตะกร้าแล้ว`);
      const c = $('#cartCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    },
    setQ(id, q) {
      const it = this.items.find((c) => c.id === id); if (!it) return;
      it.q = Math.max(0, Math.min(q, byId(id).stock));
      if (!it.q) this.items = this.items.filter((c) => c.id !== id);
      this.save();
    },
    count() { return this.items.reduce((a, c) => a + c.q, 0); },
    totals() {
      const full = this.items.reduce((a, c) => a + byId(c.id).price * c.q, 0);
      const sub = this.items.reduce((a, c) => a + sale(byId(c.id)) * c.q, 0);
      const ship = this.items.length ? (sub >= 500 ? 0 : 40) : 0;
      const c = D.codes[this.code];
      let cdisc = 0, codeOk = false;
      if (c) {
        if (c.type === 'pct') { cdisc = Math.min(Math.round((sub * c.value) / 100), c.max); codeOk = true; }
        if (c.type === 'amt') { codeOk = sub >= c.min; cdisc = codeOk ? c.value : 0; }
        if (c.type === 'ship') { cdisc = ship; codeOk = true; }
      }
      return { full, sub, pdisc: full - sub, ship, cdisc, codeOk, tot: sub + ship - cdisc };
    },
    clear() { this.items = []; this.code = ''; this.save(); }
  };
  function updateCount() { $('#cartCount').textContent = cart.count(); }

  /* =====================================================================
     HEADER
     ===================================================================== */
  const nav = $('#nav');
  const hero = $('#top');
  function onScroll() {
    const solid = window.scrollY > hero.offsetHeight - 90 || !$('#menuSheet').hidden;
    nav.classList.toggle('solid', solid);
  }
  addEventListener('scroll', onScroll, { passive: true });

  $('#menuBtn').addEventListener('click', () => {
    const s = $('#menuSheet'); s.hidden = !s.hidden;
    $('#menuBtn').setAttribute('aria-expanded', String(!s.hidden)); onScroll();
  });
  $('#menuSheet').addEventListener('click', (e) => { if (e.target.closest('a')) { $('#menuSheet').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); onScroll(); } });

  /* a11y panel */
  const html = document.documentElement;
  const a11y = store.get('a11y', { fs: 0, contrast: false, motion: false });
  function applyA11y() {
    html.dataset.fs = a11y.fs;
    if (a11y.contrast) html.dataset.contrast = 'high'; else delete html.dataset.contrast;
    if (a11y.motion) html.dataset.motion = 'reduce'; else delete html.dataset.motion;
    $$('[data-fs]', $('#a11yPanel')).forEach((b) => { b.classList.toggle('on', +b.dataset.fs === a11y.fs); b.setAttribute('aria-pressed', +b.dataset.fs === a11y.fs); });
    $('[data-a11y="contrast"]').checked = a11y.contrast;
    $('[data-a11y="motion"]').checked = a11y.motion;
    store.set('a11y', a11y);
  }
  $('#a11yBtn').addEventListener('click', (e) => {
    e.stopPropagation(); const p = $('#a11yPanel'); p.hidden = !p.hidden;
    $('#a11yBtn').setAttribute('aria-expanded', String(!p.hidden));
  });
  $('#a11yPanel').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-fs]'); if (b) { a11y.fs = +b.dataset.fs; applyA11y(); }
  });
  $$('[data-a11y]').forEach((i) => i.addEventListener('change', () => { a11y[i.dataset.a11y] = i.checked; applyA11y(); }));
  document.addEventListener('click', () => { $('#a11yPanel').hidden = true; $('#a11yBtn').setAttribute('aria-expanded', 'false'); });

  /* =====================================================================
     1. HERO
     ===================================================================== */
  let hi = 0, heroTimer;
  const HERO_MS = 7000;
  function heroRender(first) {
    const s = D.slides[hi];
    $$('#heroFrame figure').forEach((f, i) => f.classList.toggle('on', i === hi));
    $('#heroBg').style.backgroundImage = `url(${s.img})`;
    $$('#heroBars button').forEach((b, i) => { b.classList.toggle('on', i === hi); b.setAttribute('aria-selected', i === hi); });
    $('#heroIdx').textContent = `${String(hi + 1).padStart(2, '0')} / ${String(D.slides.length).padStart(2, '0')}`;
    const set = () => {
      $('#heroKicker').textContent = s.kicker; $('#heroTitle').innerHTML = s.title; $('#heroText').textContent = s.text;
      $('#heroShop').dataset.product = s.pid; hero.classList.remove('swap');
    };
    if (first || reduceMotion()) set(); else { hero.classList.add('swap'); setTimeout(set, 380); }
  }
  function heroGo(n) {
    hi = (n + D.slides.length) % D.slides.length; heroRender();
    clearInterval(heroTimer); heroTimer = setInterval(() => !hero.classList.contains('paused') && heroGo(hi + 1), HERO_MS);
  }
  $('#heroFrame').innerHTML = D.slides.map((s) => `<figure><img src="${s.img}" alt="${esc(byId(s.pid).name)}"></figure>`).join('');
  $('#heroBars').innerHTML = D.slides.map((_, i) => `<button role="tab" aria-label="สไลด์ ${i + 1}" data-slide="${i}"></button>`).join('');
  $('#heroBars').addEventListener('click', (e) => { const b = e.target.closest('[data-slide]'); if (b) heroGo(+b.dataset.slide); });
  $$('[data-hero]').forEach((b) => b.addEventListener('click', () => heroGo(hi + +b.dataset.hero)));
  hero.addEventListener('mouseenter', () => hero.classList.add('paused'));
  hero.addEventListener('mouseleave', () => hero.classList.remove('paused'));
  document.addEventListener('visibilitychange', () => hero.classList.toggle('paused', document.hidden));
  heroRender(true); heroGo(0);

  /* =====================================================================
     2–3. PROMISE stats & maker strip
     ===================================================================== */
  const sellers = [...new Set(P.map((p) => p.seller))];
  $('#statCount').textContent = P.length;
  $('#statProv').textContent = new Set(P.map((p) => p.prov)).size;
  $('#makerStrip').innerHTML = ['ชมรมผู้สูงอายุ อ.เสริมงาม', 'กลุ่มจักสาน ต.นา', 'ศพส.ปทุมธานี', 'กลุ่มมัดย้อมครามธรรมชาติ', 'ขนมเทียนแก้วแม่พูลศรี', 'วสช.บ้านท่าศาลา', 'เครือข่ายคลังปัญญาผู้สูงอายุ', 'ชมรมผู้สูงอายุ ทต.บางริ้น']
    .map((n) => `<span>${n}</span>`).join('');

  /* =====================================================================
     4. COLLECTION CAROUSEL
     ===================================================================== */
  const colTabs = [['all', 'ทั้งหมด'], ...Object.entries(D.categories)];
  let colKey = 'all', colIdx = 0, colItems = [];
  $('#colTabs').innerHTML = colTabs.map(([k, v]) => `<button role="tab" data-col="${k}" aria-selected="${k === 'all'}">${v}</button>`).join('');
  function colBuild() {
    const pick = colKey === 'all' ? [2, 29, 13, 22, 8, 35, 21, 31, 28] .map(byId) : P.filter((p) => p.cat === colKey).sort((a, b) => b.price - a.price).slice(0, 9);
    colItems = pick; colIdx = Math.min(2, pick.length - 1);
    $('#colTrack').innerHTML = pick.map((p, i) => `<div class="car__item" data-i="${i}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" draggable="false"></div>`).join('');
    $$('#colTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.col === colKey));
    requestAnimationFrame(colPos);
  }
  function colPos() {
    const items = $$('.car__item', $('#colTrack')); if (!items.length) return;
    items.forEach((el, i) => el.classList.toggle('on', i === colIdx));
    const el = items[colIdx];
    const x = $('#colCar').clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2);
    $('#colTrack').style.transform = `translateX(${x}px)`;
    const p = colItems[colIdx];
    $('#colCard').innerHTML = `<div class="float-card__t"><b>${esc(p.name)}</b><span>จ.${esc(p.prov)} · ${esc(shortSeller(p.seller))}</span></div>
      <div class="price" style="white-space:nowrap">${p.pmax ? `฿${fmt(p.price)}+` : `฿${fmt(sale(p))}`}</div>
      <button class="pill pill--line" data-product="${p.id}">รายละเอียด</button><button class="pill pill--dark" data-add="${p.id}">ใส่ตะกร้า</button>`;
  }
  function colGo(n) { colIdx = Math.max(0, Math.min(colItems.length - 1, n)); colPos(); }
  $('#colTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-col]'); if (b) { colKey = b.dataset.col; colBuild(); } });
  $$('[data-car]').forEach((b) => b.addEventListener('click', () => colGo(colIdx + +b.dataset.car)));
  $('#colTrack').addEventListener('click', (e) => {
    const it = e.target.closest('.car__item'); if (!it || dragMoved) return;
    const i = +it.dataset.i; if (i === colIdx) openProduct(colItems[i].id); else colGo(i);
  });
  // swipe
  let dragX = null, dragMoved = false;
  $('#colTrack').addEventListener('pointerdown', (e) => { dragX = e.clientX; dragMoved = false; });
  addEventListener('pointerup', (e) => {
    if (dragX === null) return; const dx = e.clientX - dragX; dragX = null;
    if (Math.abs(dx) > 40) { dragMoved = true; colGo(colIdx + (dx < 0 ? 1 : -1)); setTimeout(() => (dragMoved = false), 50); }
  });
  addEventListener('resize', () => requestAnimationFrame(colPos));
  colBuild();

  /* =====================================================================
     5. REGIONS
     ===================================================================== */
  const regKeys = ['N', 'E', 'C', 'S'];
  const regImg = { N: 'assets/img/p-i1.webp', E: 'assets/img/p-i28.webp', C: 'assets/img/p-i16.webp', S: 'assets/img/p-i38.webp' };
  $('#regMap').innerHTML = regKeys.map((k, i) => {
    const r = D.regions[k];
    return `<button class="regmap__cell" data-reg="${k}" aria-label="ดูสินค้า${r.name}"><img src="${i === 0 ? 'assets/img/hero-2.webp' : regImg[k]}" alt="" loading="lazy">
      <span class="regmap__num"><i style="background:${r.color}">${i + 1}</i>${r.name}</span><span class="regmap__lbl">${r.craft}</span></button>`;
  }).join('');
  $('#regLegend').innerHTML = regKeys.map((k, i) => `<button data-reg="${k}"><i style="background:${D.regions[k].color}">${i + 1}</i>${D.regions[k].name} · ${P.filter((p) => p.reg === k).length} รายการ</button>`).join('');

  /* =====================================================================
     6. DEALS
     ===================================================================== */
  $('#codeChips').innerHTML = Object.entries(D.codes).map(([k, c]) => `<button class="chip chip--code" data-copy="${k}" aria-label="คัดลอกโค้ด ${k}"><b>${k}</b> · ${c.label}</button>`).join('');
  $('#dealRow').innerHTML = P.filter((p) => p.disc).sort((a, b) => b.disc - a.disc).map(card).join('');

  /* =====================================================================
     8. MAKERS
     ===================================================================== */
  const makerList = sellers.map((s) => ({ s, items: P.filter((p) => p.seller === s) }))
    .sort((a, b) => b.items.length - a.items.length || b.items[0].sold - a.items[0].sold).slice(0, 10);
  $('#makerRow').innerHTML = makerList.map(({ s, items }) => `<button class="maker" data-seller="${esc(s)}" aria-label="ดูสินค้าของ ${esc(s)}">
    <img src="${items[0].img}" alt="" loading="lazy"><span class="maker__av"><i class="dot" style="width:8px;height:8px;border-radius:50%;background:${D.regions[items[0].reg].color}"></i>${D.regions[items[0].reg].name}</span>
    <span class="maker__b"><b>${esc(shortSeller(s))}</b><span>จ.${esc(items[0].prov)} · ${items.length} สินค้า</span><span class="maker__ok">ยืนยันตัวตนแล้ว</span></span></button>`).join('');

  /* =====================================================================
     9. LOUPE
     ===================================================================== */
  (function loupe() {
    const box = $('#loupe'), img = $('#loupeImg'), lens = $('#loupeLens'), Z = 2.6;
    function move(e) {
      const r = box.getBoundingClientRect();
      const x = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      lens.style.left = x + 'px'; lens.style.top = y + 'px';
      lens.style.backgroundImage = `url(${img.currentSrc || img.src})`;
      lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
      const lw = lens.offsetWidth / 2;
      lens.style.backgroundPosition = `${-(x * Z - lw)}px ${-(y * Z - lw)}px`;
    }
    box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { box.classList.add('active'); move(e); } });
    box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') box.classList.remove('active'); });
    box.addEventListener('pointermove', (e) => { if (box.classList.contains('active')) move(e); });
    box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest('.loupe__btn')) { box.classList.add('active'); move(e); } });
    box.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') box.classList.remove('active'); });
    $('#loupeBtn').addEventListener('click', (e) => {
      e.stopPropagation(); const r = box.getBoundingClientRect();
      box.classList.toggle('active'); move({ clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.45 });
    });
  })();

  /* =====================================================================
     10. SHOP
     ===================================================================== */
  const PAGE = 20;
  const F = { cat: null, reg: null, q: '', seller: null, occasion: null, sort: 'pop', shown: PAGE };
  $('#catChips').innerHTML = `<button class="chip" data-fcat="">ทุกหมวด</button>` + Object.entries(D.categories).map(([k, v]) => `<button class="chip" data-fcat="${k}">${v}</button>`).join('');
  $('#regChips').innerHTML = regKeys.map((k) => `<button class="chip" data-freg="${k}"><span class="dot" style="background:${D.regions[k].color}"></span>${D.regions[k].short}</button>`).join('');

  function shopList() {
    let L = P.slice();
    if (F.cat) L = L.filter((p) => p.cat === F.cat);
    if (F.reg) L = L.filter((p) => p.reg === F.reg);
    if (F.seller) L = L.filter((p) => p.seller === F.seller);
    if (F.occasion) { const o = D.occasions.find((x) => x.key === F.occasion); L = L.filter((p) => o.ids.includes(p.id)); }
    if (F.q) { const q = F.q.toLowerCase(); L = L.filter((p) => (p.name + p.prov + p.seller + D.categories[p.cat]).toLowerCase().includes(q)); }
    const s = { pop: (a, b) => b.sold - a.sold, new: (a, b) => b.id - a.id, lo: (a, b) => sale(a) - sale(b), hi: (a, b) => sale(b) - sale(a) }[F.sort];
    return L.sort(s);
  }
  function shopRender() {
    const L = shopList();
    $('#shopGrid').innerHTML = L.slice(0, F.shown).map(card).join('') || `<p class="empty">ไม่พบสินค้าที่ตรงกับเงื่อนไข ลองล้างตัวกรองหรือค้นหาด้วยคำอื่น</p>`;
    $('#shopInfo').textContent = L.length ? `แสดง ${Math.min(F.shown, L.length)} จาก ${L.length} รายการ` : '';
    $('#loadMore').hidden = F.shown >= L.length;
    $$('[data-fcat]').forEach((b) => b.classList.toggle('on', (b.dataset.fcat || null) === F.cat));
    $$('[data-freg]').forEach((b) => b.classList.toggle('on', b.dataset.freg === F.reg));
    const extra = F.seller ? `ร้าน: <b>${esc(shortSeller(F.seller))}</b>` : F.occasion ? `โอกาส: <b>${esc(D.occasions.find((o) => o.key === F.occasion).title)}</b>` : F.q ? `คำค้นหา: <b>“${esc(F.q)}”</b>` : '';
    const af = $('#activeFilter');
    af.hidden = !extra;
    af.innerHTML = extra ? `<span>${extra}</span><button class="chip on" data-clear>ล้างตัวกรอง ✕</button>` : '';
  }
  function setFilter(patch, scroll = true) {
    Object.assign(F, { seller: null, occasion: null }, patch, { shown: PAGE });
    if ('q' in patch) $('#shopQ').value = F.q;
    shopRender();
    if (scroll) $('#shop').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' });
  }
  $('#catChips').addEventListener('click', (e) => { const b = e.target.closest('[data-fcat]'); if (b) setFilter({ cat: b.dataset.fcat || null, seller: F.seller, occasion: F.occasion }, false); });
  $('#regChips').addEventListener('click', (e) => { const b = e.target.closest('[data-freg]'); if (b) setFilter({ reg: F.reg === b.dataset.freg ? null : b.dataset.freg, seller: F.seller, occasion: F.occasion }, false); });
  let qT; $('#shopQ').addEventListener('input', (e) => { clearTimeout(qT); qT = setTimeout(() => setFilter({ q: e.target.value.trim() }, false), 180); });
  $('#shopSort').addEventListener('change', (e) => { F.sort = e.target.value; shopRender(); });
  $('#loadMore').addEventListener('click', () => { F.shown += PAGE; shopRender(); });
  shopRender();

  /* =====================================================================
     11–12. FIND chips & OCCASIONS
     ===================================================================== */
  $('#findChips').innerHTML = D.popular.slice(0, 7).map((t) => `<button class="chip chip--static" data-term="${esc(t)}">${esc(t)}</button>`).join('');
  $('#mosaic').innerHTML = D.occasions.map((o) => {
    const ph = byId(o.ids[0]);
    return `<button class="tile ${o.size ? 'tile--' + o.size : ''}" data-occasion="${o.key}">
      <span class="tile__bg" style="background-image:url(${ph.img})"></span><img class="tile__ph" src="${ph.img}" alt="" loading="lazy">
      <span class="tile__b"><span class="tile__lbl">${o.ids.length} ชิ้นงาน</span><b>${o.title}</b><span>${o.text}</span></span></button>`;
  }).join('');
  $('#faqList').innerHTML = D.faq.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join('');

  /* =====================================================================
     OVERLAYS (drawer / modal / search)
     ===================================================================== */
  const scrim = $('#scrim');
  let openEl = null, lastFocus = null;
  function openLayer(el) {
    if (openEl && openEl !== el) closeLayer(true);
    lastFocus = lastFocus || document.activeElement;
    openEl = el; el.hidden = false; scrim.hidden = false; document.body.classList.add('lock');
    hero.classList.add('paused');
    setTimeout(() => { const f = el.querySelector('input, button:not([data-close]), [href], [tabindex="0"]') || el.querySelector('button'); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeLayer(keepFocus) {
    if (!openEl) return;
    openEl.hidden = true; openEl = null; scrim.hidden = true; document.body.classList.remove('lock');
    hero.classList.remove('paused'); clearInterval(qrTimer);
    if (!keepFocus && lastFocus) { lastFocus.focus && lastFocus.focus({ preventScroll: true }); lastFocus = null; }
  }
  scrim.addEventListener('click', () => closeLayer());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (openEl) closeLayer(); $('#a11yPanel').hidden = true; }
    if (e.key === 'Enter' && e.target.matches('.card')) openProduct(e.target.dataset.product);
    if (e.key === 'Tab' && openEl) { // focus trap
      const f = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex="0"]', openEl).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !openEl && !e.target.matches('input, textarea')) { e.preventDefault(); openSearch(); }
  });

  /* ---------------- product drawer ---------------- */
  let pdQty = 1;
  function openProduct(id) {
    const p = byId(id); pdQty = 1;
    const rel = P.filter((x) => x.id !== p.id && (x.seller === p.seller || x.cat === p.cat)).slice(0, 8);
    const variants = p.pmax ? `<div class="pd__variants"><span class="chip on">เริ่มต้น ฿${fmt(p.price)}</span><span class="chip">สูงสุด ฿${fmt(p.pmax)}</span></div>` : '';
    $('#productBody').innerHTML = `
      <div class="pd__img"><img src="${p.img}" alt="${esc(p.name)}"></div>
      <div class="pd__b">
        <div class="pd__tags"><span class="tag tag--gold">${D.categories[p.cat]}</span><span class="tag">${D.regions[p.reg].name}</span>${p.disc ? `<span class="tag" style="background:var(--maroon-100);color:var(--maroon-700)">ลด ${p.disc}%</span>` : ''}</div>
        <h2 class="pd__name">${esc(p.name)}</h2>
        <p class="pd__sub">★ ${p.rating} · ${Math.round(p.sold / 3)} รีวิว · ขายแล้ว ${p.sold} ชิ้น · ส่งจาก จ.${esc(p.prov)}</p>
        <div class="pd__price">${priceHTML(p)}</div>
        ${p.disc ? `<p class="pd__promo">โปรโมชันจากร้านถึง 31 ธ.ค. 2569 · ประหยัด ฿${fmt(p.price - sale(p))} ต่อชิ้น</p>` : ''}
        ${variants}
        <div class="pd__row"><div class="qty" aria-label="จำนวน"><button data-pdq="-1" aria-label="ลดจำนวน">−</button><span id="pdQty">1</span><button data-pdq="1" aria-label="เพิ่มจำนวน">+</button></div>
          <span class="pd__sub">คงเหลือ ${p.stock} ชิ้น${p.stock < 6 ? ' · ใกล้หมด' : ''}</span></div>
        <div class="pd__act"><button class="pill pill--line" data-pdadd="${p.id}">ใส่ตะกร้า</button><button class="pill pill--accent" data-buynow="${p.id}">ซื้อเลย</button></div>
        <div class="pd__seller"><span class="av" style="background:${avColor(p.seller)}" aria-hidden="true"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12l2.5-6h17L27 12M5 12h22v2.2a3.6 3.6 0 0 1-7.3 0 3.6 3.6 0 0 1-7.4 0 3.6 3.6 0 0 1-7.3 0zM7 16v11h18V16"/></svg></span>
          <div style="flex:1;min-width:0"><b>${esc(p.seller)}</b><span>ยืนยันตัวตนผ่านกองทุนแล้ว · ตอบกลับภายใน 1 ชม.</span></div>
          <button class="ibtn" data-toast="ส่งข้อความถึงผู้ขายแล้ว ผู้ขายจะตอบกลับทางแชท" aria-label="แชทกับผู้ขาย"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg></button></div>
        <p class="pd__note">${p.note ? esc(p.note) + ' · ' : ''}ผลิตโดยผู้สูงอายุ จ.${esc(p.prov)} ข้อมูลสินค้าผ่านการตรวจสอบโดยเจ้าหน้าที่กองทุนก่อนเผยแพร่ · ค่าจัดส่ง ฿40 ฟรีเมื่อครบ ฿500</p>
        ${rel.length ? `<div class="pd__rel"><h3>ชิ้นงานที่เกี่ยวข้อง</h3><div class="hscroll">${rel.map(card).join('')}</div></div>` : ''}
      </div>`;
    $('#productBody').scrollTop = 0;
    openLayer($('#productDrawer'));
  }
  $('#productBody').addEventListener('click', (e) => {
    const q = e.target.closest('[data-pdq]');
    if (q) { const p = byId($('[data-pdadd]').dataset.pdadd); pdQty = Math.max(1, Math.min(p.stock, pdQty + +q.dataset.pdq)); $('#pdQty').textContent = pdQty; }
    const a = e.target.closest('[data-pdadd]'); if (a) { cart.add(a.dataset.pdadd, pdQty); }
    const b = e.target.closest('[data-buynow]'); if (b) { cart.add(b.dataset.buynow, pdQty); openCheckout(); }
  });

  /* ---------------- cart drawer ---------------- */
  function renderCart() {
    const body = $('#cartBody'), foot = $('#cartFoot');
    if (!cart.items.length) {
      body.innerHTML = `<div class="cart-empty"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>
        <p class="h3" style="color:var(--ink-900)">ตะกร้ายังว่าง</p><p>เลือกชิ้นงานจากผู้สูงอายุทั่วประเทศได้เลย</p><button class="pill pill--dark" data-close data-goto="#shop">เลือกชมสินค้า</button></div>`;
      foot.hidden = true; return;
    }
    const t = cart.totals();
    const left = Math.max(0, 500 - t.sub);
    body.innerHTML = `<div class="ship-bar">${left ? `ซื้อเพิ่มอีก <b>฿${fmt(left)}</b> เพื่อรับสิทธิ์ส่งฟรี` : '<b>คุณได้รับสิทธิ์ส่งฟรีแล้ว</b>'}<div class="ship-bar__track"><i style="width:${Math.min(100, (t.sub / 500) * 100)}%"></i></div></div>` +
      cart.items.map((c) => {
        const p = byId(c.id);
        return `<div class="ci"><button class="ci__img" data-product="${p.id}" aria-label="ดู ${esc(p.name)}"><img src="${p.img}" alt=""></button>
          <div><div class="ci__name">${esc(p.name)}</div><div class="ci__from">${esc(shortSeller(p.seller))} · จ.${esc(p.prov)}</div>
          <div class="ci__row"><div class="qty qty--sm"><button data-cq="${p.id}" data-d="-1" aria-label="ลดจำนวน">−</button><span>${c.q}</span><button data-cq="${p.id}" data-d="1" aria-label="เพิ่มจำนวน">+</button></div>
          <span class="price">฿${fmt(sale(p) * c.q)}</span></div><button class="ci__rm" data-crm="${p.id}">ลบออก</button></div></div>`;
      }).join('');
    const msg = cart.code ? (D.codes[cart.code] ? (t.codeOk ? `<p class="code-msg ok">✓ ${cart.code}: ${D.codes[cart.code].label} · <button class="link" data-rmcode>ยกเลิก</button></p>` : `<p class="code-msg err">ยังไม่ถึงเงื่อนไข: ${D.codes[cart.code].label}</p>`) : '<p class="code-msg err">โค้ดไม่ถูกต้องหรือหมดอายุ</p>') : '<p class="code-msg" style="color:var(--text-soft)">ลองใช้ NEWYEAR50 · OUTLET10 · SENDFREE</p>';
    foot.hidden = false;
    foot.innerHTML = `<div class="code-row"><input id="codeIn" placeholder="โค้ดส่วนลด" value="${esc(cart.code)}" aria-label="โค้ดส่วนลด"><button class="pill pill--line" data-applycode>ใช้โค้ด</button></div>${msg}
      ${sumHTML(t)}<button class="pill pill--accent pill--block" data-checkout>ดำเนินการชำระเงิน · ฿${fmt(t.tot)}</button>`;
  }
  function sumHTML(t) {
    return `<div class="sum"><div><span>ค่าสินค้า (ราคาปกติ)</span><span>฿${fmt(t.full)}</span></div>
      ${t.pdisc ? `<div class="disc"><span>ส่วนลดจากร้าน</span><span>−฿${fmt(t.pdisc)}</span></div>` : ''}
      ${t.cdisc ? `<div class="disc"><span>ส่วนลดจากโค้ด</span><span>−฿${fmt(t.cdisc)}</span></div>` : ''}
      <div><span>ค่าจัดส่ง</span><span>${t.ship ? '฿' + fmt(t.ship) : 'ฟรี'}</span></div>
      <div class="tot"><span>ยอดชำระ</span><span>฿${fmt(t.tot)}</span></div></div>`;
  }
  function openCart() { renderCart(); openLayer($('#cartDrawer')); }
  $('#cartDrawer').addEventListener('click', (e) => {
    const q = e.target.closest('[data-cq]'); if (q) { const id = +q.dataset.cq; cart.setQ(id, cart.items.find((c) => c.id === id).q + +q.dataset.d); renderCart(); }
    const r = e.target.closest('[data-crm]'); if (r) { cart.setQ(+r.dataset.crm, 0); renderCart(); }
    if (e.target.closest('[data-applycode]')) { cart.code = $('#codeIn').value.trim().toUpperCase(); cart.save(); renderCart(); }
    if (e.target.closest('[data-rmcode]')) { cart.code = ''; cart.save(); renderCart(); }
    if (e.target.closest('[data-checkout]')) openCheckout();
  });
  $('#cartDrawer').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'codeIn') { cart.code = e.target.value.trim().toUpperCase(); cart.save(); renderCart(); } });

  /* ---------------- checkout ---------------- */
  let qrTimer, order = null;
  function steps(n) { return `<div class="steps">${['ที่อยู่และการชำระ', 'สแกนจ่าย', 'เสร็จสิ้น'].map((s, i) => `<span class="${i === n ? 'on' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`; }
  function openCheckout() {
    if (!cart.items.length) return openCart();
    const t = cart.totals();
    $('#checkoutBody').innerHTML = `<form class="co" id="coForm" novalidate>
      <div class="co__l">${steps(0)}<h2 class="h3">ข้อมูลจัดส่ง</h2>
        <div class="fld-2"><label class="fld">ชื่อ–นามสกุลผู้รับ<input name="name" required autocomplete="name" placeholder="เช่น สมชาย ใจดี"></label>
        <label class="fld">เบอร์โทรศัพท์<input name="tel" required type="tel" inputmode="tel" autocomplete="tel" placeholder="08x-xxx-xxxx"></label></div>
        <label class="fld">ที่อยู่จัดส่ง<textarea name="addr" required rows="2" autocomplete="street-address" placeholder="บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์"></textarea></label>
        <label class="fld">ข้อความบนการ์ดอวยพร (ไม่บังคับ)<input name="note" maxlength="120" placeholder="เช่น สุขสันต์ปีใหม่ครับคุณแม่"></label>
        <div class="fld">ช่องทางชำระเงิน<div class="pm">
          <label><input type="radio" name="pm" value="qr" checked><span><b>Thai QR Payment</b><br><small style="color:var(--text-soft)">QR เฉพาะรายการ หมดอายุใน 15 นาที</small></span></label>
          <label><input type="radio" name="pm" value="bill"><span><b>Bill Payment</b><br><small style="color:var(--text-soft)">ชำระผ่าน Mobile Banking ด้วย Ref.1 / Ref.2</small></span></label></div></div>
      </div>
      <div class="co__r"><h3 class="h3">สรุปคำสั่งซื้อ</h3>
        <div class="co__items">${cart.items.map((c) => { const p = byId(c.id); return `<div class="co__it"><img src="${p.img}" alt=""><div><b>${esc(p.name)}</b><small style="color:var(--text-soft)">× ${c.q}</small></div><span class="price">฿${fmt(sale(p) * c.q)}</span></div>`; }).join('')}</div>
        ${sumHTML(t)}<button class="pill pill--accent pill--block" type="submit">ยืนยันคำสั่งซื้อ</button>
        <p class="caption" style="margin-top:10px">ระบบสร้างเลขที่คำสั่งซื้อและใบแจ้งชำระเงินที่ไม่ซ้ำกัน</p></div></form>`;
    openLayer($('#checkout'));
  }
  $('#checkout').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target; let bad = null;
    ['name', 'tel', 'addr'].forEach((n) => { const el = f.elements[n]; const ok = el.value.trim().length > 2; el.style.borderColor = ok ? '' : 'var(--maroon-500)'; if (!ok && !bad) bad = el; });
    if (bad) { bad.focus(); toast('กรุณากรอกข้อมูลจัดส่งให้ครบ'); return; }
    const t = cart.totals();
    const no = String(Date.now()).slice(-6);
    order = { id: `ORD-2569-${no}`, ref: `REF${no}TQR`, tot: t.tot, saved: t.pdisc + t.cdisc, pm: f.elements.pm.value, name: f.elements.name.value.trim(), count: cart.count() };
    showQR();
  });
  function qrSVG(seed) {
    const N = 29; let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    let r = '';
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#1f1210"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#1f1210"/>`;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const inF = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
      if (!inF && rnd() > 0.52) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="#1f1210"/>`;
    }
    return `<svg viewBox="-2 -2 ${N + 4} ${N + 4}" role="img" aria-label="QR ตัวอย่างสำหรับสาธิต" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/>${r}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</svg>`;
  }
  function showQR() {
    const isQR = order.pm === 'qr';
    $('#checkoutBody').innerHTML = `<div class="qr">${steps(1)}
      <h2 class="h2" style="font-size:clamp(26px,2.4vw,36px)">${isQR ? 'สแกนเพื่อชำระเงิน' : 'ชำระผ่าน Bill Payment'}</h2>
      <p class="pd__sub">คำสั่งซื้อ ${order.id}</p>
      ${isQR ? `<div class="qr__card"><div class="qr__head">THAI QR PAYMENT</div><div class="qr__code">${qrSVG(+order.id.slice(-6))}<p class="caption">กองทุนผู้สูงอายุ (บัญชีรับเงินโครงการ)</p><p class="qr__amt">฿${fmt(order.tot)}</p></div></div>
        <p>QR หมดอายุใน <span class="timer" id="qrTime">15:00</span></p>`
      : `<div class="receipt"><div><span>Biller ID</span><b>0994000165xxx</b></div><div><span>Ref.1</span><b>${order.id.replace(/\D/g, '')}</b></div><div><span>Ref.2</span><b>${order.ref}</b></div><div><span>จำนวนเงิน</span><b>฿${fmt(order.tot)}</b></div></div>`}
      <p class="caption">หน้านี้เป็นการสาธิต QR และเลขอ้างอิงเป็นตัวอย่าง ไม่สามารถใช้ชำระเงินจริงได้</p>
      <div class="row-btns"><button class="pill pill--line" data-close>ชำระภายหลัง</button><button class="pill pill--accent" data-paid>จำลอง: ชำระเงินสำเร็จ</button></div></div>`;
    $('#checkout .modal__box').scrollTop = 0;
    if (isQR) {
      let left = 900; clearInterval(qrTimer);
      qrTimer = setInterval(() => {
        left--; const el = $('#qrTime'); if (!el) return clearInterval(qrTimer);
        el.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
        if (left <= 0) { clearInterval(qrTimer); el.textContent = 'หมดอายุ'; }
      }, 1000);
    }
  }
  function showDone() {
    clearInterval(qrTimer);
    const now = new Date();
    const when = now.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
    $('#checkoutBody').innerHTML = `<div class="qr">${steps(2)}
      <span class="done__ic"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#2f7a52" stroke-width="2.6"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <h2 class="h2" style="font-size:clamp(26px,2.4vw,36px)">ขอบคุณที่อุดหนุนงานทำมือ</h2>
      <p class="pd__sub" style="max-width:44ch">ชำระเงินสำเร็จ ระบบแจ้งผู้ขายให้เตรียมจัดส่งแล้ว คุณจะได้รับเลขพัสดุเมื่อผู้ขายส่งของ</p>
      <div class="receipt"><div><span>เลขที่คำสั่งซื้อ</span><b>${order.id}</b></div><div><span>เลขอ้างอิง</span><b>${order.ref}</b></div><div><span>วันเวลา</span><b>${when}</b></div>
        <div><span>ช่องทาง</span><b>${order.pm === 'qr' ? 'Thai QR Payment' : 'Bill Payment'}</b></div><div><span>จำนวนสินค้า</span><b>${order.count} ชิ้น</b></div>
        ${order.saved ? `<div><span>ประหยัดไป</span><b style="color:var(--maroon-500)">฿${fmt(order.saved)}</b></div>` : ''}<div><span>ยอดชำระ</span><b>฿${fmt(order.tot)}</b></div></div>
      <div class="row-btns"><button class="pill pill--line" data-toast="ดาวน์โหลดใบยืนยันการชำระเงิน (PDF) แล้ว">ดาวน์โหลด e-Receipt</button><button class="pill pill--dark" data-close data-goto="#shop">เลือกชมต่อ</button></div></div>`;
    cart.clear();
  }
  $('#checkout').addEventListener('click', (e) => { if (e.target.closest('[data-paid]')) showDone(); });

  /* ---------------- search overlay ---------------- */
  function openSearch(term = '') {
    openLayer($('#searchBox'));
    $('#searchQ').value = term; searchRender(term);
    setTimeout(() => $('#searchQ').focus(), 80);
  }
  function searchRender(q) {
    q = q.trim(); const box = $('#searchRes');
    if (!q) {
      box.innerHTML = `<h4>คำค้นหายอดนิยม</h4><div class="chips">${D.popular.map((t) => `<button class="chip" data-term="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <h4 style="margin-top:22px">ค้นหาตามภาค</h4><div class="chips">${regKeys.map((k) => `<button class="chip chip--static" data-reg="${k}"><span class="dot" style="background:${D.regions[k].color}"></span>${D.regions[k].name}</button>`).join('')}</div>`;
      return;
    }
    const lq = q.toLowerCase();
    const res = P.filter((p) => (p.name + p.prov + p.seller + D.categories[p.cat]).toLowerCase().includes(lq));
    const hl = (s) => esc(s).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
    box.innerHTML = res.length
      ? `<h4>สินค้า ${res.length} รายการ</h4>${res.slice(0, 7).map((p) => `<button class="sr" data-product="${p.id}"><img src="${p.img}" alt=""><div><b>${hl(p.name)}</b><small>${hl('จ.' + p.prov)} · ${esc(shortSeller(p.seller))}</small></div><span class="price">฿${fmt(sale(p))}</span></button>`).join('')}
         ${res.length > 7 ? `<button class="pill pill--dark" style="margin-top:14px" data-allres="${esc(q)}">ดูผลทั้งหมด ${res.length} รายการ</button>` : ''}`
      : `<p style="color:var(--text-muted);padding:10px 0 16px">ไม่พบ “${esc(q)}” ลองคำค้นยอดนิยมเหล่านี้</p><div class="chips">${D.popular.slice(0, 6).map((t) => `<button class="chip" data-term="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  }
  $('#searchQ').addEventListener('input', (e) => searchRender(e.target.value));
  $('#searchQ').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { closeLayer(true); setFilter({ q: e.target.value.trim(), cat: null, reg: null }); } });
  $('#searchRes').addEventListener('click', (e) => {
    const t = e.target.closest('[data-term]'); if (t) { $('#searchQ').value = t.dataset.term; searchRender(t.dataset.term); e.stopPropagation(); }
    const a = e.target.closest('[data-allres]'); if (a) { closeLayer(true); setFilter({ q: a.dataset.allres, cat: null, reg: null }); }
  });

  /* =====================================================================
     GLOBAL DELEGATION
     ===================================================================== */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const add = t.closest('[data-add]');
    if (add) { e.stopPropagation(); cart.add(add.dataset.add); return; }
    if (t.closest('#searchRes [data-term]')) return;
    const prod = t.closest('[data-product]');
    if (prod && !t.closest('#productBody .pd__act')) { openProduct(prod.dataset.product); return; }
    const op = t.closest('[data-open]');
    if (op) { op.dataset.open === 'cart' ? openCart() : openSearch(); return; }
    const term = t.closest('#findChips [data-term]');
    if (term) { openSearch(term.dataset.term); return; }
    const cp = t.closest('[data-copy]'); if (cp) { copy(cp.dataset.copy); return; }
    const tst = t.closest('[data-toast]'); if (tst) toast(tst.dataset.toast);
    const reg = t.closest('[data-reg]'); if (reg) { closeLayer(true); setFilter({ reg: reg.dataset.reg, cat: null, q: '' }); return; }
    const sel = t.closest('[data-seller]'); if (sel) { setFilter({ seller: sel.dataset.seller, cat: null, reg: null, q: '' }); return; }
    const occ = t.closest('[data-occasion]'); if (occ) { setFilter({ occasion: occ.dataset.occasion, cat: null, reg: null, q: '' }); return; }
    if (t.closest('[data-clear]')) { setFilter({ cat: null, reg: null, q: '' }, false); return; }
    const cl = t.closest('[data-close]');
    if (cl) { const go = cl.dataset.goto; closeLayer(!!go); if (go) $(go).scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' }); }
  });

  /* ---------------- reveal on scroll ---------------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

  applyA11y(); updateCount(); onScroll();
})();
