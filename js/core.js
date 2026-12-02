/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — core.js
   ส่วนที่ใช้ร่วมกันทุกหน้า: header + เมนู, footer, ตะกร้า, รายละเอียดสินค้า,
   ชำระเงิน, ค้นหา, ช่วยการเข้าถึง, toast
   หน้าเฉพาะ: js/home.js (หน้าแรก), js/shop.js (สินค้าทั้งหมด)
   ===================================================================== */
(function () {
  'use strict';

  const D = window.OUTLET_DATA;
  const P = D.products;
  const PAGE = document.body.dataset.page || 'home';
  const byId = (id) => P.find((p) => p.id === +id);

  /* ---------------- helpers ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = (n) => Number(n).toLocaleString('th-TH');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sale = (p) => (p.price == null ? 0 : p.disc ? Math.round((p.price * (100 - p.disc)) / 100) : p.price);
  const hasPrice = (p) => p.price != null;
  const unitTxt = (p) => (p.unit ? `<small class="unit">/${esc(p.unit)}</small>` : '');
  const reduceMotion = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = () => (reduceMotion() ? 'auto' : 'smooth');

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
  const regKeys = ['N', 'E', 'C', 'S'];

  /* ไอคอนลูกศร (assets/icons/arrow-1.svg) — dir: ne | right | left | down */
  const ARW = 'M25 21.832c0 .464-.376.84-.84.84a.84.84 0 0 1-.84-.84v-7.965L12.434 24.754a.84.84 0 0 1-1.188-1.188l10.887-10.887h-8.782a.84.84 0 0 1 0-1.679H25v10.832z';
  const arrow = (dir = 'ne', cls = '') => `<svg class="arw-ico arw-ico--${dir} ${cls}" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" focusable="false"><circle cx="18" cy="18" r="18" class="arw-ico__bg"/><path d="${ARW}" class="arw-ico__fg"/></svg>`;
  /* ปุ่ม "ดูเพิ่มเติม" (assets/icons/showmore-1.svg) */
  const SHOWMORE = '<img src="assets/icons/showmore-1.svg" alt="" width="152" height="38" class="more__img">';
  function hydrateIcons(root = document) {
    $$('[data-arrow]', root).forEach((el) => { el.innerHTML = arrow(el.dataset.arrow); });
    $$('[data-more]', root).forEach((el) => { el.classList.add('more'); el.innerHTML = SHOWMORE; el.setAttribute('aria-label', el.dataset.more || 'ดูเพิ่มเติม'); });
  }
  const countBy = (fn) => P.filter(fn).length;

  /* ลิงก์ไปหน้าสินค้าทั้งหมดพร้อมตัวกรอง */
  const shopURL = (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '') q.set(k, v); });
    const s = q.toString();
    return 'shop.html' + (s ? '?' + s : '');
  };

  function priceHTML(p) {
    if (!hasPrice(p)) return '<span class="price price--ask">สอบถามราคา</span>';
    if (p.pmax) return `<span class="price">฿${fmt(p.price)}–${fmt(p.pmax)}</span>${unitTxt(p)}`;
    if (p.disc) return `<span class="price">฿${fmt(sale(p))}</span><s class="was">฿${fmt(p.price)}</s><span class="off">−${p.disc}%</span>`;
    return `<span class="price">฿${fmt(p.price)}</span>${unitTxt(p)}`;
  }

  /* การ์ดสินค้าแบบ Shopify: ป้ายส่วนลด · ชื่อร้าน · ชื่อสินค้า · กล่องรีวิวดาว · ราคาเด่น */
  const STAR = '<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" fill="currentColor"/></svg>';
  function stars(r) {
    const pct = Math.max(0, Math.min(100, (r / 5) * 100));
    return `<span class="stars" aria-hidden="true"><span class="stars__bg">${STAR.repeat(5)}</span><span class="stars__fg" style="width:${pct}%">${STAR.repeat(5)}</span></span>`;
  }
  const reviews = (p) => Math.max(1, Math.round(p.sold / 3));
  function rateHTML(p) {
    return `<span class="rate"><span class="rate__box">${stars(p.rating)}<b>${p.rating.toFixed(1)}</b></span><span class="rate__n">(${fmt(reviews(p))} รีวิว)</span><span class="rate__sold">ขายแล้ว ${fmt(p.sold)}</span></span>`;
  }
  function cardPrice(p) {
    if (!hasPrice(p)) return '<span class="cp"><span class="cp__now cp__now--ask">สอบถามราคา</span></span>';
    if (p.pmax) return `<span class="cp"><small class="cp__from">เริ่มต้น</small><span class="cp__now">฿${fmt(p.price)}</span><span class="cp__to">– ฿${fmt(p.pmax)}${p.unit ? ' /' + esc(p.unit) : ''}</span></span>`;
    if (p.disc) return `<span class="cp cp--sale"><span class="cp__now">฿${fmt(sale(p))}</span><s class="cp__was">฿${fmt(p.price)}</s><span class="cp__save">ประหยัด ฿${fmt(p.price - sale(p))}</span></span>`;
    return `<span class="cp"><span class="cp__now">฿${fmt(p.price)}</span>${p.unit ? `<span class="cp__to">/${esc(p.unit)}</span>` : ''}</span>`;
  }
  function card(p) {
    const badge = p.disc && hasPrice(p) ? `<span class="pc__badge pc__badge--sale">−${p.disc}%</span>`
      : p.isNew ? '<span class="pc__badge pc__badge--new">ใหม่</span>'
      : p.sold > 120 ? '<span class="pc__badge pc__badge--best">ขายดี</span>' : '';
    const label = `${p.name} ${hasPrice(p) ? `ราคา ${fmt(sale(p))} บาท${p.disc ? ` ลด ${p.disc}% จาก ${fmt(p.price)} บาท` : ''}` : 'สอบถามราคา'} คะแนน ${p.rating} จาก 5`;
    return `<article class="card pc" data-product="${p.id}" tabindex="0" aria-label="${esc(label)}">
      <div class="card__img"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy">${badge}
        ${hasPrice(p) ? `<button class="card__add" data-add="${p.id}" aria-label="ใส่ตะกร้า ${esc(p.name)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5v14M5 12h14"/></svg><span>ใส่ตะกร้า</span></button>` : ''}</div>
      <div class="card__meta">
        <span class="pc__vendor">${esc(shortSeller(p.seller))} · จ.${esc(p.prov)}</span>
        <span class="card__name">${esc(p.name)}</span>
        ${rateHTML(p)}
        <span class="card__price">${cardPrice(p)}</span></div></article>`;
  }

  /* =====================================================================
     CHROME: header / footer / overlays
     ===================================================================== */
  const I = {
    search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    a11y: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5m0 0l-3.5 6M12 15l3.5 6"/></svg>',
    user: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h16M4 16h16"/></svg>',
    car: '<svg viewBox="0 0 12 8" width="10" height="8" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 1.5l5 5 5-5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  I.bell = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';
  I.grid = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.6"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.6"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.6"/></svg>';
  /* แผนผังเว็บไซต์ (Sitemap) — ลิงก์ทุกหน้าและทุก section */
  function sitemapHTML() {
    const home = PAGE === 'home' ? '' : 'index.html';
    const SI = {
      'หน้าแรก': '<path d="M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
      'สินค้า': '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
      'ช้อปตามภาค': '<path d="M12 21.5s7-6.8 7-12a7 7 0 0 0-14 0c0 5.2 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.6"/>',
      'บัญชีของฉัน': '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.3-4 4.2-6 7.5-6s6.2 2 7.5 6"/>',
      'สำหรับผู้ขาย': '<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16v1.6a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0zM5.5 13v7.5h13V13"/>',
      'ช่วยเหลือ': '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6M12 16.6v.1"/>'
    };
    const col = (t, links) => `<div class="smap__col"><h4><span class="smap__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">${SI[t] || ''}</svg></span>${t}</h4><ul>${links.map(([n, h, extra = '']) => `<li><a href="${h}" ${extra}>${n}</a></li>`).join('')}</ul></div>`;
    return `<div class="smap__wrap"><figure class="smap__media"><img src="assets/img/sitemap.webp" alt="" loading="lazy">
        <figcaption><b>แผนผังเว็บไซต์</b><span>ทุกหน้าของ Outlet กองทุนผู้สูงอายุ ในที่เดียว</span></figcaption></figure>
      <div class="smap__main"><div class="smap__head"><b>แผนผังเว็บไซต์</b><small>เลือกหน้าที่ต้องการไปได้เลย</small></div>
      <div class="smap__grid">
${col('หน้าแรก', [['หน้าแรก', home || '#top'], ['เลือกชมตามหมวด', home + '#collection'], ['ช้อปตามภูมิภาค', home + '#regionshop'], ['ของดีทำมือ', home + '#promise'], ['สี่ภาค', home + '#regions'], ['โปรโมชัน / โค้ดส่วนลด', home + '#deals'], ['ของขวัญ', home + '#gift'], ['ร้านค้าแนะนำ', home + '#makers'], ['ส่องลายผ้า', home + '#detail'], ['สินค้ายอดนิยม', home + '#shop'], ['ไม่รู้ชื่อ ก็หาเจอ', home + '#find'], ['เลือกตามโอกาส', home + '#occasions'], ['คำถามที่พบบ่อย', home + '#faq']])}
${col('สินค้า', [['สินค้าทั้งหมด', 'shop.html'], ...Object.entries(D.categories).map(([k, v]) => [v, shopURL({ cat: k })]), ['สินค้าใหม่', shopURL({ new: 1, sort: 'new' })], ['สินค้าขายดี', shopURL({ sort: 'pop' })], ['สินค้าลดราคา', shopURL({ sale: 1 })], ['ร้านค้าทั้งหมด', shopURL({ view: 'shops' })]])}
      <div class="smap__stack">${col('ช้อปตามภาค', regKeys.map((k) => [regIcon(k, 13, 'ri--sm') + D.regions[k].name, shopURL({ reg: k })]))}${col('สำหรับผู้ขาย', [['สมัครเป็นผู้ขาย', 'seller-register.html'], ['เข้าสู่ระบบผู้ขาย', 'login.html?role=seller'], ['หลังร้านผู้ขาย', 'seller.html'], ['ระบบเจ้าหน้าที่กองทุน', 'admin.html']])}</div>
      <div class="smap__stack">${col('บัญชีของฉัน', [['เข้าสู่ระบบ', 'login.html'], ['สมัครสมาชิก', 'login.html?mode=register'], ['คำสั่งซื้อของฉัน', 'orders.html'], ['ตะกร้าสินค้า', '#', 'data-open="cart"'], ['แชทกับผู้ขาย', '#', 'data-smap-chat'], ['ค้นหาสินค้า', '#', 'data-open="search"']])}${col('ช่วยเหลือ', [['วิธีสั่งซื้อ', home + '#faq'], ['การชำระเงิน', home + '#faq'], ['การคืนเงิน', home + '#faq'], ['โทร 02-354-6100', 'tel:023546100']])}</div>
      </div></div></div>`;
  }
  /* ไอคอนประจำภาค (วาดใหม่ ใช้ได้ไม่ติดลิขสิทธิ์) — เปลี่ยนเป็นไฟล์ของตัวเองได้ที่ D.regions[k].iconImg */
  const REGI = {
    N: '<path d="M12 2.5v2"/><path d="M8.5 4.5h7l-1 2.5h-5z"/><path d="M7.5 7h9l-1.6 7.5H9.1z"/><path d="M9.6 10.5h4.8"/><path d="M9.1 14.5l1 3h3.8l1-3"/><path d="M10.7 17.5v3M12 17.5v4M13.3 17.5v3"/>',
    E: '<path d="M8.5 3.5h7v3h-7z"/><path d="M7 6.5h10l-1 9.5H8z"/><path d="M7.4 9.5h9.2M7.7 12.7h8.6"/><path d="M9.3 16l-1.3 4.5M14.7 16l1.3 4.5M12 16v4.5"/>',
    C: '<path d="M12 2.5l1 3.5h-2z"/><path d="M10.6 6h2.8l.9 3.5h-4.6z"/><path d="M9 9.5h6l1.1 4H7.9z"/><path d="M6 13.5h12v3H6z"/><path d="M4 20.5h16M7.5 16.5v4M16.5 16.5v4M12 16.5v4"/>',
    S: '<path d="M12 3v10.5"/><path d="M12 4.2l6 8.3h-6"/><path d="M12 6l-4.2 6.5H12"/><path d="M3 13.5h18l-2.2 3.8H5.2z"/><path d="M2.5 20.5c1.6 0 1.9-1.3 3.4-1.3s1.8 1.3 3.4 1.3 1.9-1.3 3.4-1.3 1.8 1.3 3.4 1.3 1.9-1.3 3.4-1.3"/>'
  };
  function regIcon(k, size = 18, cls = '') {
    const r = D.regions[k] || {};
    const inner = r.iconImg ? `<img src="${r.iconImg}" alt="" width="${size}" height="${size}">`
      : `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${REGI[k] || ''}</svg>`;
    return `<i class="ri ${cls}" style="--rc:${r.color || 'var(--maroon-700)'}" aria-hidden="true">${inner}</i>`;
  }
  const catImg = { craft: 'assets/img/p-i2.webp', fab: 'assets/img/p-i29.webp', food: 'assets/img/p-i7.webp', herb: 'assets/img/p-i20.webp' };

  const user = () => store.get('user', null);
  function userHTML() {
    const u = user();
    if (!u) return `<a class="ibtn nav__user" href="login.html" aria-label="เข้าสู่ระบบ หรือลงทะเบียน">${I.user}</a>`;
    return `<div class="dd dd--right nav__user"><button class="dd__btn acct" aria-expanded="false" aria-haspopup="true" aria-label="บัญชีของ ${esc(u.name)}"><span class="acct__av">${esc(u.name.trim()[0] || 'ค')}</span></button>
      <div class="dd__panel acct__panel"><p class="acct__hi">สวัสดี คุณ${esc(u.name)}</p><p class="acct__role">${u.role === 'seller' ? 'บัญชีผู้ขาย' : 'บัญชีผู้ซื้อ'}</p>
        ${u.role === 'seller' ? '<a href="seller.html">หลังร้านของฉัน</a>' : ''}<a href="orders.html">คำสั่งซื้อของฉัน</a><a href="#" data-open="cart">ตะกร้าสินค้า</a><button data-logout>ออกจากระบบ</button></div></div>`;
  }
  function headerHTML() {
    const home = PAGE === 'home' ? '' : 'index.html';
    const megaCats = Object.entries(D.categories).map(([k, v]) => `<a class="mm__cat" href="${shopURL({ cat: k })}"><img src="${catImg[k]}" alt="" loading="lazy"><span><b>${v}</b><small>${countBy((p) => p.cat === k)} รายการ</small></span></a>`).join('');
    const megaRegs = regKeys.map((k) => `<a class="mm__reg" href="${shopURL({ reg: k })}">${regIcon(k, 20, 'ri--lg')}<span><b>${D.regions[k].name}</b><small>${D.regions[k].craft}</small></span><em>${countBy((p) => p.reg === k)}</em></a>`).join('');
    return `
    <div class="util"><div class="util__in">
      <span class="util__note">ส่งฟรีเมื่อซื้อครบ ฿500 · ใช้โค้ด NEWYEAR50 ลด ฿50 ถึง 31 ธ.ค.</span>
      <nav class="util__links" aria-label="ลิงก์สำหรับผู้ขายและความช่วยเหลือ">
        <a href="seller-register.html">สมัครเป็นผู้ขาย</a><a href="login.html?role=seller">เข้าสู่ระบบผู้ขาย</a><a href="admin.html">สำหรับเจ้าหน้าที่</a><a href="${home}#faq">ศูนย์ช่วยเหลือ</a><a href="tel:023546100">02-354-6100</a>
      </nav></div></div>
    <div class="nav__in">
      <a class="brand" href="${PAGE === 'home' ? '#top' : 'index.html'}" aria-label="กองทุนผู้สูงอายุ Outlet หน้าแรก">
        <img class="brand__logo brand__logo--light" src="assets/img/logo-light.svg" alt="กองทุนผู้สูงอายุ" width="217" height="75">
        <img class="brand__logo brand__logo--dark" src="assets/img/logo.svg" alt="" aria-hidden="true" width="217" height="75">
      </a>
      <nav class="nav__links" aria-label="เมนูหลัก">
        <div class="dd"><button class="dd__btn" aria-expanded="false" aria-haspopup="true">หมวดสินค้า ${I.car}</button>
          <div class="dd__panel mm"><div class="mm__grid">${megaCats}</div><a class="mm__all" href="shop.html">ดูสินค้าทั้งหมด ${P.length} รายการ ${arrow('right', 'arw-ico--sm')}</a></div></div>
        <div class="dd"><button class="dd__btn" aria-expanded="false" aria-haspopup="true">ช้อปตามภาค ${I.car}</button>
          <div class="dd__panel mm mm--reg">${megaRegs}<a class="mm__all" href="${home}#regionshop">เรื่องเล่าจากสี่ภาค ${arrow('right', 'arw-ico--sm')}</a></div></div>
        <a href="${shopURL({ new: 1, sort: 'new' })}" data-nav="new">สินค้าใหม่</a>
        <a href="${shopURL({ sort: 'pop' })}" data-nav="best">ขายดี</a>
        <a href="${shopURL({ sale: 1 })}" data-nav="sale">โปรโมชัน</a>
        <a href="${shopURL({ view: 'shops' })}" data-nav="shops">ร้านค้า</a>
      </nav>
      <div class="nav__act">
        <button class="ibtn" data-open="search" aria-label="ค้นหาสินค้า">${I.search}</button>
        <div class="dd dd--right nav__bell"><button class="dd__btn ibtn bell" aria-expanded="false" aria-haspopup="true" aria-label="การแจ้งเตือน">${I.bell}<i class="bell__n" id="bellN" hidden>0</i></button>
          <div class="dd__panel np" id="notifPanel"></div></div>
        ${userHTML()}
        <button class="pill pill--cart" data-open="cart" aria-label="ตะกร้าสินค้า">${I.bag}<span class="pill__lbl">ตะกร้า</span><i class="cnt" id="cartCount">0</i></button>
        <div class="dd dd--right nav__smap"><button class="dd__btn ibtn smap__btn" aria-expanded="false" aria-haspopup="true" aria-label="แผนผังเว็บไซต์ (Sitemap)" title="แผนผังเว็บไซต์">${I.grid}</button>
          <div class="dd__panel smap">${sitemapHTML()}</div></div>
        <button class="ibtn nav__menu" id="menuBtn" aria-label="เปิดเมนู" aria-expanded="false" aria-controls="menuSheet">${I.menu}</button>
      </div>
    </div>
    <div class="sheet" id="menuSheet" hidden>
      <p class="sheet__h">หมวดสินค้า</p>
      <div class="sheet__grid">${Object.entries(D.categories).map(([k, v]) => `<a href="${shopURL({ cat: k })}">${v}</a>`).join('')}</div>
      <p class="sheet__h">ช้อปตามภาค</p>
      <div class="sheet__grid">${regKeys.map((k) => `<a href="${shopURL({ reg: k })}">${regIcon(k, 14, 'ri--sm')}${D.regions[k].name}</a>`).join('')}</div>
      <div class="sheet__main">
        <a href="shop.html">สินค้าทั้งหมด</a><a href="${shopURL({ new: 1, sort: 'new' })}">สินค้าใหม่</a><a href="${shopURL({ sort: 'pop' })}">สินค้าขายดี</a><a href="${shopURL({ sale: 1 })}">โปรโมชัน</a><a href="${shopURL({ view: 'shops' })}">ร้านค้า</a>
      </div>
      <div class="sheet__sub"><a href="seller-register.html">สมัครเป็นผู้ขาย</a><a href="login.html">เข้าสู่ระบบ / สมัครสมาชิก</a><a href="orders.html">คำสั่งซื้อของฉัน</a><a href="login.html?role=seller">เข้าสู่ระบบผู้ขาย</a><a href="${home}#faq">ศูนย์ช่วยเหลือ</a><a href="tel:023546100">โทร 02-354-6100</a></div>
    </div>`;
  }

  /* Footer ตาม Figma: พื้นแดงเลือดหมูทรงโดม + ลายไทยจาง ๆ · โลโก้อยู่กลาง ตามด้วยข้อมูลที่เหลือ */
  function footerHTML() {
    const home = PAGE === 'home' ? '' : 'index.html';
    return `<div class="foot__pat" aria-hidden="true"></div>
    <div class="foot__in">
      <div class="foot__brand">
        <a href="${PAGE === 'home' ? '#top' : 'index.html'}" aria-label="กลับหน้าแรก"><img class="foot__logo" src="assets/img/logo-light.svg" alt="กองทุนผู้สูงอายุ Outlet store" width="217" height="75"></a>
        <p>ช่องทางจำหน่ายสินค้าและบริการของผู้สูงอายุ ลูกหนี้กองทุน และชมรม/องค์กรที่ได้รับการสนับสนุนจากกองทุนผู้สูงอายุ</p>
      </div>
      <nav class="foot__cols" aria-label="ลิงก์ส่วนท้าย">
        <div><h4>ช้อป</h4><ul><li><a href="shop.html">สินค้าทั้งหมด</a></li>${Object.entries(D.categories).map(([k, v]) => `<li><a href="${shopURL({ cat: k })}">${v}</a></li>`).join('')}<li><a href="${shopURL({ sale: 1 })}">โปรโมชัน</a></li></ul></div>
        <div><h4>ช้อปตามภาค</h4><ul>${regKeys.map((k) => `<li><a href="${shopURL({ reg: k })}">${D.regions[k].name}</a></li>`).join('')}<li><a href="${shopURL({ view: 'shops' })}">ร้านค้าทั้งหมด</a></li></ul></div>
        <div><h4>ช่วยเหลือ</h4><ul><li><a href="orders.html">คำสั่งซื้อของฉัน</a></li><li><a href="${home}#faq">วิธีสั่งซื้อ</a></li><li><a href="${home}#faq">การชำระเงิน</a></li><li><a href="${home}#faq">การคืนเงิน</a></li><li><a href="seller-register.html">สมัครเป็นผู้ขาย</a></li></ul></div>
        <div class="foot__contact"><h4>ติดต่อ</h4>
          <p>กองบริหารกองทุนผู้สูงอายุ<br>255 อาคารพิชเยนทรโยธิน ถนนราชวิถี แขวงทุ่งพญาไท เขตราชเทวี กรุงเทพฯ 10400</p>
          <p><a href="tel:023546100">โทร 02-354-6100 ถึง 6106</a><br><a href="mailto:olderfund@dop.mail.go.th">olderfund@dop.mail.go.th</a><br>จันทร์–ศุกร์ 08.30–16.30 น.</p></div>
      </nav>
    </div>
    <div class="foot__bot">© กองทุนผู้สูงอายุ กรมกิจการผู้สูงอายุ กระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์</div>`;
  }

  const SQI = {
    all: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    new: '<path d="M12 3l2.2 5.3 5.8.5-4.4 3.8 1.3 5.6L12 15.3 7.1 18.2l1.3-5.6L4 8.8l5.8-.5z"/>',
    best: '<path d="M12 21c4 0 6.5-2.7 6.5-6.3 0-3.7-2.8-5.6-4-9.2-2 1.8-2.4 3.6-2.4 5-1-.9-1.7-2-2-3.5-2.3 2.2-4.6 4.8-4.6 7.7C5.5 18.3 8 21 12 21z"/>',
    sale: '<path d="M3.5 12.5l8-8h8v8l-8 8z"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    shop: '<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16v1.6a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0zM5.5 13v7.5h13V13"/>',
    order: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6M12 16.6v.1"/>'
  };
  function SQUICK() {
    const home = PAGE === 'home' ? '' : 'index.html';
    return [['all', 'สินค้าทั้งหมด', 'shop.html'], ['new', 'สินค้าใหม่', shopURL({ new: 1, sort: 'new' })], ['best', 'สินค้าขายดี', shopURL({ sort: 'pop' })],
      ['sale', 'โปรโมชัน', shopURL({ sale: 1 })], ['shop', 'ร้านค้าทั้งหมด', shopURL({ view: 'shops' })], ['order', 'คำสั่งซื้อของฉัน', 'orders.html'], ['help', 'ศูนย์ช่วยเหลือ', home + '#faq']]
      .map(([k, t, h]) => `<a href="${h}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${SQI[k]}</svg>${t}</a>`).join('');
  }
  const overlaysHTML = `
    <div class="scrim" id="scrim" hidden></div>
    <aside class="drawer" id="productDrawer" role="dialog" aria-modal="true" aria-label="รายละเอียดสินค้า" hidden>
      <button class="ibtn drawer__x" data-close aria-label="ปิด">✕</button><div class="drawer__body" id="productBody"></div></aside>
    <aside class="drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-label="ตะกร้าสินค้า" hidden>
      <div class="drawer__head"><h2 class="h3">ตะกร้าสินค้า</h2><button class="ibtn" data-close aria-label="ปิด">✕</button></div>
      <div class="drawer__body" id="cartBody"></div><div class="drawer__foot" id="cartFoot"></div></aside>
    <div class="modal" id="checkout" role="dialog" aria-modal="true" aria-label="ชำระเงิน" hidden>
      <div class="modal__box"><button class="ibtn modal__x" data-close aria-label="ปิด">✕</button><div id="checkoutBody"></div></div></div>
    <div class="search" id="searchBox" role="dialog" aria-modal="true" aria-label="ค้นหาสินค้า" hidden>
      <div class="search__box">
        <div class="search__top"><label class="search__field">${I.search}
          <input type="search" id="searchQ" placeholder="ค้นหาสินค้า ร้านค้า หรือจังหวัดที่ท่านต้องการ..." aria-label="คำค้นหา" autocomplete="off">
          <button type="button" class="search__cam" id="searchCam" aria-label="ค้นหาด้วยรูปภาพ" title="ค้นหาด้วยรูปภาพ"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg><span>ค้นหาด้วยรูป</span></button></label>
          <button class="search__x" data-close aria-label="ปิดการค้นหา"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
        <div class="search__body">
          <nav class="search__quick" aria-label="เมนูลัด"><h4>เมนูลัด</h4>${SQUICK()}</nav>
          <div id="searchRes" class="search__res" aria-live="polite"></div>
        </div>
        <input type="file" id="imgPick" accept="image/*" hidden>
      </div></div>
    <button class="a11y-fab" id="a11yFab" aria-label="ช่วยการเข้าถึง: ปรับขนาดตัวอักษร ระยะห่าง และความตัดกันของสี" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10.2"/><circle cx="12" cy="6.9" r="1.5" fill="currentColor" stroke="none"/><path d="M6.8 9.6l5.2 1.1 5.2-1.1M12 10.7v3.6m0 0l-2.6 4.4M12 14.3l2.6 4.4"/></svg>
      <span class="a11y-fab__lbl">ช่วยการเข้าถึง</span></button>
    <div class="modal" id="a11yModal" role="dialog" aria-modal="true" aria-labelledby="amTitle" hidden>
      <div class="modal__box am">
        <button class="ibtn modal__x" data-close aria-label="ปิด">✕</button>
        <div class="am__head"><span class="am__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10.2"/><circle cx="12" cy="6.9" r="1.5" fill="currentColor" stroke="none"/><path d="M6.8 9.6l5.2 1.1 5.2-1.1M12 10.7v3.6m0 0l-2.6 4.4M12 14.3l2.6 4.4"/></svg></span>
          <div><h2 class="h3" id="amTitle">ช่วยการเข้าถึง</h2><p class="am__sub">ปรับการแสดงผลให้อ่านง่ายขึ้น ระบบจำค่าไว้ให้ในครั้งถัดไป</p></div></div>
        <fieldset class="am__g"><legend>ขนาดตัวอักษร</legend><div class="am__opts">
          <button data-am="fs" data-v="0"><span class="am__big" style="font-size:20px">ก</span>ปกติ</button>
          <button data-am="fs" data-v="1"><span class="am__big" style="font-size:26px">ก</span>ใหญ่</button>
          <button data-am="fs" data-v="2"><span class="am__big" style="font-size:32px">ก</span>ใหญ่มาก</button></div></fieldset>
        <fieldset class="am__g"><legend>ระยะห่างบรรทัดและตัวอักษร</legend><div class="am__opts">
          <button data-am="sp" data-v="0"><span class="am__lines am__lines--0" aria-hidden="true"><i></i><i></i><i></i></span>ปกติ</button>
          <button data-am="sp" data-v="1"><span class="am__lines am__lines--1" aria-hidden="true"><i></i><i></i><i></i></span>กว้าง</button>
          <button data-am="sp" data-v="2"><span class="am__lines am__lines--2" aria-hidden="true"><i></i><i></i><i></i></span>กว้างมาก</button></div></fieldset>
        <fieldset class="am__g"><legend>ความตัดกันของสี</legend><div class="am__opts">
          <button data-am="contrast" data-v="normal"><span class="am__sw am__sw--normal" aria-hidden="true">Aa</span>ปกติ</button>
          <button data-am="contrast" data-v="high"><span class="am__sw am__sw--high" aria-hidden="true">Aa</span>ตัดกันสูง</button>
          <button data-am="contrast" data-v="mono"><span class="am__sw am__sw--mono" aria-hidden="true">Aa</span>ขาว–ดำ</button></div></fieldset>
        <label class="am__row"><span><b>ลดการเคลื่อนไหว</b><small>หยุดภาพสไลด์อัตโนมัติและการเลื่อนแบบเคลื่อนไหว</small></span><input type="checkbox" class="sw" data-am-motion></label>
        <div class="am__foot"><button class="pill pill--line" data-am-reset>คืนค่าเริ่มต้น</button><button class="pill pill--dark" data-close>เสร็จสิ้น</button></div>
      </div></div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>`;

  const nav = $('#nav');
  if (nav) nav.innerHTML = headerHTML();
  if ($('#siteFooter')) $('#siteFooter').innerHTML = footerHTML();
  document.body.insertAdjacentHTML('beforeend', overlaysHTML);

  /* ---------------- toast / copy ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function copy(text) {
    const done = () => toast(`คัดลอกโค้ด ${text} แล้ว`);
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
  }

  /* =====================================================================
     CART
     ===================================================================== */
  const cart = {
    items: store.get('cart', []).filter((c) => byId(c.id) && byId(c.id).price != null),
    code: store.get('code', ''),
    save() { store.set('cart', this.items); store.set('code', this.code); updateCount(); },
    add(id, q = 1) {
      const p = byId(id);
      if (!hasPrice(p)) { toast('สินค้านี้ยังไม่ระบุราคา โปรดติดต่อผู้ขายตามเบอร์ในหน้ารายละเอียด'); return; } const it = this.items.find((c) => c.id === p.id);
      if (it) it.q = Math.min(it.q + q, p.stock); else this.items.push({ id: p.id, q: Math.min(q, p.stock) });
      this.save(); toast(`เพิ่ม “${p.name}” ลงตะกร้าแล้ว`);
      const c = $('#cartCount'); if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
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
  function updateCount() { const c = $('#cartCount'); if (c) c.textContent = cart.count(); }

  /* =====================================================================
     HEADER behaviour
     ===================================================================== */
  const heroEl = $('#top');
  function onScroll() {
    if (!nav) return;
    const y = window.scrollY;
    const solid = true; /* navbar สีขาวตั้งแต่เปิดหน้า */
    nav.classList.toggle('solid', solid);
    nav.classList.toggle('compact', y > 40); /* เลื่อนลงแล้ว navbar ขยายเต็มความกว้าง */
  }
  addEventListener('scroll', onScroll, { passive: true });

  function closeDropdowns(except) {
    $$('.dd', nav || document.createElement('div')).forEach((d) => { if (d !== except) { d.classList.remove('open'); $('.dd__btn', d).setAttribute('aria-expanded', 'false'); } });
  }
  $$('.dd', nav || document.createElement('div')).forEach((d) => {
    const b = $('.dd__btn', d);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      /* เปิดด้วยการชี้เมาส์แล้วคลิกต่อ = คงเปิดไว้ ไม่ปิดทันที */
      const viaHover = d._hoverAt && Date.now() - d._hoverAt < 600;
      const open = viaHover ? true : !d.classList.contains('open');
      closeDropdowns(d); d.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
    });
    d.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) { d._hoverAt = Date.now(); closeDropdowns(d); d.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } });
    $('.dd__panel', d).addEventListener('click', (e) => { if (!e.target.closest('a, button')) e.stopPropagation(); });
    d.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover)').matches) { d.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
    d.addEventListener('focusout', (e) => { if (!d.contains(e.relatedTarget)) { d.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
  });

  if (nav) $('#menuBtn').addEventListener('click', () => {
    const s = $('#menuSheet'); s.hidden = !s.hidden;
    $('#menuBtn').setAttribute('aria-expanded', String(!s.hidden)); onScroll();
  });
  if (nav) $('#menuSheet').addEventListener('click', (e) => { if (e.target.closest('a')) { $('#menuSheet').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); onScroll(); } });

  /* ---------------- a11y (floating button + modal) ---------------- */
  const html = document.documentElement;
  const a11y = Object.assign({ fs: 0, sp: 0, contrast: 'normal', motion: false }, store.get('a11y', {}));
  if (a11y.contrast === true) a11y.contrast = 'high'; if (a11y.contrast === false) a11y.contrast = 'normal';
  function applyA11y() {
    html.dataset.fs = a11y.fs;
    html.dataset.sp = a11y.sp;
    if (a11y.contrast !== 'normal') html.dataset.contrast = a11y.contrast; else delete html.dataset.contrast;
    if (a11y.motion) html.dataset.motion = 'reduce'; else delete html.dataset.motion;
    $$('[data-am]').forEach((b) => { const on = String(a11y[b.dataset.am]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const m = $('[data-am-motion]'); if (m) m.checked = a11y.motion;
    const changed = a11y.fs || a11y.sp || a11y.contrast !== 'normal' || a11y.motion;
    $('#a11yFab').classList.toggle('is-on', !!changed);
    store.set('a11y', a11y);
    document.dispatchEvent(new CustomEvent('outlet:a11y'));
  }
  $('#a11yFab').addEventListener('click', () => openLayer($('#a11yModal')));
  $('#a11yModal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-am]');
    if (b) { const k = b.dataset.am; a11y[k] = k === 'contrast' ? b.dataset.v : +b.dataset.v; applyA11y(); }
    if (e.target.closest('[data-am-reset]')) { Object.assign(a11y, { fs: 0, sp: 0, contrast: 'normal', motion: false }); applyA11y(); toast('คืนค่าการแสดงผลเริ่มต้นแล้ว'); }
  });
  $('[data-am-motion]').addEventListener('change', (e) => { a11y.motion = e.target.checked; applyA11y(); });
  document.addEventListener('click', () => closeDropdowns());

  /* =====================================================================
     OVERLAYS
     ===================================================================== */
  const scrim = $('#scrim');
  let openEl = null, lastFocus = null, qrTimer;
  function openLayer(el) {
    if (openEl && openEl !== el) closeLayer(true);
    lastFocus = lastFocus || document.activeElement;
    openEl = el; el.hidden = false; scrim.hidden = false; document.body.classList.add('lock');
    document.dispatchEvent(new CustomEvent('outlet:layer', { detail: true }));
    setTimeout(() => { const f = el.querySelector('input, button:not([data-close]), [href], [tabindex="0"]') || el.querySelector('button'); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeLayer(keepFocus) {
    if (!openEl) return;
    openEl.hidden = true; openEl = null; scrim.hidden = true; document.body.classList.remove('lock');
    clearInterval(qrTimer);
    document.dispatchEvent(new CustomEvent('outlet:layer', { detail: false }));
    if (!keepFocus && lastFocus) { lastFocus.focus && lastFocus.focus({ preventScroll: true }); }
    lastFocus = null;
  }
  scrim.addEventListener('click', () => closeLayer());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (openEl) closeLayer(); closeDropdowns(); }
    if (e.key === 'Enter' && e.target.matches('.card')) openProduct(e.target.dataset.product);
    if (e.key === 'Tab' && openEl) {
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
        <div class="pd__tags"><span class="tag tag--gold">${D.categories[p.cat]}</span><span class="tag tag--reg">${regIcon(p.reg, 13, 'ri--sm')}${D.regions[p.reg].name}</span>${p.disc ? `<span class="tag" style="background:var(--maroon-100);color:var(--maroon-700)">ลด ${p.disc}%</span>` : ''}${p.isNew ? '<span class="tag">สินค้าใหม่</span>' : ''}</div>
        <h2 class="pd__name">${esc(p.name)}</h2>
        <p class="pd__sub pd__rate">${rateHTML(p)}<span>ส่งจาก จ.${esc(p.prov)}</span></p>
        <div class="pd__price">${priceHTML(p)}</div>
        ${p.disc ? `<p class="pd__promo">โปรโมชันจากร้านถึง 31 ธ.ค. 2569 · ประหยัด ฿${fmt(p.price - sale(p))} ต่อชิ้น</p>` : ''}
        ${variants}
        ${hasPrice(p) ? `<div class="pd__row"><div class="qty" aria-label="จำนวน"><button data-pdq="-1" aria-label="ลดจำนวน">−</button><span id="pdQty">1</span><button data-pdq="1" aria-label="เพิ่มจำนวน">+</button></div>
          <span class="pd__sub">คงเหลือ ${p.stock} ชิ้น${p.stock < 6 ? ' · ใกล้หมด' : ''}</span></div>
        <div class="pd__act"><button class="pill pill--line" data-pdadd="${p.id}">ใส่ตะกร้า</button><button class="pill pill--accent" data-buynow="${p.id}">ซื้อเลย</button></div>` : `<p class="pd__ask">แค็ตตาล็อกไม่ได้ระบุราคาของสินค้านี้ โทรสอบถามราคาและสั่งซื้อกับผู้ขายได้โดยตรง${p.tel ? ` ที่ <a class="link" href="tel:${esc(p.tel.split(',')[0].replace(/[^0-9]/g, ''))}">${esc(p.tel.split(',')[0].trim())}</a>` : ''}</p>`}
        <div class="pd__seller"><span class="av" style="background:${avColor(p.seller)}" aria-hidden="true"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12l2.5-6h17L27 12M5 12h22v2.2a3.6 3.6 0 0 1-7.3 0 3.6 3.6 0 0 1-7.4 0 3.6 3.6 0 0 1-7.3 0zM7 16v11h18V16"/></svg></span>
          <div style="flex:1;min-width:0"><b>${esc(p.seller)}</b><span>ยืนยันตัวตนผ่านกองทุนแล้ว · <a class="link" href="${shopURL({ seller: p.seller })}">ดูสินค้าทั้งร้าน</a></span></div>
          <button class="ibtn" data-chat-seller="${esc(p.seller)}" aria-label="แชทกับผู้ขาย"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg></button></div>
        ${(p.tel || p.addr || p.contact) ? `<dl class="pd__contact">
          ${p.tel ? `<div><dt>โทร</dt><dd>${p.tel.split(',').map((t) => `<a class="link" href="tel:${esc(t.replace(/[^0-9]/g, ''))}">${esc(t.trim())}</a>`).join(', ')}</dd></div>` : ''}
          ${p.contact ? `<div><dt>ติดต่อ</dt><dd>${esc(p.contact)}</dd></div>` : ''}
          ${p.addr ? `<div><dt>ที่อยู่</dt><dd>${esc(p.addr)}</dd></div>` : ''}
        </dl>` : ''}
        <p class="pd__note">${p.note ? esc(p.note) + ' · ' : ''}ผลิตโดยผู้สูงอายุ จ.${esc(p.prov)}${p.page ? ` · ข้อมูลจากแค็ตตาล็อก DOP Marketplace หน้า ${p.page}` : ''} · ข้อมูลสินค้าผ่านการตรวจสอบโดยเจ้าหน้าที่กองทุนก่อนเผยแพร่ · ค่าจัดส่ง ฿40 ฟรีเมื่อครบ ฿500</p>
        ${rel.length ? `<div class="pd__rel"><h3>ชิ้นงานที่เกี่ยวข้อง</h3><div class="hscroll">${rel.map(card).join('')}</div></div>` : ''}
      </div>`;
    $('#productBody').scrollTop = 0;
    openLayer($('#productDrawer'));
  }
  $('#productBody').addEventListener('click', (e) => {
    const q = e.target.closest('[data-pdq]');
    if (q) { const p = byId($('[data-pdadd]').dataset.pdadd); pdQty = Math.max(1, Math.min(p.stock, pdQty + +q.dataset.pdq)); $('#pdQty').textContent = pdQty; }
    const a = e.target.closest('[data-pdadd]'); if (a) cart.add(a.dataset.pdadd, pdQty);
    const b = e.target.closest('[data-buynow]'); if (b) { cart.add(b.dataset.buynow, pdQty); openCheckout(); }
  });

  /* ---------------- cart drawer ---------------- */
  function sumHTML(t) {
    return `<div class="sum"><div><span>ค่าสินค้า (ราคาปกติ)</span><span>฿${fmt(t.full)}</span></div>
      ${t.pdisc ? `<div class="disc"><span>ส่วนลดจากร้าน</span><span>−฿${fmt(t.pdisc)}</span></div>` : ''}
      ${t.cdisc ? `<div class="disc"><span>ส่วนลดจากโค้ด</span><span>−฿${fmt(t.cdisc)}</span></div>` : ''}
      <div><span>ค่าจัดส่ง</span><span>${t.ship ? '฿' + fmt(t.ship) : 'ฟรี'}</span></div>
      <div class="tot"><span>ยอดชำระ</span><span>฿${fmt(t.tot)}</span></div></div>`;
  }
  function renderCart() {
    const body = $('#cartBody'), foot = $('#cartFoot');
    if (!cart.items.length) {
      body.innerHTML = `<div class="cart-empty"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>
        <p class="h3" style="color:var(--ink-900)">ตะกร้ายังว่าง</p><p>เลือกชิ้นงานจากผู้สูงอายุทั่วประเทศได้เลย</p><a class="pill pill--dark" href="shop.html">เลือกชมสินค้า</a></div>`;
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
  let order = null;
  const steps = (n) => `<div class="steps">${['ที่อยู่และการชำระ', 'สแกนจ่าย', 'เสร็จสิ้น'].map((s, i) => `<span class="${i === n ? 'on' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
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
    order = { id: `ORD-2569-${no}`, ref: `REF${no}TQR`, tot: t.tot, saved: t.pdisc + t.cdisc, pm: f.elements.pm.value, count: cart.count(),
      items: cart.items.map((c) => ({ id: c.id, q: c.q })), full: t.full, sub: t.sub, pdisc: t.pdisc, cdisc: t.cdisc, ship: t.ship, code: t.cdisc ? cart.code : '',
      name: f.elements.name.value.trim(), tel: f.elements.tel.value.trim(), addr: f.elements.addr.value.trim(), note: f.elements.note.value.trim() };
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
    /* บันทึกคำสั่งซื้อไว้แสดงในหน้า "คำสั่งซื้อของฉัน" (orders.html) */
    store.set('orders', [Object.assign({}, order, { date: now.toISOString(), stage: 0 })].concat(store.get('orders', [])));
    $('#checkoutBody').innerHTML = `<div class="qr">${steps(2)}
      <span class="done__ic"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#2f7a52" stroke-width="2.6"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <h2 class="h2" style="font-size:clamp(26px,2.4vw,36px)">ขอบคุณที่อุดหนุนงานทำมือ</h2>
      <p class="pd__sub" style="max-width:44ch">ชำระเงินสำเร็จ ระบบแจ้งผู้ขายให้เตรียมจัดส่งแล้ว คุณจะได้รับเลขพัสดุเมื่อผู้ขายส่งของ</p>
      <div class="receipt"><div><span>เลขที่คำสั่งซื้อ</span><b>${order.id}</b></div><div><span>เลขอ้างอิง</span><b>${order.ref}</b></div><div><span>วันเวลา</span><b>${when}</b></div>
        <div><span>ช่องทาง</span><b>${order.pm === 'qr' ? 'Thai QR Payment' : 'Bill Payment'}</b></div><div><span>จำนวนสินค้า</span><b>${order.count} ชิ้น</b></div>
        ${order.saved ? `<div><span>ประหยัดไป</span><b style="color:var(--maroon-500)">฿${fmt(order.saved)}</b></div>` : ''}<div><span>ยอดชำระ</span><b>฿${fmt(order.tot)}</b></div></div>
      <div class="row-btns"><button class="pill pill--line" data-toast="ดาวน์โหลดใบยืนยันการชำระเงิน (PDF) แล้ว">ดาวน์โหลด e-Receipt</button><a class="pill pill--line" href="shop.html">เลือกชมต่อ</a><a class="pill pill--dark" href="orders.html?id=${order.id}">ดูคำสั่งซื้อ</a></div></div>`;
    cart.clear();
  }
  $('#checkout').addEventListener('click', (e) => { if (e.target.closest('[data-paid]')) showDone(); });

  /* ---------------- search overlay ---------------- */
  function openSearch(term = '') {
    isr = null; $('#searchCam').setAttribute('aria-pressed', 'false'); openLayer($('#searchBox'));
    $('#searchQ').value = term; searchRender(term);
    setTimeout(() => $('#searchQ').focus(), 80);
  }
  /* UX ตาม Prototype: ค้นหาล่าสุด · คำค้นยอดนิยม · ผลแบบสด (สินค้า/ร้านค้า) · ค้นหาด้วยภาพ */
  const IC = {
    clock: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 21.5s7-6.8 7-12a7 7 0 0 0-14 0c0 5.2 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
    cam: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>',
    go: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>'
  };
  const recent = () => store.get('recentQ', []);
  function addRecent(q) { q = q.trim(); if (!q) return; store.set('recentQ', [q].concat(recent().filter((x) => x !== q)).slice(0, 8)); }
  const matchP = (lq) => P.filter((p) => (p.name + ' ' + p.prov + ' ' + p.seller + ' ' + D.categories[p.cat]).toLowerCase().includes(lq));
  const sPrice = (p) => (hasPrice(p) ? `฿${fmt(sale(p))}` : 'สอบถามราคา');
  const imgFoot = '';
  let isr = null;
  function searchRender(q) {
    q = q.trim(); const box = $('#searchRes');
    if (isr && !q) { box.innerHTML = imgSearchHTML(); return; }
    isr = null;
    if (!q) {
      const rc = recent();
      box.innerHTML = `${rc.length ? `<div class="sres__h"><h4>ค้นหาล่าสุด</h4><button type="button" class="link" data-clearrecent>ล้าง</button></div><div class="stags">${rc.map((t) => `<button class="stag" data-term="${esc(t)}">${IC.clock}${esc(t)}</button>`).join('')}</div>` : ''}
        <h4>คำค้นหายอดนิยม</h4><div class="stags">${D.popular.map((t) => `<button class="stag" data-term="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <h4>ค้นหาตามภาค</h4><div class="stags">${regKeys.map((k) => `<a class="stag" href="${shopURL({ reg: k })}">${regIcon(k, 14, 'ri--sm')}${D.regions[k].name}</a>`).join('')}</div>${imgFoot}`;
      return;
    }
    const lq = q.toLowerCase(); const res = matchP(lq);
    const shops = [...new Set(P.filter((p) => (p.seller + ' ' + p.prov).toLowerCase().includes(lq)).map((p) => p.seller))].slice(0, 3);
    const hl = (s) => esc(s).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
    box.innerHTML = `<a class="sall" href="${shopURL({ q })}" data-recent="${esc(q)}">${IC.go}<span>ค้นหา “<b>${esc(q)}</b>” ทั้งหมด</span><em>${res.length} รายการ</em></a>
      ${res.length ? `<h4>สินค้า</h4>${res.slice(0, 6).map((p) => `<button class="sr" data-product="${p.id}" data-recent="${esc(q)}"><img src="${p.img}" alt=""><div><b>${hl(p.name)}</b><small>${IC.pin} จ.${hl(p.prov)} · ${esc(shortSeller(p.seller))}</small></div><span class="price">${sPrice(p)}</span></button>`).join('')}`
        : `<p class="sempty">ไม่พบสินค้าที่ตรงกับ “${esc(q)}” ลองค้นหาด้วยภาพ หรือคำค้นยอดนิยม</p><div class="stags">${D.popular.slice(0, 6).map((t) => `<button class="stag" data-term="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}
      ${shops.length ? `<h4>ร้านค้า</h4>${shops.map((n) => `<a class="sr sr--shop" href="${shopURL({ seller: n })}" data-recent="${esc(q)}"><span class="av" style="background:${avColor(n)}">${esc(shortSeller(n).replace(/^(ศพส\.|ศพอส\.|วสช\.)\s*/, '').trim()[0] || 'ร')}</span><div><b>${hl(n)}</b><small>${IC.pin} จ.${esc((P.find((p) => p.seller === n) || {}).prov || '')} · ${P.filter((p) => p.seller === n).length} สินค้า</small></div></a>`).join('')}` : ''}
      ${imgFoot}`;
  }
  /* ค้นหาด้วยภาพ (สาธิต: วิเคราะห์ภาพจำลอง แล้วแนะนำสินค้าหมวดใกล้เคียง) */
  function imgSearchHTML() {
    const samples = [13, 31, 2, 22, 41, 7].map(byId).filter(Boolean);
    if (!isr.src && !isr.id) return `<div class="sres__h"><h4>ค้นหาด้วยภาพ</h4><button type="button" class="link" data-isrclose>ยกเลิก</button></div>
      <label class="idrop" for="imgPick">${IC.cam}<b>อัปโหลดหรือถ่ายรูปสินค้า</b><small>คลิกเพื่อเลือกรูป (JPG/PNG) ระบบจะหาสินค้าที่คล้ายกัน</small></label>
      <h4>หรือลองด้วยรูปตัวอย่าง</h4><div class="isamp">${samples.map((p) => `<button type="button" data-isample="${p.id}" aria-label="${esc(p.name)}"><img src="${p.img}" alt=""></button>`).join('')}</div>`;
    const prev = isr.src || byId(isr.id).img;
    return `<div class="sres__h"><h4>ค้นหาด้วยภาพ</h4><button type="button" class="link" data-isrclose>ปิด</button></div>
      <div class="iprev"><img src="${prev}" alt="รูปที่ใช้ค้นหา"><div>${isr.loading ? '<b>กำลังวิเคราะห์ภาพ...</b><div class="iprog"><i></i></div><small>ตรวจรูปทรง สี และลวดลายของสินค้า</small>'
        : `<b>พบสินค้าที่คล้ายกัน ${isr.res.length} รายการ</b><small>หมวดที่ตรงที่สุด: ${D.categories[isr.cat]}</small><button type="button" class="link" data-isretry>เปลี่ยนรูป</button>`}</div></div>
      ${isr.loading ? '' : isr.res.map((p) => `<button class="sr" data-product="${p.id}"><img src="${p.img}" alt=""><div><b>${esc(p.name)}</b><small>${IC.pin} จ.${esc(p.prov)}</small></div><span class="price">${sPrice(p)}</span></button>`).join('')}`;
  }
  function runImg(src, seed, cat) {
    isr = { src, id: src ? null : seed, loading: true }; $('#searchQ').value = ''; searchRender('');
    setTimeout(() => {
      if (!isr) return;
      const cats = Object.keys(D.categories); const c = cat || cats[seed % cats.length];
      const pool = P.filter((p) => p.cat === c && p.id !== isr.id);
      isr.cat = c; isr.res = pool.sort((a, b) => ((a.id * 37 + seed) % 101) - ((b.id * 37 + seed) % 101)).slice(0, 6); isr.loading = false; searchRender('');
    }, 1300);
  }
  $('#imgPick').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const rd = new FileReader(); rd.onload = () => runImg(rd.result, f.size % 997); rd.readAsDataURL(f); e.target.value = '';
  });
  $('#searchCam').addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const on = !(isr && !$('#searchQ').value.trim());
    isr = on ? {} : null; if (on) $('#searchQ').value = '';
    $('#searchCam').setAttribute('aria-pressed', String(on)); searchRender($('#searchQ').value);
  });
  $('#searchQ').addEventListener('input', (e) => { $('#searchCam').setAttribute('aria-pressed', 'false'); searchRender(e.target.value); });
  $('#searchQ').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.value.trim()) return;
    const q = e.target.value.trim(); addRecent(q);
    if (Outlet.onFilter) { closeLayer(true); Outlet.onFilter({ q }); } else location.href = shopURL({ q });
  });
  $('#searchRes').addEventListener('click', (e) => {
    const t = e.target.closest('[data-term]'); if (t) { e.stopPropagation(); addRecent(t.dataset.term); $('#searchQ').value = t.dataset.term; searchRender(t.dataset.term); return; }
    const rc = e.target.closest('[data-recent]'); if (rc) addRecent(rc.dataset.recent);
    if (e.target.closest('[data-clearrecent]')) { e.stopPropagation(); store.set('recentQ', []); searchRender(''); return; }
    if (e.target.closest('[data-imgsearch], [data-isretry]')) { e.stopPropagation(); isr = {}; searchRender(''); return; }
    if (e.target.closest('[data-isrclose]')) { e.stopPropagation(); isr = null; $('#searchCam').setAttribute('aria-pressed', 'false'); searchRender($('#searchQ').value); return; }
    const sm = e.target.closest('[data-isample]'); if (sm) { e.stopPropagation(); const p = byId(sm.dataset.isample); runImg(null, p.id, p.cat); }
  });

  /* =====================================================================
     GLOBAL DELEGATION
     ===================================================================== */
  /* ตัวกรองจากที่ต่าง ๆ : หน้าสินค้าทั้งหมดกรองทันที หน้าอื่นพาไปหน้าสินค้าทั้งหมด */
  function filterGo(params) {
    if (Outlet.onFilter) { closeLayer(true); Outlet.onFilter(params); } else location.href = shopURL(params);
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    const add = t.closest('[data-add]');
    if (add) { e.stopPropagation(); cart.add(add.dataset.add); return; }
    if (t.closest('#searchRes [data-term], #searchRes [data-clearrecent], #searchRes [data-imgsearch], #searchRes [data-isample], #searchRes [data-isrclose], #searchRes [data-isretry]')) return;
    const prod = t.closest('[data-product]');
    if (prod && !t.closest('#productBody .pd__act')) { e.preventDefault(); openProduct(prod.dataset.product); return; }
    const op = t.closest('[data-open]');
    if (op) { e.preventDefault(); closeDropdowns(); op.dataset.open === 'cart' ? openCart() : openSearch(op.dataset.term || ''); return; }
    if (t.closest('[data-smap-chat]')) { e.preventDefault(); closeDropdowns(); window.OutletEngage ? window.OutletEngage.openChat(null) : (location.href = 'index.html'); return; }
    const cp = t.closest('[data-copy]'); if (cp) { copy(cp.dataset.copy); return; }
    const tst = t.closest('[data-toast]'); if (tst) { e.preventDefault(); toast(tst.dataset.toast); }
    const reg = t.closest('[data-reg]'); if (reg) { e.preventDefault(); filterGo({ reg: reg.dataset.reg }); return; }
    const sel = t.closest('[data-seller]'); if (sel) { e.preventDefault(); filterGo({ seller: sel.dataset.seller }); return; }
    const occ = t.closest('[data-occasion]'); if (occ) { e.preventDefault(); filterGo({ occasion: occ.dataset.occasion }); return; }
    if (t.closest('[data-logout]')) { store.set('user', null); location.reload(); return; }
    const cl = t.closest('[data-close]'); if (cl) closeLayer();
  });

  /* reveal on scroll */
  function observeReveal(root = document) {
    const els = $$('.reveal:not(.in)', root);
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* public API for page scripts */
  const Outlet = window.Outlet = {
    D, P, byId, $, $$, fmt, esc, sale, card, priceHTML, shortSeller, avColor, regKeys, shopURL, store,
    reduceMotion, smooth, toast, copy, cart, arrow, hydrateIcons, user, openProduct, openCart, openSearch, observeReveal, openLayer, closeLayer, hasPrice, PAGE, regIcon, onFilter: null
  };

  hydrateIcons();
  applyA11y(); updateCount(); onScroll();
  const hello = store.get('hello', null);
  if (hello) { store.set('hello', null); setTimeout(() => toast(hello), 500); }
  document.addEventListener('DOMContentLoaded', () => { observeReveal(); onScroll(); });
})();
