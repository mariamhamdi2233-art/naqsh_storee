/* NAQSH admin dashboard */
(function () {
  'use strict';
  const { html, raw, esc, money, num, dateFmt, api, logo, copyText, safeSrc, thumb } = window.N;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app');

  const A = (path, opts = {}) => api('/api/admin' + path, { ...opts, admin: true }).catch(e => {
    if (e.status === 401) { showLogin(); throw Object.assign(new Error('انتهت الجلسة، سجّلي الدخول مجدداً'), { silent: true }); }
    throw e;
  });

  const I = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    orders: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    products: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg>',
    cats: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    page: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M8 14h8"/></svg>',
    reviews: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    starOn: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.1 3.6M6.4 6.4C3.8 8.2 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.6-1.2"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
    out: '<svg viewBox="0 0 24 24"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>'
  };
  const ico = k => raw(I[k]);

  // ---------- UI helpers ----------
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('is-on'), 2400);
  }
  function fail(e) { if (!e.silent) toast(e.message || 'حدث خطأ'); }
  function modal(content, { size = '' } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `<div class="modal__box ${size}" role="dialog" aria-modal="true">${content}</div>`;
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = 'hidden';
    const onKey = e => { if (e.key === 'Escape' && wrap === [...document.querySelectorAll('.modal')].pop()) close(); };
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); if (!$('.modal')) document.documentElement.style.overflow = ''; };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    return { el: wrap, close };
  }
  function confirmBox(msg, { ok = 'حذف', danger = true } = {}) {
    return new Promise(resolve => {
      const m = modal(html`<div class="modal__h"><h2>تأكيد</h2></div><p style="margin:0 0 20px">${msg}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn btn--ghost" data-close>إلغاء</button><button class="btn ${danger ? 'btn--danger' : ''}" id="cfOk">${ok}</button></div>`.s, { size: 'modal__box--sm' });
      m.el.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === m.el) resolve(false); });
      $('#cfOk', m.el).onclick = () => { m.close(); resolve(true); };
    });
  }
  const sw = (name, checked, label = '') => html`<label class="switch"><input type="checkbox" name="${name}" ${checked ? raw('checked') : ''}><i></i>${label ? html`<span>${label}</span>` : ''}</label>`;
  const formData = form => {
    const o = {};
    $$('input,select,textarea', form).forEach(el => {
      if (!el.name || el.closest('[data-skip]')) return;
      o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    return o;
  };

  // Image manager: upload, reorder, remove. Calls onChange with the new array of paths.
  function imageManager(el, { images = [], max = 12, single = false, label = 'إضافة صور', kind = '', onChange = () => {} }) {
    let list = images.slice();
    function render() {
      el.className = 'imgs' + (single ? ' imgs--single' : '');
      el.innerHTML = list.map((src, i) => html`<div class="imgs__item">
        ${i === 0 && !single && list.length > 1 ? html`<span class="first">الرئيسية</span>` : ''}
        <img src="${kind === 'logo' ? safeSrc(src) : thumb(src)}" alt="">
        <div class="tools">
          ${!single ? html`<button type="button" data-mv="-1" data-i="${i}" aria-label="تقديم" ${i === 0 ? raw('disabled style="opacity:.3"') : ''}>→</button>` : html`<span></span>`}
          <button type="button" data-rm="${i}" aria-label="حذف">✕</button>
          ${!single ? html`<button type="button" data-mv="1" data-i="${i}" aria-label="تأخير" ${i === list.length - 1 ? raw('disabled style="opacity:.3"') : ''}>←</button>` : html`<span></span>`}
        </div></div>`.s).join('') +
        (list.length < max ? html`<label class="imgs__add">${ico('upload')}<span>${single && list.length ? 'استبدال' : label}</span>
          <input type="file" accept="image/*" ${!single ? raw('multiple') : ''}></label>`.s : '');
    }
    el.addEventListener('click', e => {
      const rm = e.target.closest('[data-rm]');
      const mv = e.target.closest('[data-mv]');
      if (rm) { list.splice(Number(rm.dataset.rm), 1); render(); onChange(list.slice()); }
      if (mv) {
        const i = Number(mv.dataset.i), j = i + Number(mv.dataset.mv);
        if (j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]]; render(); onChange(list.slice());
      }
    });
    el.addEventListener('change', async e => {
      const input = e.target.closest('input[type=file]'); if (!input || !input.files.length) return;
      const files = [...input.files].slice(0, single ? 1 : max - list.length);
      el.classList.add('is-busy');
      try {
        const paths = await uploadFiles(files, kind);
        list = single ? paths.slice(0, 1) : list.concat(paths);
        render(); onChange(list.slice());
      } catch (err) { fail(err); render(); }
      el.classList.remove('is-busy');
    });
    render();
    return { get: () => list.slice(), set: v => { list = v.slice(); render(); } };
  }
  async function uploadFiles(files, kind = '') {
    const out = [];
    for (let i = 0; i < files.length; i += 4) {
      const fd = new FormData();
      files.slice(i, i + 4).forEach(f => fd.append('files', f));
      toast(`جارٍ رفع الصور… (${num(Math.min(i + 4, files.length))}/${num(files.length)})`);
      const r = await A('/upload' + (kind ? `?kind=${kind}` : ''), { method: 'POST', body: fd });
      out.push(...r.files.map(f => f.path));
    }
    toast('تم رفع الصور');
    return out;
  }

  // ---------- Login ----------
  function showLogin() {
    app.innerHTML = html`<div class="login"><div class="login__card">
      <div class="login__frame"><div class="in" id="lgLogo"></div><img class="art" src="/assets/frames/frame-a.png" alt=""></div>
      <h1>لوحة التحكم</h1><p>دار نقش — دخول خاص بالإدارة</p>
      <form id="lg" novalidate>
        <div id="lgErr"></div>
        <div class="fld"><label for="lg-e">البريد الإلكتروني</label><input id="lg-e" name="email" type="email" autocomplete="username" dir="ltr" required></div>
        <div class="fld"><label for="lg-p">كلمة المرور</label><input id="lg-p" name="password" type="password" autocomplete="current-password" dir="ltr" required></div>
        <button class="btn btn--block" type="submit">دخول</button>
      </form>
      <p class="sm muted" style="margin-top:22px"><a href="/">← العودة إلى المتجر</a></p>
    </div></div>`.s;
    api('/api/brand').then(r => { const b = r.brand; $('#lgLogo').innerHTML = b.logo ? html`<img src="${safeSrc(b.logo)}" alt="">`.s : html`<b style="font-family:var(--f-d);font-size:2.2rem;font-weight:400">${b.name_ar}</b>`.s; }).catch(() => {});
    $('#lg').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', e.target); btn.disabled = true;
      try {
        await api('/api/admin/login', { method: 'POST', body: formData(e.target) });
        if (!location.hash || location.hash === '#/') location.hash = '#/';
        boot();
      } catch (err) { $('#lgErr').innerHTML = html`<div class="err-box">${err.message}</div>`.s; btn.disabled = false; }
    });
  }

  // ---------- Shell ----------
  const NAV = [
    { k: 'overview', t: 'نظرة عامة', i: 'home', h: '#/' },
    { k: 'orders', t: 'الطلبات', i: 'orders', h: '#/orders' },
    { k: 'products', t: 'المنتجات', i: 'products', h: '#/products' },
    { k: 'categories', t: 'المجموعات', i: 'cats', h: '#/categories' },
    { k: 'home', t: 'الصفحة الرئيسية', i: 'page', h: '#/home' },
    { k: 'reviews', t: 'آراء العميلات', i: 'reviews', h: '#/reviews' },
    { k: 'settings', t: 'الإعدادات', i: 'settings', h: '#/settings' }
  ];
  let me = null;
  let pendingCount = 0;
  function shell() {
    app.innerHTML = html`<div class="shell">
      <aside class="side">
        <div class="side__brand"><div><b>نقش</b><small>ADMIN</small></div></div>
        ${NAV.map(n => html`<a href="${n.h}" data-k="${n.k}">${ico(n.i)}<span>${n.t}</span>${n.k === 'orders' ? html`<span class="badge" id="sideBadge"></span>` : ''}</a>`)}
        <div class="side__foot">
          <a href="/" target="_blank" rel="noopener">${ico('ext')}<span>عرض المتجر</span></a>
          <a href="#" id="logout">${ico('out')}<span>تسجيل الخروج</span></a>
          <div class="sm" style="color:rgba(255,255,255,.45);padding:6px 12px;direction:ltr;text-align:right">${me.email}</div>
        </div>
      </aside>
      <div style="min-width:0">
        <header class="top"><b>نقش</b><a href="/" target="_blank" rel="noopener">عرض المتجر ↗</a></header>
        <main class="content" id="view"></main>
      </div>
      <nav class="tabs">
        ${NAV.slice(0, 4).map(n => html`<a href="${n.h}" data-k="${n.k}">${ico(n.i)}<span>${n.t}</span>${n.k === 'orders' ? html`<span class="badge" id="tabBadge"></span>` : ''}</a>`)}
        <a href="#" id="moreBtn" data-k="more">${ico('more')}<span>المزيد</span></a>
      </nav>
    </div>`.s;
    $('#logout').onclick = async e => { e.preventDefault(); await api('/api/admin/logout', { method: 'POST', admin: true }).catch(() => {}); showLogin(); };
    $('#moreBtn').onclick = e => {
      e.preventDefault();
      const m = modal(html`<div class="modal__h"><h2>المزيد</h2><button class="icon" data-close aria-label="إغلاق">${ico('x')}</button></div>
        <div class="more-sheet">${NAV.slice(4).map(n => html`<a href="${n.h}" data-close>${ico(n.i)}${n.t}</a>`)}
        <a href="#" id="logout2">${ico('out')}تسجيل الخروج</a></div>`.s);
      $('#logout2', m.el).onclick = async ev => { ev.preventDefault(); m.close(); await api('/api/admin/logout', { method: 'POST', admin: true }).catch(() => {}); showLogin(); };
    };
  }
  function setBadge(n) {
    pendingCount = n;
    ['#sideBadge', '#tabBadge'].forEach(s => { const b = $(s); if (b) { b.textContent = n ? num(n) : ''; b.classList.toggle('hide', !n); } });
  }
  function markNav(k) {
    $$('[data-k]').forEach(a => a.classList.toggle('is-on', a.dataset.k === k || (k === 'product' && a.dataset.k === 'products') || (['home', 'reviews', 'settings'].includes(k) && a.dataset.k === 'more' && innerWidth < 980)));
  }

  // ---------- Router ----------
  async function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    const view = $('#view'); if (!view) return;
    view.innerHTML = '<div class="loading">جارٍ التحميل…</div>';
    window.scrollTo(0, 0);
    let m;
    try {
      if (h === '/') { markNav('overview'); await vOverview(view); }
      else if (h.startsWith('/orders')) { markNav('orders'); await vOrders(view); }
      else if (h === '/products') { markNav('products'); await vProducts(view); }
      else if ((m = h.match(/^\/products\/(new|\d+)$/))) { markNav('product'); await vProduct(view, m[1]); }
      else if (h === '/categories') { markNav('categories'); await vCategories(view); }
      else if (h === '/home') { markNav('home'); await vHome(view); }
      else if (h === '/reviews') { markNav('reviews'); await vReviews(view); }
      else if (h === '/settings') { markNav('settings'); await vSettings(view); }
      else location.hash = '#/';
    } catch (e) { if (!e.silent) view.innerHTML = html`<div class="err-box">${e.message}</div>`.s; }
  }
  window.addEventListener('hashchange', route);

  // ---------- Overview ----------
  async function vOverview(view) {
    const o = await A('/overview');
    setBadge(o.pending);
    view.innerHTML = html`<div class="page-h"><div><h1>أهلاً بكِ 👋</h1><p>ملخص سريع لمتجر نقش</p></div><a class="btn" href="#/products/new">${ico('plus')} منتج جديد</a></div>
      <div class="stats">
        <a class="stat stat--dark" href="#/orders?status=pending" style="text-decoration:none"><span>طلبات لم تُجهّز</span><b>${num(o.pending)}</b></a>
        <div class="stat"><span>طلبات اليوم</span><b>${num(o.today.n)}</b><span>${money(o.today.s)}</span></div>
        <div class="stat"><span>طلبات هذا الشهر</span><b>${num(o.month.n)}</b><span>${money(o.month.s)}</span></div>
        <div class="stat"><span>المنتجات · المجموعات</span><b>${num(o.products)} · ${num(o.categories)}</b></div>
      </div>
      <div class="cols">
        <div class="card"><h2>أحدث الطلبات <a class="sm" href="#/orders">عرض الكل</a></h2>
          ${o.recent.length ? html`<div class="list">${o.recent.map(r => html`<a class="row" style="grid-template-columns:1fr auto;text-decoration:none" href="#/orders?open=${r.id}">
            <div><div class="row__title"><span dir="ltr">${r.number}</span> · ${r.customer_name}</div><div class="row__meta">${dateFmt(r.created_at)} · ${money(r.total)}</div></div>
            <span class="pill ${r.status === 'prepared' ? 'pill--ok' : 'pill--warn'}">${r.status === 'prepared' ? 'تم التجهيز ✓' : 'لم يُجهّز'}</span></a>`)}</div>`
          : html`<div class="empty">لا توجد طلبات بعد</div>`}
        </div>
        <div class="card"><h2>مخزون منخفض <small>٣ قطع أو أقل</small></h2>
          ${o.low_stock.length ? html`<div class="list">${o.low_stock.map(s => html`<a class="row" style="grid-template-columns:1fr auto;text-decoration:none" href="#/products/${s.id}">
            <div><div class="row__title">${s.name}</div><div class="row__meta">المقاس: <bdi>${s.size_label}</bdi></div></div>
            <span class="pill ${s.stock ? 'pill--warn' : 'pill--bad'}">${s.stock ? `${num(s.stock)} متبقي` : 'نفد'}</span></a>`)}</div>`
          : html`<div class="empty">كل المقاسات متوفرة بكميات جيدة</div>`}
        </div>
      </div>`.s;
  }

  // ---------- Orders ----------
  const STATUS = { pending: 'لم يُجهّز', prepared: 'تم التجهيز ✓' };
  function orderText(o) {
    const lines = [
      `طلب رقم: ${o.number}`,
      `التاريخ: ${dateFmt(o.created_at)}`,
      `الاسم: ${o.customer_name}`,
      `الهاتف: ${o.phone}`,
      `المدينة: ${o.city}`,
      `العنوان: ${o.address}`
    ];
    if (o.notes) lines.push(`ملاحظات: ${o.notes}`);
    lines.push('', '— المنتجات —');
    o.items.forEach(i => lines.push(`• ${i.product_name} | المقاس: ${i.size_label} | الكمية: ${i.qty} | السعر: ${i.unit_price} | الإجمالي: ${i.line_total}`));
    lines.push('', `المجموع: ${o.subtotal}`, `الشحن: ${o.shipping}`, `الإجمالي المطلوب: ${o.total} ${(window.__brand && window.__brand.currency) || 'ج.م'}`, `الحالة: ${STATUS[o.status]}`);
    return lines.join('\n');
  }
  async function toggleStatus(o, btn) {
    const next = o.status === 'prepared' ? 'pending' : 'prepared';
    btn.disabled = true;
    try {
      await A(`/orders/${o.id}`, { method: 'PATCH', body: { status: next } });
      o.status = next;
      $$(`[data-prep="${o.id}"]`).forEach(b => { b.classList.toggle('is-done', next === 'prepared'); b.textContent = STATUS[next]; });
      $$(`[data-order="${o.id}"]`).forEach(c => c.classList.toggle('is-prepared', next === 'prepared'));
      setBadge(Math.max(0, pendingCount + (next === 'prepared' ? -1 : 1)));
      toast(next === 'prepared' ? 'تم تعليم الطلب كمُجهّز' : 'أُعيد الطلب إلى «لم يُجهّز»');
    } catch (e) { fail(e); }
    btn.disabled = false;
  }
  async function copyOrder(o) { (await copyText(orderText(o))) ? toast('تم نسخ بيانات الطلب') : toast('تعذّر النسخ'); }
  function openOrder(o) {
    const m = modal(html`<div class="modal__h"><h2>طلب <span dir="ltr">${o.number}</span></h2><button class="icon" data-close aria-label="إغلاق">${ico('x')}</button></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        <button class="prep ${o.status === 'prepared' ? 'is-done' : ''}" data-prep="${o.id}">${STATUS[o.status]}</button>
        <button class="btn btn--ghost btn--sm" id="mCopy">${ico('copy')} نسخ الطلب</button>
        <a class="btn btn--ghost btn--sm" href="tel:${o.phone.replace(/[^\d+]/g, '')}">اتصال</a>
        <a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://wa.me/${waNumber(o.phone)}">واتساب</a>
      </div>
      <dl class="kv">
        <dt>التاريخ</dt><dd>${dateFmt(o.created_at)}</dd>
        <dt>الاسم</dt><dd>${o.customer_name}</dd>
        <dt>الهاتف</dt><dd dir="ltr" style="text-align:right">${o.phone}</dd>
        <dt>المدينة</dt><dd>${o.city}</dd>
        <dt>العنوان</dt><dd>${o.address}</dd>
        ${o.notes ? html`<dt>ملاحظات</dt><dd>${o.notes}</dd>` : ''}
      </dl>
      <table class="items" style="margin-top:16px"><thead><tr><th></th><th>المنتج</th><th>المقاس</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>
        ${o.items.map(i => html`<tr><td style="width:44px">${i.image ? html`<img src="${thumb(i.image)}" style="width:40px;height:52px;object-fit:cover;border-radius:4px" alt="">` : ''}</td><td>${i.product_name}</td><td><bdi>${i.size_label}</bdi></td><td>${num(i.qty)}</td><td>${money(i.unit_price)}</td><td>${money(i.line_total)}</td></tr>`)}
      </tbody></table>
      <dl class="kv" style="margin-top:14px;justify-content:end"><dt>المجموع</dt><dd>${money(o.subtotal)}</dd><dt>الشحن</dt><dd>${money(o.shipping)}</dd><dt><b>الإجمالي</b></dt><dd><b>${money(o.total)}</b></dd></dl>`.s);
    $('[data-prep]', m.el).onclick = e => toggleStatus(o, e.currentTarget);
    $('#mCopy', m.el).onclick = () => copyOrder(o);
  }
  function waNumber(p) { let d = String(p).replace(/\D/g, ''); if (d.startsWith('01') && d.length === 11) d = '2' + d; return d; }

  async function vOrders(view) {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const f = { q: params.get('q') || '', status: params.get('status') || '', from: params.get('from') || '', to: params.get('to') || '', page: Number(params.get('page')) || 1 };
    const openId = Number(params.get('open')) || 0;
    view.innerHTML = html`<div class="page-h"><div><h1>الطلبات</h1><p id="oCount"></p></div></div>
      <form class="toolbar" id="oFilter">
        <input class="in" name="q" type="search" placeholder="ابحثي بالاسم أو الهاتف أو رقم الطلب" value="${f.q}">
        <div class="seg" id="oSeg">${[['', 'الكل'], ['pending', 'لم يُجهّز'], ['prepared', 'تم التجهيز']].map(([v, t]) => html`<button type="button" data-s="${v}" class="${f.status === v ? 'is-on' : ''}">${t}</button>`)}</div>
        <label class="sm muted">من <input class="in" type="date" name="from" value="${f.from}" style="min-height:40px;width:auto;display:inline-block"></label>
        <label class="sm muted">إلى <input class="in" type="date" name="to" value="${f.to}" style="min-height:40px;width:auto;display:inline-block"></label>
      </form>
      <div class="list" id="oList"><div class="loading">…</div></div><div class="pager" id="oPager"></div>`.s;
    const form = $('#oFilter');
    const apply = (extra = {}) => {
      const d = { ...formData(form), status: f.status, ...extra };
      const sp = new URLSearchParams(); Object.entries(d).forEach(([k, v]) => v && sp.set(k, v));
      history.replaceState(null, '', '#/orders' + (sp.toString() ? '?' + sp : ''));
      Object.assign(f, d, { page: Number(d.page) || 1 });
      load();
    };
    let tm; form.addEventListener('input', e => { if (e.target.name === 'q') { clearTimeout(tm); tm = setTimeout(() => apply(), 300); } });
    form.addEventListener('change', e => { if (e.target.type === 'date') apply(); });
    form.addEventListener('submit', e => { e.preventDefault(); apply(); });
    $('#oSeg').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; f.status = b.dataset.s; $$('#oSeg button').forEach(x => x.classList.toggle('is-on', x === b)); apply(); };

    let current = [];
    async function load() {
      const sp = new URLSearchParams(); ['q', 'status', 'from', 'to', 'page'].forEach(k => f[k] && sp.set(k, f[k]));
      const r = await A('/orders?' + sp);
      current = r.orders;
      $('#oCount').textContent = `${num(r.total)} طلب`;
      const list = $('#oList');
      list.innerHTML = r.orders.length ? r.orders.map(o => html`<article class="order ${o.status === 'prepared' ? 'is-prepared' : ''}" data-order="${o.id}">
        <div class="order__top"><div><span class="order__no">${o.number}</span> <span class="muted sm">· ${dateFmt(o.created_at)}</span>
          <div class="order__who"><b style="color:var(--ink);font-weight:600">${o.customer_name}</b><span dir="ltr">${o.phone}</span><span>${o.city}</span></div></div>
          <button class="prep ${o.status === 'prepared' ? 'is-done' : ''}" data-prep="${o.id}">${STATUS[o.status]}</button></div>
        <div class="order__items">${o.items.map(i => html`<div>• ${i.product_name} — <bdi>${i.size_label}</bdi> × ${num(i.qty)} <span class="muted">(${money(i.line_total)})</span></div>`)}</div>
        <div class="order__bottom"><span class="order__total">${money(o.total)}</span>
          <div class="row__act"><button class="btn btn--ghost btn--sm" data-copy="${o.id}">${ico('copy')} نسخ</button><button class="btn btn--sm" data-open="${o.id}">التفاصيل</button></div></div>
      </article>`.s).join('') : html`<div class="empty">لا توجد طلبات مطابقة</div>`.s;
      $('#oPager').innerHTML = r.pages > 1 ? html`<button class="btn btn--ghost btn--sm" data-pg="${r.page - 1}" ${r.page <= 1 ? raw('disabled') : ''}>السابق</button><span class="sm">${num(r.page)} / ${num(r.pages)}</span><button class="btn btn--ghost btn--sm" data-pg="${r.page + 1}" ${r.page >= r.pages ? raw('disabled') : ''}>التالي</button>`.s : '';
    }
    $('#oList').addEventListener('click', e => {
      const find = id => current.find(o => o.id === Number(id));
      const p = e.target.closest('[data-prep]'); if (p) return toggleStatus(find(p.dataset.prep), p);
      const c = e.target.closest('[data-copy]'); if (c) return copyOrder(find(c.dataset.copy));
      const o = e.target.closest('[data-open]'); if (o) return openOrder(find(o.dataset.open));
    });
    $('#oPager').onclick = e => { const b = e.target.closest('[data-pg]'); if (b) { apply({ page: b.dataset.pg }); window.scrollTo(0, 0); } };
    await load();
    if (openId) { try { openOrder(await A(`/orders/${openId}`)); } catch (e) { fail(e); } }
  }

  // ---------- Products ----------
  const PSTATUS = { active: ['معروض', 'pill--ok'], hidden: ['مخفي', ''], soon: ['قريباً', 'pill--warn'] };
  async function vProducts(view) {
    let [products, cats] = await Promise.all([A('/products'), A('/categories')]);
    const catName = id => (cats.find(c => c.id === id) || {}).name;
    let q = '', catF = '';
    view.innerHTML = html`<div class="page-h"><div><h1>المنتجات</h1><p>${num(products.length)} منتج</p></div><a class="btn" href="#/products/new">${ico('plus')} منتج جديد</a></div>
      <div class="toolbar"><input class="in" type="search" id="pQ" placeholder="ابحثي عن منتج"><select class="in" id="pCat"><option value="">كل المجموعات</option>${cats.map(c => html`<option value="${c.id}">${c.name}</option>`)}</select></div>
      <div class="list" id="pList"></div>`.s;
    function render() {
      const filtered = products.filter(p => (!q || p.name.includes(q)) && (!catF || p.categories.includes(Number(catF))));
      const canSort = !q && !catF;
      $('#pList').innerHTML = filtered.length ? filtered.map((p, i) => html`<div class="row ${p.status === 'hidden' ? 'row--off' : ''}">
        <div class="row__img">${p.image ? html`<img src="${p.image_sm}" alt="">` : ''}</div>
        <div style="min-width:0"><div class="row__title">${p.name}</div>
          <div class="row__meta"><span class="pill ${PSTATUS[p.status][1]}">${PSTATUS[p.status][0]}</span>
            <span>${p.price_min === p.price_max ? money(p.price_min) : `${money(p.price_min)} – ${money(p.price_max)}`}</span>
            <span>المخزون: ${num(p.stock_total)}</span>${p.categories.map(c => html`<span>#${catName(c)}</span>`)}</div>
          <div class="sizes-mini">${p.variants.map(v => html`<span class="${v.stock ? '' : 'out'}"><bdi>${v.size_label}</bdi>: ${num(v.stock)}</span>`)}</div></div>
        <div class="row__act">
          <button class="icon" data-feat="${p.id}" title="${p.featured ? 'إزالة من المختارات' : 'إضافة للمختارات'}" aria-label="مختارات">${ico(p.featured ? 'starOn' : 'star')}</button>
          ${canSort ? html`<button class="icon" data-mv="-1" data-i="${i}" ${i === 0 ? raw('disabled') : ''} aria-label="تقديم">${ico('up')}</button><button class="icon" data-mv="1" data-i="${i}" ${i === filtered.length - 1 ? raw('disabled') : ''} aria-label="تأخير">${ico('down')}</button>` : ''}
          <a class="icon" href="#/products/${p.id}" aria-label="تعديل">${ico('edit')}</a>
          <button class="icon" data-del="${p.id}" aria-label="حذف">${ico('trash')}</button>
        </div></div>`.s).join('') : html`<div class="empty">لا توجد منتجات. <a href="#/products/new">أضيفي أول منتج</a></div>`.s;
    }
    $('#pQ').oninput = e => { q = e.target.value.trim(); render(); };
    $('#pCat').onchange = e => { catF = e.target.value; render(); };
    $('#pList').addEventListener('click', async e => {
      const f = e.target.closest('[data-feat]'), d = e.target.closest('[data-del]'), m = e.target.closest('[data-mv]');
      if (f) {
        const p = products.find(x => x.id === Number(f.dataset.feat));
        try { await A(`/products/${p.id}`, { method: 'PATCH', body: { featured: !p.featured } }); p.featured = !p.featured; render(); toast(p.featured ? 'أُضيف إلى مختارات الدار' : 'أُزيل من المختارات'); } catch (err) { fail(err); }
      }
      if (d) {
        const p = products.find(x => x.id === Number(d.dataset.del));
        if (!(await confirmBox(`حذف «${p.name}» نهائياً؟ الطلبات السابقة لن تتأثر.`))) return;
        try { await A(`/products/${p.id}`, { method: 'DELETE' }); products = products.filter(x => x !== p); render(); toast('تم الحذف'); } catch (err) { fail(err); }
      }
      if (m) {
        const i = Number(m.dataset.i), j = i + Number(m.dataset.mv);
        [products[i], products[j]] = [products[j], products[i]]; render();
        try { await A('/products/order', { method: 'PUT', body: { ids: products.map(p => p.id) } }); } catch (err) { fail(err); }
      }
    });
    render();
  }

  const QUICK_SIZES = ['مقاس واحد', '70×180', '75×200', '90×200', '110×110', 'S', 'M', 'L', 'XL'];
  async function vProduct(view, id) {
    const isNew = id === 'new';
    const [p, cats] = await Promise.all([isNew ? Promise.resolve(null) : A(`/products/${id}`), A('/categories')]);
    const data = p || { name: '', description: '', details: '', status: 'active', featured: false, images: [], categories: [], variants: [{ size_label: 'مقاس واحد', price: '', stock: '' }] };
    view.innerHTML = html`<div class="page-h"><div><a class="sm muted" href="#/products">→ كل المنتجات</a><h1>${isNew ? 'منتج جديد' : data.name}</h1></div>
        ${!isNew ? html`<a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="/product/${encodeURIComponent(p.slug)}">${ico('ext')} عرض في المتجر</a>` : ''}</div>
      <form id="pf" novalidate>
        <div id="pfErr"></div>
        <div class="card"><h2>الصور <small>الصورة الأولى هي الرئيسية · رتّبيها بالأسهم</small></h2><div id="pfImgs"></div></div>
        <div class="card"><h2>المعلومات الأساسية</h2>
          <div class="fld"><label>اسم المنتج</label><input name="name" required value="${data.name}" placeholder="مثال: شيفون اللؤلؤ"></div>
          <div class="fld"><label>الوصف</label><textarea name="description" placeholder="وصف أنيق يظهر تحت السعر">${data.description}</textarea></div>
          <div class="fld"><label>القماش والتفاصيل</label><textarea name="details" placeholder="الخامة، المقاس، طريقة العناية…">${data.details}</textarea></div>
        </div>
        <div class="card"><h2>المقاسات والأسعار والمخزون <small>لكل مقاس سعر وكمية مستقلة</small></h2>
          <div class="vars__head"><span>المقاس</span><span>السعر</span><span>الكمية المتاحة</span><span></span></div>
          <div class="vars" id="pfVars"></div>
          <div class="quick" id="pfQuick"><span class="sm muted">إضافة سريعة:</span>${QUICK_SIZES.map(s => html`<button type="button" data-q="${s}">+ ${s}</button>`)}<button type="button" data-q="">+ مقاس آخر</button></div>
        </div>
        <div class="card"><h2>المجموعات</h2>
          ${cats.length ? html`<div class="checks">${cats.map(c => html`<label class="check"><input type="checkbox" data-cat="${c.id}" ${data.categories.includes(c.id) ? raw('checked') : ''}>${c.name}</label>`)}</div>` : html`<p class="muted">لا توجد مجموعات بعد — <a href="#/categories">أنشئي مجموعة</a></p>`}
        </div>
        <div class="card"><h2>الظهور</h2>
          <div class="grid2">
            <div class="fld"><label>حالة المنتج</label><select name="status">
              <option value="active" ${data.status === 'active' ? raw('selected') : ''}>معروض ومتاح للطلب</option>
              <option value="soon" ${data.status === 'soon' ? raw('selected') : ''}>قريباً (يظهر بدون طلب)</option>
              <option value="hidden" ${data.status === 'hidden' ? raw('selected') : ''}>مخفي</option></select></div>
            <div class="fld"><span class="lbl">مختارات الدار</span>${sw('featured', data.featured, 'يظهر في قسم المختارات بالرئيسية')}</div>
          </div>
        </div>
        <div class="actions-bar">${!isNew ? html`<button type="button" class="btn btn--danger" id="pfDel">${ico('trash')} حذف</button>` : ''}<a class="btn btn--ghost" href="#/products">إلغاء</a><button class="btn" type="submit" id="pfSave">حفظ المنتج</button></div>
      </form>`.s;

    let images = data.images.slice();
    imageManager($('#pfImgs'), { images, max: 15, onChange: v => { images = v; } });

    let vars = data.variants.map(v => ({ ...v }));
    const varsEl = $('#pfVars');
    function renderVars() {
      varsEl.innerHTML = vars.map((v, i) => html`<div class="var" data-i="${i}">
        <input class="in" data-f="size_label" value="${v.size_label}" placeholder="المقاس" aria-label="المقاس">
        <input class="in" data-f="price" value="${v.price}" inputmode="numeric" placeholder="السعر" aria-label="السعر" dir="ltr">
        <input class="in" data-f="stock" value="${v.stock}" inputmode="numeric" placeholder="الكمية" aria-label="الكمية" dir="ltr">
        <button type="button" class="icon" data-rmv="${i}" aria-label="حذف المقاس">${ico('x')}</button></div>`.s).join('') || '<p class="muted sm">أضيفي مقاساً واحداً على الأقل</p>';
    }
    varsEl.addEventListener('input', e => { const r = e.target.closest('.var'); if (r) vars[Number(r.dataset.i)][e.target.dataset.f] = e.target.value; });
    varsEl.addEventListener('click', e => { const b = e.target.closest('[data-rmv]'); if (b) { vars.splice(Number(b.dataset.rmv), 1); renderVars(); } });
    $('#pfQuick').onclick = e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      const last = vars[vars.length - 1];
      vars.push({ size_label: b.dataset.q, price: last ? last.price : '', stock: '' }); renderVars();
      $$('.var', varsEl).pop().querySelector(b.dataset.q ? '[data-f=stock]' : '[data-f=size_label]').focus();
    };
    renderVars();

    const toInt = v => { const s = String(v).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660).replace(/[^\d]/g, ''); return s === '' ? NaN : Number(s); };
    $('#pf').addEventListener('submit', async e => {
      e.preventDefault();
      const f = formData(e.target);
      const errs = [];
      if (!f.name.trim()) errs.push('اكتبي اسم المنتج');
      const variants = vars.map(v => ({ id: v.id, size_label: String(v.size_label).trim(), price: toInt(v.price), stock: toInt(v.stock) }));
      if (!variants.length) errs.push('أضيفي مقاساً واحداً على الأقل');
      variants.forEach(v => { if (!v.size_label || Number.isNaN(v.price) || Number.isNaN(v.stock)) errs.push(`أكملي السعر والكمية للمقاس «${v.size_label || '؟'}»`); });
      if (errs.length) { $('#pfErr').innerHTML = html`<div class="err-box">${[...new Set(errs)].join(' · ')}</div>`.s; window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      $('#pfErr').innerHTML = '';
      const body = { ...f, featured: f.featured, images, variants, categories: $$('[data-cat]:checked', e.target).map(c => Number(c.dataset.cat)) };
      const btn = $('#pfSave'); btn.disabled = true;
      try {
        const saved = await A(isNew ? '/products' : `/products/${id}`, { method: isNew ? 'POST' : 'PUT', body });
        toast('تم حفظ المنتج');
        if (isNew) location.hash = `#/products/${saved.id}`;
        else { vars = saved.variants.map(v => ({ ...v })); renderVars(); $('.page-h h1').textContent = saved.name; }
      } catch (err) { $('#pfErr').innerHTML = html`<div class="err-box">${err.message}</div>`.s; window.scrollTo({ top: 0, behavior: 'smooth' }); }
      btn.disabled = false;
    });
    const del = $('#pfDel');
    if (del) del.onclick = async () => {
      if (!(await confirmBox(`حذف «${data.name}» نهائياً؟`))) return;
      try { await A(`/products/${id}`, { method: 'DELETE' }); toast('تم الحذف'); location.hash = '#/products'; } catch (err) { fail(err); }
    };
  }

  // ---------- Categories ----------
  async function vCategories(view) {
    let cats = await A('/categories');
    view.innerHTML = html`<div class="page-h"><div><h1>المجموعات</h1><p>تظهر تلقائياً في المتجر والقائمة بالترتيب الذي تختارينه</p></div><button class="btn" id="cNew">${ico('plus')} مجموعة جديدة</button></div><div class="list" id="cList"></div>`.s;
    function render() {
      $('#cList').innerHTML = cats.length ? cats.map((c, i) => html`<div class="row ${c.visible ? '' : 'row--off'}">
        <div class="row__img">${c.image ? html`<img src="${thumb(c.image)}" alt="">` : ''}</div>
        <div style="min-width:0"><div class="row__title">${c.name} ${c.name_en ? html`<span class="muted sm" dir="ltr">· ${c.name_en}</span>` : ''}</div>
          <div class="row__meta"><span>${num(c.product_count)} منتج</span>${c.visible ? '' : html`<span class="pill">مخفية</span>`}${c.description ? html`<span>${c.description.slice(0, 70)}${c.description.length > 70 ? '…' : ''}</span>` : ''}</div></div>
        <div class="row__act">
          <button class="icon" data-vis="${c.id}" aria-label="إظهار/إخفاء">${ico(c.visible ? 'eye' : 'eyeOff')}</button>
          <button class="icon" data-mv="-1" data-i="${i}" ${i === 0 ? raw('disabled') : ''} aria-label="تقديم">${ico('up')}</button>
          <button class="icon" data-mv="1" data-i="${i}" ${i === cats.length - 1 ? raw('disabled') : ''} aria-label="تأخير">${ico('down')}</button>
          <button class="icon" data-ed="${c.id}" aria-label="تعديل">${ico('edit')}</button>
          <button class="icon" data-del="${c.id}" aria-label="حذف">${ico('trash')}</button></div></div>`.s).join('') : html`<div class="empty">لا توجد مجموعات بعد</div>`.s;
    }
    function edit(c) {
      const isNew = !c; c = c || { name: '', name_en: '', description: '', image: null, visible: 1 };
      const m = modal(html`<div class="modal__h"><h2>${isNew ? 'مجموعة جديدة' : 'تعديل المجموعة'}</h2><button class="icon" data-close aria-label="إغلاق">${ico('x')}</button></div>
        <form id="cf"><div id="cfErr"></div>
          <div class="fld"><span class="lbl">صورة المجموعة</span><div id="cfImg"></div></div>
          <div class="grid2"><div class="fld"><label>الاسم</label><input name="name" value="${c.name}" placeholder="مثال: شيفون" required></div>
          <div class="fld"><label>الاسم بالإنجليزية <span class="muted">(اختياري)</span></label><input name="name_en" value="${c.name_en}" dir="ltr" placeholder="Chiffon"></div></div>
          <div class="fld"><label>الوصف</label><textarea name="description">${c.description}</textarea></div>
          <div class="fld">${sw('visible', !!c.visible, 'ظاهرة في المتجر')}</div>
          <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn--ghost" data-close>إلغاء</button><button class="btn" type="submit">حفظ</button></div></form>`.s);
      let image = c.image;
      imageManager($('#cfImg', m.el), { images: image ? [image] : [], single: true, max: 1, label: 'رفع صورة', onChange: v => { image = v[0] || null; } });
      $('#cf', m.el).addEventListener('submit', async e => {
        e.preventDefault();
        const body = { ...formData(e.target), image };
        try {
          await A(isNew ? '/categories' : `/categories/${c.id}`, { method: isNew ? 'POST' : 'PUT', body });
          m.close(); cats = await A('/categories'); render(); toast('تم الحفظ');
        } catch (err) { $('#cfErr', m.el).innerHTML = html`<div class="err-box">${err.message}</div>`.s; }
      });
    }
    $('#cNew').onclick = () => edit(null);
    $('#cList').addEventListener('click', async e => {
      const t = s => e.target.closest(s);
      const find = id => cats.find(c => c.id === Number(id));
      if (t('[data-ed]')) edit(find(t('[data-ed]').dataset.ed));
      if (t('[data-vis]')) { const c = find(t('[data-vis]').dataset.vis); try { await A(`/categories/${c.id}`, { method: 'PUT', body: { ...c, visible: !c.visible } }); c.visible = c.visible ? 0 : 1; render(); } catch (err) { fail(err); } }
      if (t('[data-del]')) {
        const c = find(t('[data-del]').dataset.del);
        if (!(await confirmBox(`حذف مجموعة «${c.name}»؟ المنتجات نفسها لن تُحذف.`))) return;
        try { await A(`/categories/${c.id}`, { method: 'DELETE' }); cats = cats.filter(x => x !== c); render(); toast('تم الحذف'); } catch (err) { fail(err); }
      }
      if (t('[data-mv]')) {
        const b = t('[data-mv]'); const i = Number(b.dataset.i), j = i + Number(b.dataset.mv);
        [cats[i], cats[j]] = [cats[j], cats[i]]; render();
        try { await A('/categories/order', { method: 'PUT', body: { ids: cats.map(c => c.id) } }); } catch (err) { fail(err); }
      }
    });
    render();
  }

  // ---------- Homepage ----------
  const SECTION_NAMES = { hero: 'الواجهة الرئيسية (Hero)', marquee: 'الشريط المتحرك', categories: 'المجموعات', featured: 'مختارات الدار', editorial: 'عن الدار', collections: 'المجموعات بالتفصيل', reviews: 'آراء العميلات' };
  async function vHome(view) {
    const { home } = await A('/settings');
    view.innerHTML = html`<div class="page-h"><div><h1>الصفحة الرئيسية</h1><p>عدّلي النصوص والصور وترتيب الأقسام</p></div><a class="btn btn--ghost btn--sm" href="/" target="_blank" rel="noopener">${ico('ext')} معاينة</a></div>
      <form id="hf">
        <div class="card"><h2>ترتيب الأقسام وظهورها</h2><div class="list sec-list" id="hSecs"></div></div>
        <div class="card"><h2>الواجهة الرئيسية <small>الصورة ١ في الإطار الكبير، ٢ و٣ في الإطارين الجانبيين</small></h2>
          <div class="fld"><span class="lbl">صور الواجهة</span><div id="hImgs"></div></div>
          <div class="fld"><label>سطر علوي صغير</label><input name="hero.eyebrow" value="${home.hero.eyebrow}"></div>
          <div class="fld"><label>العنوان الكبير</label><input name="hero.title" value="${home.hero.title}"></div>
          <div class="fld"><label>النص التعريفي</label><textarea name="hero.subtitle">${home.hero.subtitle}</textarea></div>
          <div class="grid2"><div class="fld"><label>نص الزر</label><input name="hero.cta_text" value="${home.hero.cta_text}"></div>
          <div class="fld"><label>رابط الزر</label><input name="hero.cta_link" value="${home.hero.cta_link}" dir="ltr"><span class="hint">مثال: /shop أو /collections/chiffon</span></div></div>
        </div>
        <div class="card"><h2>الشريط المتحرك</h2>
          <div class="fld"><label>الكلمات (افصلي بينها بفاصلة)</label><input name="marquee" value="${home.marquee.join('، ')}"></div></div>
        <div class="card"><h2>عناوين الأقسام</h2>
          ${['categories', 'featured', 'reviews'].map(k => html`<div class="grid2"><div class="fld"><label>${SECTION_NAMES[k]} — العنوان</label><input name="${k}.title" value="${home[k].title}"></div><div class="fld"><label>النص الفرعي</label><input name="${k}.subtitle" value="${home[k].subtitle}"></div></div>`)}
          <p class="sm muted" style="margin:0">لاختيار المنتجات المعروضة في «مختارات الدار» اضغطي النجمة ☆ بجانب المنتج في صفحة المنتجات.</p>
        </div>
        <div class="card"><h2>عن الدار</h2>
          <div class="fld"><span class="lbl">الصورة</span><div id="hEdImg"></div></div>
          <div class="fld"><label>العنوان</label><input name="editorial.title" value="${home.editorial.title}"></div>
          <div class="fld"><label>النص</label><textarea name="editorial.text" style="min-height:130px">${home.editorial.text}</textarea></div>
          <div class="fld"><label>التوقيع</label><input name="editorial.signature" value="${home.editorial.signature}"></div>
        </div>
        <div class="actions-bar"><button class="btn" type="submit" id="hSave">حفظ الصفحة الرئيسية</button></div>
      </form>`.s;
    let heroImgs = home.hero.images.slice(), edImg = home.editorial.image, sections = home.sections.map(s => ({ ...s }));
    imageManager($('#hImgs'), { images: heroImgs, max: 3, onChange: v => { heroImgs = v; } });
    imageManager($('#hEdImg'), { images: edImg ? [edImg] : [], single: true, max: 1, label: 'رفع صورة', onChange: v => { edImg = v[0] || null; } });
    function renderSecs() {
      $('#hSecs').innerHTML = sections.map((s, i) => html`<div class="row ${s.visible ? '' : 'row--off'}" style="padding:8px 12px">
        <span class="handle">${num(i + 1)}</span><div class="row__title" style="font-weight:500">${SECTION_NAMES[s.key]}</div>
        <div class="row__act"><span data-skip>${sw('vis' + i, s.visible)}</span>
          <button type="button" class="icon" data-mv="-1" data-i="${i}" ${i === 0 ? raw('disabled') : ''} aria-label="تقديم">${ico('up')}</button>
          <button type="button" class="icon" data-mv="1" data-i="${i}" ${i === sections.length - 1 ? raw('disabled') : ''} aria-label="تأخير">${ico('down')}</button></div></div>`.s).join('');
    }
    $('#hSecs').addEventListener('click', e => {
      const b = e.target.closest('[data-mv]'); if (!b) return;
      const i = Number(b.dataset.i), j = i + Number(b.dataset.mv); [sections[i], sections[j]] = [sections[j], sections[i]]; renderSecs();
    });
    $('#hSecs').addEventListener('change', e => { const m = e.target.name && e.target.name.match(/^vis(\d+)$/); if (m) { sections[Number(m[1])].visible = e.target.checked; renderSecs(); } });
    renderSecs();
    $('#hf').addEventListener('submit', async e => {
      e.preventDefault();
      const f = formData(e.target);
      const body = { sections, marquee: (f.marquee || '').split(/[،,]/).map(s => s.trim()).filter(Boolean) };
      for (const [k, v] of Object.entries(f)) { const [a, b] = k.split('.'); if (b) { body[a] = body[a] || {}; body[a][b] = v; } }
      body.hero.images = heroImgs; body.editorial.image = edImg;
      const btn = $('#hSave'); btn.disabled = true;
      try { await A('/settings/home', { method: 'PUT', body }); toast('تم حفظ الصفحة الرئيسية'); } catch (err) { fail(err); }
      btn.disabled = false;
    });
  }

  // ---------- Reviews ----------
  async function vReviews(view) {
    let reviews = await A('/reviews');
    view.innerHTML = html`<div class="page-h"><div><h1>آراء العميلات</h1><p>ارفعي صور الآراء (سكرين شوت) — تظهر في إطارات أنيقة بالرئيسية</p></div>
      <label class="btn" style="position:relative;overflow:hidden">${ico('upload')} رفع آراء<input type="file" accept="image/*" multiple id="rUp" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div>
      <div class="rv-grid" id="rList"></div>`.s;
    function render() {
      $('#rList').innerHTML = reviews.length ? reviews.map((r, i) => html`<div class="rv-card ${r.show_on_home ? '' : 'row--off'}">
        <div class="rv-card__img"><img src="${thumb(r.image)}" alt=""></div>
        <div class="rv-card__b"><div><b>${r.name || 'بدون اسم'}</b>${r.caption ? html`<div class="muted">${r.caption}</div>` : ''}</div>
          <label class="switch sm"><input type="checkbox" data-show="${r.id}" ${r.show_on_home ? raw('checked') : ''}><i></i><span>في الرئيسية</span></label>
          <div class="rv-card__act">
            <span><button class="icon" data-mv="-1" data-i="${i}" ${i === 0 ? raw('disabled') : ''} aria-label="تقديم">${ico('up')}</button> <button class="icon" data-mv="1" data-i="${i}" ${i === reviews.length - 1 ? raw('disabled') : ''} aria-label="تأخير">${ico('down')}</button></span>
            <span><button class="icon" data-ed="${r.id}" aria-label="تعديل">${ico('edit')}</button> <button class="icon" data-del="${r.id}" aria-label="حذف">${ico('trash')}</button></span>
          </div></div></div>`.s).join('') : html`<div class="empty" style="grid-column:1/-1">لا توجد آراء بعد — ارفعي أول صورة</div>`.s;
    }
    $('#rUp').onchange = async e => {
      const files = [...e.target.files]; e.target.value = '';
      if (!files.length) return;
      try {
        const paths = await uploadFiles(files);
        for (const p of paths) await A('/reviews', { method: 'POST', body: { image: p, show_on_home: true } });
        reviews = await A('/reviews'); render(); toast(`تمت إضافة ${num(paths.length)} رأي`);
      } catch (err) { fail(err); }
    };
    function edit(r) {
      const m = modal(html`<div class="modal__h"><h2>تعديل الرأي</h2><button class="icon" data-close aria-label="إغلاق">${ico('x')}</button></div>
        <form id="rf"><div class="fld"><span class="lbl">الصورة</span><div id="rfImg"></div></div>
        <div class="fld"><label>اسم العميلة <span class="muted">(اختياري)</span></label><input name="name" value="${r.name}"></div>
        <div class="fld"><label>تعليق قصير <span class="muted">(اختياري)</span></label><input name="caption" value="${r.caption}"></div>
        <div class="fld">${sw('show_on_home', !!r.show_on_home, 'يظهر في الصفحة الرئيسية')}</div>
        <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn--ghost" data-close>إلغاء</button><button class="btn" type="submit">حفظ</button></div></form>`.s);
      let image = r.image;
      imageManager($('#rfImg', m.el), { images: [image], single: true, max: 1, onChange: v => { image = v[0] || r.image; } });
      $('#rf', m.el).addEventListener('submit', async e => {
        e.preventDefault();
        try { await A(`/reviews/${r.id}`, { method: 'PUT', body: { ...formData(e.target), image } }); m.close(); reviews = await A('/reviews'); render(); toast('تم الحفظ'); } catch (err) { fail(err); }
      });
    }
    $('#rList').addEventListener('click', async e => {
      const t = s => e.target.closest(s); const find = id => reviews.find(r => r.id === Number(id));
      if (t('[data-ed]')) edit(find(t('[data-ed]').dataset.ed));
      if (t('[data-del]')) { const r = find(t('[data-del]').dataset.del); if (!(await confirmBox('حذف هذا الرأي؟'))) return; try { await A(`/reviews/${r.id}`, { method: 'DELETE' }); reviews = reviews.filter(x => x !== r); render(); toast('تم الحذف'); } catch (err) { fail(err); } }
      if (t('[data-mv]')) { const b = t('[data-mv]'); const i = Number(b.dataset.i), j = i + Number(b.dataset.mv); [reviews[i], reviews[j]] = [reviews[j], reviews[i]]; render(); try { await A('/reviews/order', { method: 'PUT', body: { ids: reviews.map(r => r.id) } }); } catch (err) { fail(err); } }
    });
    $('#rList').addEventListener('change', async e => {
      const c = e.target.closest('[data-show]'); if (!c) return;
      const r = reviews.find(x => x.id === Number(c.dataset.show));
      try { await A(`/reviews/${r.id}`, { method: 'PUT', body: { show_on_home: c.checked } }); r.show_on_home = c.checked ? 1 : 0; render(); } catch (err) { fail(err); }
    });
    render();
  }

  // ---------- Settings ----------
  async function vSettings(view) {
    const { brand: b } = await A('/settings');
    view.innerHTML = html`<div class="page-h"><div><h1>الإعدادات</h1><p>الهوية، الشحن، التواصل، والأمان</p></div></div>
      <form id="sf">
        <div class="card"><h2>الشعار <small>يُحفظ كما هو بدون أي تعديل على الملف</small></h2>
          <div class="grid2"><div><div id="sLogo"></div><p class="sm muted">PNG أو SVG بخلفية بيضاء أو شفافة</p></div>
          <div><div class="fld"><span class="lbl">المعاينة في الهيدر</span><div class="logo-prev" id="sPrev"></div></div>
          <div class="fld"><label>حجم الشعار داخل مساحته <span id="sZv" class="muted"></span></label><input type="range" name="logo_zoom" min="1" max="3" step="0.05" value="${b.logo_zoom || 1}"><span class="hint">إذا كان حول الشعار فراغ أبيض كبير، كبّري هنا ليظهر بحجم مناسب — الملف الأصلي لا يتغير.</span></div></div></div>
        </div>
        <div class="card"><h2>الهوية</h2>
          <div class="grid2"><div class="fld"><label>الاسم بالعربية</label><input name="name_ar" value="${b.name_ar}"></div><div class="fld"><label>الاسم بالإنجليزية</label><input name="name_en" value="${b.name_en}" dir="ltr"></div></div>
          <div class="fld"><label>الشعار النصي (Tagline)</label><input name="tagline" value="${b.tagline}"></div>
          <div class="fld"><label>نص الفوتر</label><textarea name="footer_note">${b.footer_note}</textarea></div>
        </div>
        <div class="card"><h2>الشحن والدفع</h2>
          <div class="grid2"><div class="fld"><label>العملة</label><input name="currency" value="${b.currency}"></div><div class="fld"><label>رسوم الشحن</label><input name="shipping_fee" value="${b.shipping_fee}" inputmode="numeric" dir="ltr"></div></div>
          <div class="grid2"><div class="fld"><label>شحن مجاني للطلبات فوق</label><input name="free_shipping_over" value="${b.free_shipping_over}" inputmode="numeric" dir="ltr"><span class="hint">اتركيها ٠ لإلغاء الشحن المجاني</span></div><div class="fld"><label>طريقة الدفع</label><input name="payment_note" value="${b.payment_note}"></div></div>
        </div>
        <div class="card"><h2>التواصل</h2>
          <div class="grid2"><div class="fld"><label>واتساب</label><input name="whatsapp" value="${b.whatsapp}" dir="ltr" inputmode="tel" placeholder="+20 10 0000 0000"></div><div class="fld"><label>البريد الإلكتروني</label><input name="email" value="${b.email}" dir="ltr" type="email"></div></div>
          <div class="grid2"><div class="fld"><label>Instagram</label><input name="instagram" value="${b.instagram}" dir="ltr" placeholder="naqsh أو رابط كامل"></div><div class="fld"><label>TikTok</label><input name="tiktok" value="${b.tiktok}" dir="ltr"></div></div>
        </div>
        <div class="actions-bar"><button class="btn" type="submit" id="sSave">حفظ الإعدادات</button></div>
      </form>
      <form class="card" id="pwf" style="margin-top:14px"><h2>تغيير كلمة المرور</h2><div id="pwErr"></div>
        <div class="grid2 grid3"><div class="fld"><label>الحالية</label><input type="password" name="current" autocomplete="current-password" dir="ltr"></div>
        <div class="fld"><label>الجديدة</label><input type="password" name="next" autocomplete="new-password" dir="ltr"></div>
        <div class="fld"><label>تأكيد الجديدة</label><input type="password" name="confirm" autocomplete="new-password" dir="ltr"></div></div>
        <button class="btn btn--ghost" type="submit">تحديث كلمة المرور</button></form>`.s;
    let logoPath = b.logo;
    const form = $('#sf');
    const preview = () => {
      const z = $('[name=logo_zoom]', form).value;
      $('#sZv').textContent = `(${Number(z).toFixed(2)}×)`;
      $('#sPrev').innerHTML = logo({ ...b, logo: logoPath, logo_zoom: z }).s;
      const img = $('#sPrev img');
      if (img) { const ap = () => img.naturalWidth && img.parentElement.style.setProperty('--logo-ar', (img.naturalWidth / img.naturalHeight).toFixed(3)); img.complete ? ap() : img.addEventListener('load', ap, { once: true }); }
    };
    imageManager($('#sLogo'), { images: logoPath ? [logoPath] : [], single: true, max: 1, kind: 'logo', label: 'رفع الشعار', onChange: v => { logoPath = v[0] || null; preview(); } });
    $('[name=logo_zoom]', form).oninput = preview;
    preview();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#sSave'); btn.disabled = true;
      try { const saved = await A('/settings/brand', { method: 'PUT', body: { ...formData(form), logo: logoPath } }); window.__brand = saved; toast('تم حفظ الإعدادات'); } catch (err) { fail(err); }
      btn.disabled = false;
    });
    $('#pwf').addEventListener('submit', async e => {
      e.preventDefault();
      const f = formData(e.target);
      if (f.next !== f.confirm) { $('#pwErr').innerHTML = html`<div class="err-box">كلمتا المرور غير متطابقتين</div>`.s; return; }
      try { await A('/password', { method: 'POST', body: f }); e.target.reset(); $('#pwErr').innerHTML = ''; toast('تم تحديث كلمة المرور'); }
      catch (err) { $('#pwErr').innerHTML = html`<div class="err-box">${err.message}</div>`.s; }
    });
  }

  // ---------- Boot ----------
  async function boot() {
    try { me = (await api('/api/admin/me', { admin: true })).admin; } catch { return showLogin(); }
    try { const r = await api('/api/brand'); window.__brand = r.brand; window.N.setCurrency(r.brand.currency); } catch { /* ignore */ }
    shell();
    route();
    A('/overview').then(o => setBadge(o.pending)).catch(() => {});
  }
  boot();
})();
