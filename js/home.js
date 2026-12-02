/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — home.js (หน้าแรก)
   ===================================================================== */
(function () {
  'use strict';
  const O = window.Outlet;
  const { D, P, byId, $, $$, fmt, esc, sale, card, shortSeller, regKeys, shopURL } = O;

  /* =====================================================================
     1. HERO — ภาพ หัวข้อ จังหวัด และคำอธิบาย เปลี่ยนตามสินค้า (อัตโนมัติทุก 6 วินาที)
     ===================================================================== */
  const hero = $('#top');
  const HERO_MS = 6000;
  let hi = 0, heroTimer;
  $('#heroMedia').innerHTML = D.slides.map((s, i) => `<img src="${s.img}" alt="" class="${i === 0 ? 'on' : ''}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join('');
  $('#heroBars').innerHTML = D.slides.map((s, i) => `<button role="tab" class="gdot" data-slide="${i}" aria-label="สไลด์ ${i + 1}: ${esc(byId(s.pid).name)}"><i></i></button>`).join('');
  function heroRender(first) {
    const s = D.slides[hi];
    $$('#heroMedia img').forEach((im, i) => im.classList.toggle('on', i === hi));
    $$('#heroBars .gdot').forEach((b, i) => { b.classList.toggle('on', i === hi); b.setAttribute('aria-selected', i === hi); });
    const set = () => {
      $('#heroLoc').textContent = s.loc; $('#heroTitle').innerHTML = s.title; $('#heroText').textContent = s.text;
      $('#heroShop').dataset.product = s.pid; $('#heroShop').setAttribute('aria-label', `ดูเพิ่มเติม: ${byId(s.pid).name}`);
      hero.classList.remove('swap');
    };
    if (first || O.reduceMotion()) set(); else { hero.classList.add('swap'); setTimeout(set, 380); }
  }
  function heroPlay() {
    clearInterval(heroTimer);
    const d = $('#heroBars .gdot.on'); if (d) { d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
    if (!O.reduceMotion()) heroTimer = setInterval(() => { if (!hero.classList.contains('paused')) { hi = (hi + 1) % D.slides.length; heroRender(); } }, HERO_MS);
  }
  function heroGo(n) { hi = (n + D.slides.length) % D.slides.length; heroRender(); heroPlay(); }
  $('#heroBars').addEventListener('click', (e) => { const b = e.target.closest('[data-slide]'); if (b) heroGo(+b.dataset.slide); });
  hero.addEventListener('mouseenter', () => hero.classList.add('paused'));
  hero.addEventListener('mouseleave', () => { hero.classList.remove('paused'); heroPlay(); });
  document.addEventListener('visibilitychange', () => hero.classList.toggle('paused', document.hidden));
  document.addEventListener('outlet:layer', (e) => hero.classList.toggle('paused', e.detail));
  document.addEventListener('outlet:a11y', heroPlay);
  O.hydrateIcons(hero);
  heroRender(true); heroPlay();

  /* =====================================================================
     2–3. PROMISE stats & maker strip
     ===================================================================== */
  $('#statCount').textContent = P.length;
  $('#statProv').textContent = new Set(P.map((p) => p.prov)).size;

  /* =====================================================================
     3. ของดีทำมือ — expanding gallery (ชี้/โฟกัสแล้วภาพขยายออก)
     ===================================================================== */
  (function world() {
    const row = $('#worldRow');
    const START = Math.floor(D.world.length / 2);
    row.innerHTML = D.world.map((w, i) => `<a class="world__it ${i === START ? 'on' : ''}" role="listitem" href="${w.href}" data-i="${i}" aria-label="${esc(w.label)} · ${esc(w.sub)}">
      <img src="${w.img}" alt="" loading="lazy"><span class="world__cap">
        <span class="world__loc"><svg viewBox="0 0 20 26" width="20" height="26" aria-hidden="true"><path d="M10 0C4.5 0 0 4.4 0 9.9c0 7.3 9 15.4 9.4 15.8.3.3.9.3 1.2 0 .4-.4 9.4-8.5 9.4-15.8C20 4.4 15.5 0 10 0zm0 14.2a4.3 4.3 0 1 1 0-8.6 4.3 4.3 0 0 1 0 8.6z" fill="#fff"/></svg>${esc(w.sub.replace(/^จ\./, 'จ.'))}</span>
        <b class="world__name">${esc(w.label)}</b>
        <span class="world__btn">ดูเพิ่มเติม${O.arrow('ne')}</span></span></a>`).join('');
    const items = $$('.world__it', row);
    const activate = (el) => items.forEach((x) => x.classList.toggle('on', x === el));
    items.forEach((el) => {
      el.addEventListener('mouseenter', () => activate(el));
      el.addEventListener('focus', () => activate(el));
      /* จอสัมผัส: แตะครั้งแรกขยายภาพ แตะครั้งที่สองไปหน้าสินค้า */
      el.addEventListener('click', (e) => { if (!el.classList.contains('on') && matchMedia('(hover: none)').matches) { e.preventDefault(); activate(el); } });
    });
  })();

  /* =====================================================================
     3.5 REGION SHOP — scroll-driven horizontal gallery
     เดสก์ท็อป: เลื่อนหน้าลง การ์ดเลื่อนไปทางขวา (section ถูกปักไว้ระหว่างเลื่อน)
     แท็บเล็ต/มือถือ หรือเปิด "ลดการเคลื่อนไหว": ปัดการ์ดแนวนอนตามปกติ
     ===================================================================== */
  (function regionShop() {
    const sec = $('#regionshop'), track = $('#rsTrack'), vp = $('#rsViewport'), bar = $('#rsBar'), idx = $('#rsIdx');
    const provCount = (k) => new Set(P.filter((p) => p.reg === k).map((p) => p.prov)).size;
    track.innerHTML = D.regionShop.map((r, i) => {
      const R = D.regions[r.key];
      const fallback = byId(R.hero).img;
      return `<a class="rs__card" href="${shopURL({ reg: r.key })}" data-i="${i}">
        <img src="${r.img}" alt="${esc(R.name)}: ${esc(r.title)}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}'">
        <span class="rs__body">
          <span class="rs__lbl">${O.regIcon(r.key, 18, 'ri--lg')}${r.num} · ${R.name}</span>
          <b class="rs__t">${esc(r.title)}</b>
          <span class="rs__d">${esc(r.text)}</span>
          <span class="rs__meta">${P.filter((p) => p.reg === r.key).length} รายการ · ${provCount(r.key)} จังหวัด <em>ช้อป${R.short} ${O.arrow('ne', 'arw-ico--sm')}</em></span>
        </span></a>`;
    }).join('');

    const cards = $$('.rs__card', track);
    const total = cards.length;
    let pinned = false, overflow = 0;
    const pinMode = () => matchMedia('(min-width: 961px)').matches && !O.reduceMotion();

    function layout() {
      pinned = pinMode();
      sec.classList.toggle('rs--pin', pinned);
      track.style.transform = '';
      if (pinned) {
        overflow = Math.max(0, track.scrollWidth - vp.clientWidth);
        sec.style.height = `${innerHeight + overflow}px`;
      } else {
        sec.style.height = '';
      }
      update();
    }
    function progress() {
      if (pinned) {
        const top = sec.getBoundingClientRect().top;
        return overflow ? Math.min(1, Math.max(0, -top / overflow)) : 0;
      }
      const max = vp.scrollWidth - vp.clientWidth;
      return max > 0 ? vp.scrollLeft / max : 0;
    }
    let raf = 0;
    function update() {
      raf = 0;
      const p = progress();
      if (pinned) track.style.transform = `translate3d(${-p * overflow}px,0,0)`;
      bar.style.transform = `scaleX(${Math.max(0.06, p)})`;
      const n = Math.min(total, Math.round(p * (total - 1)) + 1);
      idx.textContent = `${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', req, { passive: true });
    vp.addEventListener('scroll', req, { passive: true });
    addEventListener('resize', layout);
    document.addEventListener('outlet:a11y', layout);
    window.addEventListener('load', layout);

    function step(dir) {
      const w = cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 20);
      if (pinned) {
        const top = sec.getBoundingClientRect().top + scrollY;
        const cur = Math.min(overflow, Math.max(0, scrollY - top));
        scrollTo({ top: top + Math.min(overflow, Math.max(0, cur + dir * w)), behavior: O.smooth() });
      } else vp.scrollBy({ left: dir * w, behavior: O.smooth() });
    }
    $$('[data-rs]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.rs)));

    /* ลากเมาส์เลื่อนได้ในโหมดไม่ปักหมุด */
    let dx = null, sl = 0, moved = false;
    vp.addEventListener('pointerdown', (e) => { if (pinned || e.pointerType !== 'mouse') return; dx = e.clientX; sl = vp.scrollLeft; moved = false; });
    addEventListener('pointermove', (e) => { if (dx === null) return; const d = e.clientX - dx; if (Math.abs(d) > 4) moved = true; vp.scrollLeft = sl - d; });
    addEventListener('pointerup', () => { dx = null; });
    vp.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    layout();
  })();

  /* =====================================================================
     4. COLLECTION CAROUSEL
     ===================================================================== */
  const colTabs = [['all', 'ทั้งหมด'], ...Object.entries(D.categories)];
  let colKey = 'all', colIdx = 0, colItems = [];
  $('#colTabs').innerHTML = colTabs.map(([k, v]) => `<button role="tab" data-col="${k}" aria-selected="${k === 'all'}">${v}</button>`).join('');
  function colBuild() {
    const pick = colKey === 'all' ? [2, 29, 13, 22, 8, 35, 21, 31, 28].map(byId) : P.filter((p) => p.cat === colKey).sort((a, b) => (b.price || 0) - (a.price || 0)).slice(0, 9);
    colItems = pick; colIdx = Math.min(2, pick.length - 1);
    $('#colTrack').innerHTML = pick.map((p, i) => `<div class="car__item" data-i="${i}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" draggable="false"></div>`).join('');
    $$('#colTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.col === colKey));
    $('#colAll').href = colKey === 'all' ? 'shop.html' : shopURL({ cat: colKey });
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
      <div class="price" style="white-space:nowrap">${p.price == null ? 'สอบถามราคา' : p.pmax ? `฿${fmt(p.price)}+` : `฿${fmt(sale(p))}`}</div>
      <button class="pill pill--line" data-product="${p.id}">รายละเอียด</button>${p.price == null ? '' : `<button class="pill pill--dark" data-add="${p.id}">ใส่ตะกร้า</button>`}`;
  }
  function colGo(n) { colIdx = Math.max(0, Math.min(colItems.length - 1, n)); colPos(); }
  $('#colTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-col]'); if (b) { colKey = b.dataset.col; colBuild(); } });
  $$('[data-car]').forEach((b) => b.addEventListener('click', () => colGo(colIdx + +b.dataset.car)));
  let dragX = null, dragMoved = false;
  $('#colTrack').addEventListener('click', (e) => {
    const it = e.target.closest('.car__item'); if (!it || dragMoved) return;
    const i = +it.dataset.i; if (i === colIdx) O.openProduct(colItems[i].id); else colGo(i);
  });
  $('#colTrack').addEventListener('pointerdown', (e) => { dragX = e.clientX; dragMoved = false; });
  addEventListener('pointerup', (e) => {
    if (dragX === null) return; const dx = e.clientX - dragX; dragX = null;
    if (Math.abs(dx) > 40) { dragMoved = true; colGo(colIdx + (dx < 0 ? 1 : -1)); setTimeout(() => (dragMoved = false), 50); }
  });
  addEventListener('resize', () => requestAnimationFrame(colPos));
  colBuild();

  /* =====================================================================
     5. REGIONS (annotated map)
     ===================================================================== */
  const regImg = { N: 'assets/img/hero-2.webp', E: 'assets/img/p-i28.webp', C: 'assets/img/p-i16.webp', S: 'assets/img/p-i38.webp' };
  $('#regMap').innerHTML = regKeys.map((k, i) => {
    const r = D.regions[k];
    return `<a class="regmap__cell" href="${shopURL({ reg: k })}" aria-label="ดูสินค้า${r.name}"><img src="${regImg[k]}" alt="" loading="lazy">
      <span class="regmap__num">${O.regIcon(k, 18, 'ri--lg')}${r.name}</span><span class="regmap__lbl">${r.craft}</span></a>`;
  }).join('');
  $('#regLegend').innerHTML = regKeys.map((k, i) => `<a href="${shopURL({ reg: k })}">${O.regIcon(k, 16)}${D.regions[k].name} · ${P.filter((p) => p.reg === k).length} รายการ</a>`).join('');

  /* =====================================================================
     6. DEALS
     ===================================================================== */
  $('#codeChips').innerHTML = Object.entries(D.codes).map(([k, c]) => `<button class="chip chip--code" data-copy="${k}" aria-label="คัดลอกโค้ด ${k}"><b>${k}</b> · ${c.label}</button>`).join('');
  /* card slider (ใช้ร่วมกับ section ร้านค้า): ทีละ 4 ใบ เลื่อนเองทุก 5 วินาที
     ลูกศรซ้าย–ขวาอยู่บนการ์ด · dot อยู่กึ่งกลางด้านล่าง */
  function cardSlider(box, slides, label) {
    box.innerHTML = `<div class="dsl__vp"><div class="dsl__track">${slides.map((h) => `<div class="dsl__slide">${h}</div>`).join('')}</div></div>
      <button class="arw dsl__arw dsl__arw--prev" data-dsl="-1" data-arrow="left" aria-label="${label}ก่อนหน้า"></button>
      <button class="arw dsl__arw dsl__arw--next" data-dsl="1" data-arrow="right" aria-label="${label}ถัดไป"></button>
      <div class="dsl__dots" role="tablist" aria-label="เลือกหน้า${label}"></div>`;
    const track = $('.dsl__track', box), dotsEl = $('.dsl__dots', box), n = slides.length;
    const MS = 5000; let page = 0, timer, per = 4, pages = 1;
    const perView = () => parseInt(getComputedStyle(box).getPropertyValue('--per'), 10) || 4;
    function layout() {
      per = perView(); pages = Math.max(1, Math.ceil(n / per));
      dotsEl.innerHTML = Array.from({ length: pages }, (_, i) => `<button role="tab" class="gdot dsl__dot" data-dp="${i}" aria-label="หน้า ${i + 1} จาก ${pages}"><i></i></button>`).join('');
      box.classList.toggle('dsl--single', pages < 2);
      go(Math.min(page, pages - 1), true);
    }
    function go(k, instant) {
      page = (k + pages) % pages;
      const first = Math.min(page * per, Math.max(0, n - per));   /* หน้าสุดท้ายชิดขวา ไม่เหลือช่องว่าง */
      const slide = track.children[first];
      track.style.transition = instant || O.reduceMotion() ? 'none' : '';
      track.style.transform = `translateX(${slide ? -slide.offsetLeft : 0}px)`;
      [...track.children].forEach((el, i) => { const vis = i >= first && i < first + per; el.setAttribute('aria-hidden', String(!vis)); el.querySelectorAll('a, button, [tabindex]').forEach((x) => { x.tabIndex = vis ? 0 : -1; }); });
      $$('.dsl__dot', dotsEl).forEach((d, i) => { d.classList.remove('on'); d.setAttribute('aria-selected', String(i === page)); if (i === page) { void d.offsetWidth; d.classList.add('on'); } });
      restart();
    }
    function restart() { clearTimeout(timer); if (!O.reduceMotion() && !box.classList.contains('gpaused') && pages > 1) timer = setTimeout(() => go(page + 1), MS); }
    dotsEl.addEventListener('click', (e) => { const d = e.target.closest('[data-dp]'); if (d) go(+d.dataset.dp); });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-dsl]'); if (b) { e.preventDefault(); go(page + +b.dataset.dsl); } });
    const pause = (on) => { box.classList.toggle('gpaused', on); if (on) clearTimeout(timer); else restart(); };
    box.addEventListener('mouseenter', () => pause(true)); box.addEventListener('mouseleave', () => pause(false));
    box.addEventListener('focusin', () => pause(true)); box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) pause(false); });
    let sx = null;
    box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; pause(true); }, { passive: true });
    box.addEventListener('touchend', (e) => { if (sx !== null) { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(page + (dx < 0 ? 1 : -1)); } sx = null; pause(false); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 150); });
    O.hydrateIcons(box);
    layout();
  }
  cardSlider($('#dealSlider'), P.filter((p) => p.disc && p.price != null).sort((a, b) => b.disc - a.disc).map(card), 'สินค้าลดราคา');

  /* =====================================================================
     7. GIFT — dot slider เปลี่ยนสไลด์อัตโนมัติทุก 5 วินาที
     ===================================================================== */
  (function gift() {
    const sec = $('#gift'), media = $('#giftMedia'), copy = $('#giftCopy'), dots = $('#giftDots');
    const S = D.gift, MS = 5000;
    let gi = 0, timer;
    media.innerHTML = S.map((s, i) => `<figure class="dark__fig ${i === 0 ? 'on' : ''}"><img src="${s.img}" alt="" ${i ? 'loading="lazy"' : ''}></figure>`).join('') + '<p class="dark__cap" id="giftCap"></p>';
    dots.innerHTML = S.map((s, i) => `<button role="tab" class="gdot" data-g="${i}" aria-label="สไลด์ ${i + 1}: ${esc(s.kicker)}"><i></i></button>`).join('');
    function show(n, first) {
      gi = (n + S.length) % S.length;
      const s = S[gi];
      $$('.dark__fig', media).forEach((f, i) => f.classList.toggle('on', i === gi));
      $('#giftCap').textContent = s.cap;
      $$('.gdot', dots).forEach((d, i) => { d.classList.toggle('on', i === gi); d.setAttribute('aria-selected', i === gi); });
      const set = () => {
        copy.innerHTML = `<p class="kicker kicker--gold">${s.kicker}</p><h2 class="h1 h1--light">${s.title}</h2><p class="dark__text">${s.text}</p>
          <div class="dark__ctl"><a class="pill pill--gold" href="${s.primary[1]}">${s.primary[0]}</a><button class="pill pill--ghost" data-product="${s.product[0]}">${s.product[1]}</button></div>`;
        copy.classList.remove('swap');
      };
      if (first || O.reduceMotion()) set(); else { copy.classList.add('swap'); setTimeout(set, 350); }
    }
    function play() {
      clearInterval(timer);
      sec.classList.toggle('gpaused', O.reduceMotion());
      if (!O.reduceMotion()) timer = setInterval(() => { if (!sec.classList.contains('gpaused')) show(gi + 1); }, MS);
      const d = $('.gdot.on', dots); if (d) { d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
    }
    dots.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (b) { show(+b.dataset.g); play(); } });
    sec.addEventListener('mouseenter', () => sec.classList.add('gpaused'));
    sec.addEventListener('mouseleave', () => { if (!O.reduceMotion()) { sec.classList.remove('gpaused'); play(); } });
    sec.addEventListener('focusin', () => sec.classList.add('gpaused'));
    document.addEventListener('outlet:a11y', play);
    show(0, true); play();
  })();

  /* =====================================================================
     8. MAKERS
     ===================================================================== */
  const sellers = [...new Set(P.map((p) => p.seller))];
  const makerList = sellers.map((s) => ({ s, items: P.filter((p) => p.seller === s) }))
    .sort((a, b) => b.items.length - a.items.length || b.items[0].sold - a.items[0].sold).slice(0, 10);
  cardSlider($('#makerSlider'), makerList.map(({ s, items }) => `<a class="maker" href="${shopURL({ seller: s })}" aria-label="ดูสินค้าของ ${esc(s)}">
    <img src="${items[0].img}" alt="" loading="lazy"><span class="maker__av">${O.regIcon(items[0].reg, 12, 'ri--sm')}${D.regions[items[0].reg].name}</span>
    <span class="maker__b"><b>${esc(shortSeller(s))}</b><span>จ.${esc(items[0].prov)} · ${items.length} สินค้า</span><span class="maker__ok">ยืนยันตัวตนแล้ว</span></span></a>`), 'ร้านค้า');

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
     10. HOME SHOP PREVIEW (ดูทั้งหมด → shop.html)
     ===================================================================== */
  let homeCat = null;
  $('#catChips').innerHTML = `<button class="chip" data-hcat="">ทุกหมวด</button>` + Object.entries(D.categories).map(([k, v]) => `<button class="chip" data-hcat="${k}">${v}</button>`).join('');
  function homeShop() {
    const L = P.filter((p) => !homeCat || p.cat === homeCat).sort((a, b) => b.sold - a.sold);
    $('#shopGrid').innerHTML = L.slice(0, 10).map(card).join('');
    $$('[data-hcat]').forEach((b) => b.classList.toggle('on', (b.dataset.hcat || null) === homeCat));
    const a = $('#shopAll');
    a.href = homeCat ? shopURL({ cat: homeCat }) : 'shop.html';
    a.setAttribute('aria-label', `ดูเพิ่มเติม: ทั้งหมด ${L.length} รายการ`);
  }
  $('#catChips').addEventListener('click', (e) => { const b = e.target.closest('[data-hcat]'); if (b) { homeCat = b.dataset.hcat || null; homeShop(); } });
  homeShop();

  /* =====================================================================
     11–12. FIND chips & OCCASIONS, FAQ
     ===================================================================== */
  /* =====================================================================
     11. FIND — ภาพกระจายออกจากกลางเมื่อเลื่อนลงมา
     ===================================================================== */
  (function scatter() {
    const stage = $('#findStage'), box = $('#findScatter');
    /* [id สินค้า, x%, y% จากกึ่งกลาง, องศา, ขนาด] */
    const PTS = [[2, -43, -30, -8, 1.1], [29, -37, 10, 6, .95], [22, -45, 40, -4, .8], [31, -22, -44, 6, .7], [8, -21, 43, -7, .85],
      [13, 43, -28, 7, 1.05], [35, 37, 8, -6, .9], [21, 45, 38, 5, .85], [24, 23, -44, -5, .7], [25, 22, 44, 8, .8], [40, -31, -14, 10, .6], [44, 32, -10, -9, .6]];
    box.innerHTML = PTS.map(([id, , , , s], i) => `<button class="sc sc--${i}" data-product="${id}" tabindex="-1" style="--s:${s}" aria-label="${esc(byId(id).name)}"><img src="${byId(id).img}" alt="" loading="lazy"></button>`).join('');
    const els = $$('.sc', box);
    let raf = 0;
    function update() {
      raf = 0;
      const r = stage.getBoundingClientRect(), vh = innerHeight;
      const mobile = matchMedia('(max-width: 640px)').matches;
      let p = (vh - r.top) / (vh * 0.85);
      if (O.reduceMotion()) p = 1;
      p = Math.min(1, Math.max(0, p));
      const e = 1 - Math.pow(1 - p, 3);
      els.forEach((el, i) => {
        const [, x, y, rot] = PTS[i];
        const fx = (x / 100) * r.width * (mobile ? 0.98 : 1), fy = (y / 100) * r.height * (mobile ? 1.02 : 1);
        el.style.transform = `translate(-50%,-50%) translate(${fx * e}px, ${fy * e}px) rotate(${rot * e}deg) scale(${0.45 + 0.55 * e})`;
        el.style.opacity = Math.min(1, e * 1.6);
      });
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    document.addEventListener('outlet:a11y', req);
    update();
  })();

  $('#findChips').innerHTML = D.popular.slice(0, 7).map((t) => `<button class="chip chip--static" data-open="search" data-term="${esc(t)}">${esc(t)}</button>`).join('');
  $('#mosaic').innerHTML = D.occasions.map((o) => {
    const ph = byId(o.ids[0]);
    return `<a class="tile ${o.size ? 'tile--' + o.size : ''}" href="${shopURL({ occasion: o.key })}">
      <span class="tile__bg" style="background-image:url(${ph.img})"></span><img class="tile__ph" src="${ph.img}" alt="" loading="lazy">
      <span class="tile__b"><span class="tile__lbl">${o.ids.length} ชิ้นงาน</span><b>${o.title}</b><span>${o.text}</span></span></a>`;
  }).join('');
  $('#faqList').innerHTML = D.faq.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join('');
})();
