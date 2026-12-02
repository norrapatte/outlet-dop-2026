/* =====================================================================
   Outlet กองทุนผู้สูงอายุ — bo.js (โครงหลังบ้านที่ใช้ร่วมกัน)
   ใช้กับ seller.html (หลังร้านผู้ขาย) และ admin.html (เจ้าหน้าที่กองทุน)
   - เมนูซ้าย + แถบบน + ค้นหา + ระฆังแจ้งเตือน
   - เปลี่ยนหน้าด้วย #hash (เช่น seller.html#s-orders)
   - กราฟเส้น / โดนัท / แท่ง เป็น SVG ไม่ต้องใช้ไลบรารีภายนอก
   ===================================================================== */
(function () {
  'use strict';
  const D = window.OUTLET_DATA || { products: [], regions: {}, categories: {} };
  const P = D.products;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('th-TH');
  const baht = (n) => '฿' + fmt(n);
  const sale = (p) => (p.price == null ? 0 : p.disc ? Math.round((p.price * (100 - p.disc)) / 100) : p.price);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('outlet:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('outlet:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  const short = (s) => String(s || '')
    .replace('ศูนย์พัฒนาการจัดสวัสดิการสังคมผู้สูงอายุ', 'ศพส.')
    .replace('ศูนย์พัฒนาคุณภาพชีวิตและส่งเสริมอาชีพผู้สูงอายุ', 'ศพอส.')
    .replace('วิสาหกิจชุมชน', 'วสช.').trim();
  const thDate = (d) => new Date(d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  const thTime = (d) => new Date(d).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

  /* ---------------- ไอคอน (เส้น 1.8) ---------------- */
  const sv = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    dash: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    order: '<path d="M2.5 6.5h11v10h-11zM13.5 9.5h4.2l3.3 3.4v3.6h-7.5z"/><circle cx="6.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>',
    box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
    upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v4.5h16V15"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5-5-9 8.5"/>',
    wallet: '<path d="M3.5 7.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-15z"/><path d="M3.5 7.5V6a2 2 0 0 1 2-2h11v3.5"/><circle cx="16.5" cy="13.5" r="1.2"/>',
    report: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    recon: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
    store: '<path d="M4 9.5L5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 11.5V20h13v-8.5M10 20v-5h4v5"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    seo: '<circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5L16 16M8.5 11.5l2 2 3.5-4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.8 3.4-5.8 6.5-5.8s5.7 2 6.5 5.8"/><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.5c2 .7 3.2 2.5 3.6 5.5"/>',
    log: '<path d="M6 3.5h9l4 4V20.5H6z"/><path d="M14.5 3.5v4.5H19M9 12h7M9 15.5h7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5L16 16"/>',
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
    cart: '<path d="M3 4h2.5l2 11h11l2-8H6.5"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    down: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19.5h16"/>',
    print: '<path d="M7 8V3.5h10V8M7 17H4.5V9.5h15V17H17"/><rect x="7" y="14" width="10" height="6.5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    out: '<path d="M14 4.5h5.5v15H14M10 8l-4 4 4 4M6 12h10"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    tag: '<path d="M3.5 12.5l8-8h8v8l-8 8z"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>'
  };
  const icon = (k, w) => sv(IC[k] || '', w);

  /* ---------------- toast / modal ---------------- */
  let tt;
  function toast(msg) {
    let t = $('#boToast');
    if (!t) { t = document.createElement('div'); t.id = 'boToast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800);
  }
  let lastFocus;
  function modal(html, onMount) {
    let m = $('#boModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'boModal'; m.className = 'modal'; m.hidden = true;
      m.innerHTML = '<div class="modal__box" role="dialog" aria-modal="true" tabindex="-1"></div>';
      document.body.appendChild(m);
      m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) closeModal(); });
    }
    lastFocus = document.activeElement;
    const box = $('.modal__box', m); box.innerHTML = html; m.hidden = false;
    const h = $('h2', box); if (h) { h.id = 'boModalT'; box.setAttribute('aria-labelledby', 'boModalT'); }
    (box.querySelector('input,select,textarea,button:not([data-close])') || box).focus();
    if (onMount) onMount(box);
    return box;
  }
  function closeModal() { const m = $('#boModal'); if (m) m.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  /* ---------------- กราฟ ---------------- */
  const nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const kfmt = (v) => (v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)));
  /* กราฟเส้น: series = [{ data:[], color, name, fill? }], labels = [] */
  function line(series, labels, o = {}) {
    const W = o.w || 760, H = o.h || 280, L = 48, R = 12, T = 16, B = 30;
    const max = nice(Math.max(...series.flatMap((s) => s.data)) * 1.08);
    const n = labels.length, x = (i) => L + (i * (W - L - R)) / (n - 1), y = (v) => T + (H - T - B) * (1 - v / max);
    const id = 'g' + Math.random().toString(36).slice(2, 7);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = (max * i) / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#E5E5E5" stroke-dasharray="${i ? '4 6' : ''}"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${o.money ? '฿' : ''}${kfmt(v)}</text>`; }
    const step = Math.ceil(n / (o.ticks || 8));
    labels.forEach((l, i) => { if (i % step === 0 || (i === n - 1 && (n - 1) % step >= step / 2)) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
    const paths = series.map((s, si) => {
      const pts = s.data.map((v, i) => [x(i), y(v)]);
      const d = pts.map((p, i) => { if (!i) return `M${p[0]},${p[1]}`; const q = pts[i - 1], cx = (q[0] + p[0]) / 2; return `C${cx},${q[1]} ${cx},${p[1]} ${p[0]},${p[1]}`; }).join('');
      const fill = s.fill !== false && si === 0 ? `<path d="${d}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#${id})"/>` : '';
      const last = pts[pts.length - 1];
      return `${fill}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${si ? 2 : 3}" ${si ? 'stroke-dasharray="6 6"' : ''} stroke-linecap="round"/>` +
        (si ? '' : `<circle cx="${last[0]}" cy="${last[1]}" r="5" fill="#fff" stroke="${s.color}" stroke-width="3"/>`);
    }).join('');
    const hit = labels.map((l, i) => `<rect x="${x(i) - (W - L - R) / n / 2}" y="${T}" width="${(W - L - R) / n}" height="${H - T - B}" fill="transparent"><title>${esc(l)} · ${series.map((s) => `${s.name || ''} ${o.money ? '฿' : ''}${fmt(s.data[i])}`).join(' / ')}</title></rect>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'กราฟเส้น')}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${series[0].color}" stop-opacity=".16"/><stop offset="1" stop-color="${series[0].color}" stop-opacity="0"/></linearGradient></defs>${g}${paths}${hit}</svg>`;
  }
  /* โดนัท: items = [[label, value, color]] */
  function donut(items, center, sub, o = {}) {
    const S = o.size || 220, r = S / 2 - 18, c = 2 * Math.PI * r, tot = items.reduce((a, i) => a + i[1], 0);
    let off = 0;
    const segs = items.map(([l, v, col]) => { const len = (v / tot) * c; const s = `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="22" stroke-dasharray="${Math.max(len - 3, 0)} ${c}" stroke-dashoffset="${-off}" stroke-linecap="butt"><title>${esc(l)} ${fmt(v)} (${Math.round((v / tot) * 100)}%)</title></circle>`; off += len; return s; }).join('');
    return `<div class="donut-wrap"><svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" role="img" aria-label="${esc(o.label || 'สัดส่วน')}" style="transform:rotate(-90deg)"><circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="#F2F2F2" stroke-width="22"/>${segs}</svg><div class="donut-c"><b>${center}</b><small>${esc(sub)}</small></div></div>`;
  }
  const legend = (items, col, pct) => {
    const tot = items.reduce((a, i) => a + i[1], 0);
    return `<div class="legend${col ? ' legend--col' : ''}">${items.map(([l, v, c]) => `<span><i style="background:${c}"></i>${esc(l)}${col ? `<b>${pct ? Math.round((v / tot) * 100) + '%' : fmt(v)}</b>` : ''}</span>`).join('')}</div>`;
  };
  /* แท่งแนวนอน: rows = [[label, value, color, suffix]] */
  function bars(rows, o = {}) {
    const max = o.max || Math.max(...rows.map((r) => r[1]));
    return `<div class="bars">${rows.map(([l, v, c, suf]) => `<div class="bar"><span>${esc(l)}</span><span class="bar__t"><i style="width:${(v / max) * 100}%;background:${c || 'var(--primary-deep)'}"></i></span><b>${suf != null ? suf : fmt(v)}</b></div>`).join('')}</div>`;
  }
  /* แท่งแนวตั้งแบบซ้อน: cols = [{ l, v:[a,b] }], colors */
  function vstack(cols, colors, o = {}) {
    const W = o.w || 760, H = o.h || 260, L = 44, B = 46, T = 10;
    const max = nice(Math.max(...cols.map((c) => c.v.reduce((a, b) => a + b, 0))) * 1.05);
    const bw = Math.min(36, ((W - L) / cols.length) * 0.55);
    const x = (i) => L + ((i + 0.5) * (W - L)) / cols.length, y = (v) => T + (H - T - B) * (1 - v / max);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = (max * i) / 4; g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#E5E5E5" stroke-dasharray="${i ? '4 6' : ''}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${kfmt(v)}</text>`; }
    cols.forEach((c, i) => {
      let acc = 0;
      c.v.forEach((v, k) => { const y0 = y(acc), y1 = y(acc + v); g += `<rect x="${x(i) - bw / 2}" y="${y1}" width="${bw}" height="${Math.max(y0 - y1, 0)}" rx="${k === c.v.length - 1 ? 4 : 0}" fill="${colors[k]}"><title>${esc(c.l)} · ${fmt(v)}</title></rect>`; acc += v; });
      g += `<text x="${x(i)}" y="${H - 26}" text-anchor="middle">${esc(c.l.length > 12 ? c.l.slice(0, 11) + '…' : c.l)}</text>`;
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'กราฟแท่ง')}">${g}</svg>`;
  }

  /* ---------------- ชิ้นส่วน UI ---------------- */
  function kpi(o) {
    const d = o.delta == null ? '' : `<span class="delta delta--${o.dir || (String(o.delta).startsWith('-') ? 'down' : 'up')}">${esc(o.delta)}</span>`;
    return `<article class="card kpi"><div class="kpi__top"><span class="kpi__ic kpi__ic--${o.tone || 'red'}">${icon(o.icon || 'money', 24)}</span>${d}</div>
      <span class="kpi__l">${esc(o.label)}</span><b class="kpi__v">${o.value}</b>${o.sub ? `<span class="kpi__s">${o.sub}</span>` : ''}</article>`;
  }
  const st = (txt, tone) => `<span class="st st--${tone}">${esc(txt)}</span>`;
  const sw = (on, attrs = '', label = 'เปิด/ปิด') => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${attrs}></button>`;
  const tabs = (list, cur, key) => `<div class="tabs" role="tablist">${list.map(([k, v]) => `<button type="button" role="tab" aria-selected="${k === cur}" data-${key}="${k}">${v}</button>`).join('')}</div>`;
  const chips = (list, cur, key) => `<div class="chips" role="group">${list.map(([k, v]) => `<button type="button" class="chip" aria-pressed="${k === cur}" data-${key}="${k}">${v}</button>`).join('')}</div>`;
  const ph = (title, sub, act = '') => `<header class="ph"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${act ? `<div class="ph__act">${act}</div>` : ''}</header>`;
  const ini = (s) => { const t = short(s).replace(/^(ศพส\.|ศพอส\.|วสช\.|คุณ|นาย|นาง(สาว)?)\s*/, '').trim(); return (t[0] || '?'); };
  const AVC = ['#C4040A', '#065FD4', '#2BA640', '#FB8C00', '#606060', '#8E24AA'];
  const avc = (s) => AVC[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVC.length];
  const av = (s, sz = 40) => `<span class="av" style="width:${sz}px;height:${sz}px;background:${avc(s)}" aria-hidden="true">${esc(ini(s))}</span>`;

  /* ---------------- โครงหน้า ---------------- */
  let CFG, cur;
  function shell() {
    const nav = CFG.nav.map((g) => `<p class="side__grp">${esc(g.t)}</p><ul class="side__nav">${g.items.map(([id, t, ic, badge]) => `<li><a href="#${id}" data-v="${id}">${icon(ic)}<span>${esc(t)}</span>${badge ? `<i class="nb" data-badge="${id}">${badge}</i>` : ''}</a></li>`).join('')}</ul>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#view">ข้ามไปยังเนื้อหา</a>
      <div class="bo" id="bo">
        <aside class="side" aria-label="เมนูหลัก">
          <a class="side__brand" href="${CFG.home}"><img src="assets/img/logo.svg" alt="Outlet กองทุนผู้สูงอายุ" height="46"><span>${esc(CFG.brand)}<small>${esc(CFG.brandSub)}</small></span></a>
          <nav aria-label="${esc(CFG.brand)}">${nav}</nav>
          ${CFG.promo ? `<div class="side__promo">${CFG.promo}</div>` : ''}
        </aside>
        <div class="main">
          <header class="top" id="top">
            <button type="button" class="ib top__menu" id="menuBtn" aria-label="เปิดเมนู" aria-expanded="false">${icon('menu')}</button>
            <form class="top__search" role="search" id="topSearch">${icon('search', 20)}<label class="vh" for="topQ">ค้นหา</label><input id="topQ" type="search" placeholder="${esc(CFG.searchPh)}" autocomplete="off"></form>
            <div class="top__act">
              <a class="top__switch" href="${CFG.switchHref}">${esc(CFG.switchTxt)}</a>
              <a class="ib" href="#${CFG.notifView}" aria-label="การแจ้งเตือน">${icon('bell')}<span class="dot" id="topDot"></span></a>
              <a class="ib" href="index.html" aria-label="ออกจากระบบ กลับหน้าร้าน" data-logout>${icon('out')}</a>
              <div class="top__who"><div><b>${esc(CFG.user.name)}</b><small>${esc(CFG.user.role)}</small></div>${av(CFG.user.name)}</div>
            </div>
          </header>
          <main class="content" id="view" tabindex="-1"></main>
        </div>
      </div>`);
    const bo = $('#bo');
    $('#menuBtn').addEventListener('click', () => { const o = bo.classList.toggle('nav-open'); $('#menuBtn').setAttribute('aria-expanded', o); });
    bo.addEventListener('click', (e) => { if (bo.classList.contains('nav-open') && (e.target === bo || e.target.closest('.side__nav a'))) { bo.classList.remove('nav-open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); } });
    $('#topSearch').addEventListener('submit', (e) => { e.preventDefault(); const q = $('#topQ').value.trim(); if (CFG.onSearch) CFG.onSearch(q); });
    $('[data-logout]').addEventListener('click', () => { toast('ออกจากระบบแล้ว'); });
    addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 4), { passive: true });
    addEventListener('hashchange', route);
  }
  function route() {
    const ids = CFG.nav.flatMap((g) => g.items.map((i) => i[0]));
    let id = location.hash.slice(1).split('?')[0];
    if (!ids.includes(id)) id = CFG.start;
    const changed = id !== cur; cur = id;
    $$('.side__nav a').forEach((a) => (a.dataset.v === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const item = CFG.nav.flatMap((g) => g.items).find((i) => i[0] === id);
    document.title = `${item[1]} — ${CFG.brand} · Outlet กองทุนผู้สูงอายุ`;
    render();
    if (changed) { scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
  }
  function render() { const v = $('#view'); v.innerHTML = CFG.views[cur](); if (CFG.after[cur]) CFG.after[cur](v); badges(); }
  function badges() { if (CFG.badges) { const b = CFG.badges(); Object.entries(b).forEach(([k, n]) => { const el = $(`[data-badge="${k}"]`); if (el) { el.textContent = n; el.hidden = !n; } }); const dot = $('#topDot'); if (dot) dot.hidden = !b[CFG.notifView]; } }
  function init(cfg) {
    CFG = Object.assign({ after: {} }, cfg);
    shell(); route();
  }
  const go = (id) => { if (location.hash === '#' + id) route(); else location.hash = id; };

  window.BO = { D, P, $, $$, esc, fmt, baht, sale, store, short, thDate, thTime, icon, toast, modal, closeModal, line, donut, legend, bars, vstack, kpi, st, sw, tabs, chips, ph, av, avc, init, render, go, badges, get cur() { return cur; } };
})();
