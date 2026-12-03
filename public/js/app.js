/* NAQSH storefront — vanilla JS single-page app */
(function () {
  'use strict';
  const { html, raw, esc, money, num, api, orn, frame, logo, storage, safeSrc, thumb } = window.N;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $('#main');

  const state = { brand: null, categories: [], site: null };
  const cartStore = storage('naqsh.cart.v1');
  let cart = cartStore.get([]);
  if (!Array.isArray(cart)) cart = [];

  // ---------- Small utilities ----------
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('is-on'), 2600);
  }
  function setTitle(t) { document.title = t ? `${t} | نقش NAQSH` : 'نقش | NAQSH — دار الحجاب الفاخر'; }
  function priceLabel(p) {
    if (!p.price_max) return '';
    return p.price_min === p.price_max ? money(p.price_min) : html`<small>من</small> ${money(p.price_min)}`;
  }
  let revealObs;
  function reveal() {
    if (!('IntersectionObserver' in window)) { $$('.rv-in').forEach(e => e.classList.add('is-in')); return; }
    revealObs = revealObs || new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); revealObs.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.rv-in:not(.is-in)').forEach(e => revealObs.observe(e));
  }
  function fitLogos() {
    $$('.logo img').forEach(img => {
      const apply = () => { if (img.naturalWidth) img.parentElement.style.setProperty('--logo-ar', (img.naturalWidth / img.naturalHeight).toFixed(3)); };
      if (img.complete) apply(); else img.addEventListener('load', apply, { once: true });
    });
  }

  // ---------- Cards ----------
  function cardRect(p) {
    const imgs = [p.image_sm || thumb(p.image), p.image_alt_sm || thumb(p.image_alt)].filter(Boolean);
    const tag = p.status === 'soon' ? html`<span class="tag">قريباً</span>` : (!p.in_stock ? html`<span class="tag tag--dark">نفدت الكمية</span>` : '');
    return html`<a class="card rv-in" href="/product/${encodeURIComponent(p.slug)}">
      ${tag}
      <div class="mat">${imgs.length ? raw(imgs.map((s, i) => `<img src="${esc(s)}" alt="${i ? '' : esc(p.name)}" loading="lazy" decoding="async">`).join('')) : ''}</div>
      <div class="card__body"><h3 class="card__name">${p.name}</h3><div class="card__price">${priceLabel(p)}</div></div>
    </a>`;
  }
  function cardOval(p, variant = 'a') {
    const imgs = [p.image_sm || thumb(p.image), p.image_alt_sm || thumb(p.image_alt)].filter(Boolean);
    const tag = p.status === 'soon' ? html`<span class="tag">قريباً</span>` : (!p.in_stock ? html`<span class="tag tag--dark">نفدت</span>` : '');
    return html`<a class="card card--oval rv-in" href="/product/${encodeURIComponent(p.slug)}">
      ${tag}${frame(imgs, { variant, alt: p.name })}
      <div class="card__body"><h3 class="card__name">${p.name}</h3><div class="card__price">${priceLabel(p)}</div></div>
    </a>`;
  }
  function secHead(i, title, sub, cls = '') {
    return html`<header class="sec-head rv-in ${cls}"><span class="num">— ${ROMAN[i] || i + 1} —</span><h2>${title}</h2>${sub ? html`<p>${sub}</p>` : ''}${orn()}</header>`;
  }

  // ---------- Chrome (header, menu, footer) ----------
  function renderChrome() {
    const b = state.brand;
    window.N.setCurrency(b.currency);
    $('#brand').innerHTML = logo(b).s;
    const cats = state.categories;
    const navLinks = [{ href: '/', t: 'الرئيسية' }, { href: '/shop', t: 'المتجر' }, ...cats.slice(0, 4).map(c => ({ href: `/collections/${encodeURIComponent(c.slug)}`, t: c.name }))];
    $('#nav').innerHTML = navLinks.map(l => html`<a href="${l.href}">${l.t}</a>`.s).join('');
    $('#menuLinks').innerHTML = [{ href: '/', t: 'الرئيسية', en: 'Maison' }, { href: '/shop', t: 'كل القطع', en: 'Boutique' },
      ...cats.map(c => ({ href: `/collections/${encodeURIComponent(c.slug)}`, t: c.name, en: c.name_en }))]
      .map((l, i) => html`<a href="${l.href}" style="transition-delay:${60 + i * 50}ms">${l.t}${l.en ? html`<span class="latin">${l.en}</span>` : ''}</a>`.s).join('');
    const social = [];
    if (b.instagram) social.push(html`<a href="${linkOut(b.instagram, 'https://instagram.com/')}" target="_blank" rel="noopener">Instagram</a>`.s);
    if (b.tiktok) social.push(html`<a href="${linkOut(b.tiktok, 'https://tiktok.com/@')}" target="_blank" rel="noopener">TikTok</a>`.s);
    if (b.whatsapp) social.push(html`<a href="https://wa.me/${b.whatsapp.replace(/\D/g, '')}" target="_blank" rel="noopener">واتساب</a>`.s);
    $('#menuFoot').innerHTML = social.join('') || html`<span class="mute">${b.tagline}</span>`.s;
    if (b.payment_note) $('#announce').innerHTML = html`شحن لجميع المحافظات<span class="dot"></span>${b.payment_note}`.s;

    $('#footer').innerHTML = html`<div class="wrap">
      <div class="footer__medal">${frame([], { variant: 'a', tone: 'white', inner: logo(b) })}</div>
      <p class="footer__tag">${b.tagline}</p>
      <div class="footer__cols">
        <div><h4>MAISON NAQSH</h4><p class="footer__note">${b.footer_note}</p></div>
        <div><h4>COLLECTIONS</h4><ul>${cats.map(c => html`<li><a href="/collections/${encodeURIComponent(c.slug)}">${c.name}</a></li>`)}<li><a href="/shop">كل القطع</a></li></ul></div>
        <div><h4>CONTACT</h4><ul>
          ${b.whatsapp ? html`<li><a href="https://wa.me/${b.whatsapp.replace(/\D/g, '')}" target="_blank" rel="noopener">واتساب · <span dir="ltr">${b.whatsapp}</span></a></li>` : ''}
          ${b.instagram ? html`<li><a href="${linkOut(b.instagram, 'https://instagram.com/')}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
          ${b.tiktok ? html`<li><a href="${linkOut(b.tiktok, 'https://tiktok.com/@')}" target="_blank" rel="noopener">TikTok</a></li>` : ''}
          ${b.email ? html`<li><a href="mailto:${b.email}">${b.email}</a></li>` : ''}
          <li class="mute" style="color:rgba(255,255,255,.55)">${b.payment_note}</li>
        </ul></div>
      </div>
      <div class="footer__bottom"><span>© ${new Date().getFullYear()} ${b.name_en} — ${b.name_ar}</span><span class="latin" style="font-size:.6rem">Maison de Hijab</span></div>
    </div>`.s;
    fitLogos();
  }
  function linkOut(v, prefix) {
    const s = String(v || '').trim();
    if (/^https:\/\//.test(s)) return s;
    return prefix + s.replace(/^@/, '').replace(/[^\w.\-]/g, '');
  }
  function markNav() {
    const p = location.pathname;
    $$('#nav a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === p));
  }

  // ---------- Pages ----------
  async function pageHome() {
    const site = state.site || await api('/api/site');
    state.site = null; // always fresh next time
    const { home, categories, featured, reviews, collections } = site;
    setTitle('');
    let n = 0;
    const blocks = {
      hero() {
        const imgs = home.hero.images.length ? home.hero.images : (featured[0] ? [featured[0].image] : []);
        const main = imgs[0];
        const side1 = imgs[1] || (featured[1] && featured[1].image);
        const side2 = imgs[2] || (featured[2] && featured[2].image);
        const now = new Date();
        return html`<section class="hero"><div class="wrap">
          <div class="hero__meta"><span class="latin">N° ${String(now.getMonth() + 1).padStart(2, '0')} — ${now.getFullYear()}</span><span>${home.hero.eyebrow}</span><span class="latin">Maison de Hijab</span></div>
          <div class="hero__stage">
            <figure class="hero__side hero__side--start rv-in">${frame(side1 ? [side1] : [], { variant: 'a' })}<figcaption>— I —</figcaption></figure>
            <div class="hero__main rv-in">${frame(main ? [main] : [], { variant: 'b', eager: true, alt: home.hero.title })}</div>
            <figure class="hero__side hero__side--end rv-in">${frame(side2 ? [side2] : [], { variant: 'a' })}<figcaption>— II —</figcaption></figure>
          </div>
          <div class="hero__copy rv-in">
            <h1 class="hero__title">${home.hero.title}</h1>
            <p class="hero__sub">${home.hero.subtitle}</p>
            ${home.hero.cta_text ? html`<a class="btn" href="${home.hero.cta_link || '/shop'}">${home.hero.cta_text} <span class="arrow">←</span></a>` : ''}
            <span class="latin hero__latin">Naqsh · Est. ${new Date().getFullYear()}</span>
          </div>
        </div></section>`;
      },
      marquee() {
        const words = home.marquee.length ? home.marquee : categories.map(c => c.name);
        if (!words.length) return '';
        const group = words.map(w => `<span>${esc(w)}</span><i></i>`).join('');
        return html`<div class="marquee" aria-hidden="true"><div class="marquee__track">${raw(`<div class="marquee__group">${group}${group}</div><div class="marquee__group">${group}${group}</div>`)}</div></div>`;
      },
      categories() {
        if (!categories.length) return '';
        return html`<section class="section"><div class="wrap">${secHead(n++, home.categories.title, home.categories.subtitle)}
          <div class="cats" style="--n:${Math.min(categories.length, 5)}">${categories.map(c => html`<a class="cat rv-in" href="/collections/${encodeURIComponent(c.slug)}">
            ${frame(c.image ? [thumb(c.image)] : [], { variant: 'a', alt: c.name })}
            <div class="cat__name">${c.name}</div>${c.name_en ? html`<span class="latin cat__en">${c.name_en}</span>` : ''}
            <div class="cat__count">${num(c.product_count)} قطعة</div></a>`)}</div>
        </div></section>`;
      },
      featured() {
        if (!featured.length) return '';
        return html`<section class="section" style="padding-top:0"><div class="wrap">${secHead(n++, home.featured.title, home.featured.subtitle)}
          <div class="rail">${featured.slice(0, 8).map(p => cardOval(p, 'a'))}</div>
          <div style="text-align:center;margin-top:40px"><a class="btn btn--ghost" href="/shop">كل القطع <span class="arrow">←</span></a></div>
        </div></section>`;
      },
      editorial() {
        const e = home.editorial;
        const img = e.image || (featured[3] && featured[3].image) || (featured[0] && featured[0].image);
        return html`<section class="section" style="padding-top:0"><div class="wrap"><div class="boxed rv-in"><div class="editorial">
          <div class="editorial__frame">${frame(img ? [img] : [], { variant: 'b', alt: e.title })}</div>
          <div class="editorial__text"><span class="latin mute">— ${ROMAN[n++] || ''} · L'atelier —</span><h2>${e.title}</h2><p>${e.text}</p>${orn()}<span class="signature">${e.signature}</span></div>
        </div></div></div></section>`;
      },
      collections() {
        if (!collections.length) return '';
        return html`<section class="section" style="padding-top:0"><div class="wrap">
          ${collections.map(c => html`<div style="margin-bottom:clamp(60px,8vw,100px)">
            <div class="sec-row rv-in"><div><span class="latin">${c.name_en || 'Collection'}</span><h3>${c.name}</h3></div><a class="link-u" href="/collections/${encodeURIComponent(c.slug)}">عرض الكل</a></div>
            <div class="grid grid--4">${c.products.map(cardRect)}</div></div>`)}
        </div></section>`;
      },
      reviews() {
        if (!reviews.length) return '';
        return html`<section class="section reviews"><div class="wrap">${secHead(n++, home.reviews.title, home.reviews.subtitle)}
          <div class="rv-rail">${reviews.map(r => html`<figure class="rv rv-in" style="margin:0">
            <button class="rv__frame" data-lightbox="${safeSrc(r.image)}" aria-label="عرض الرأي كاملاً">
              <span class="gem gem--t"></span><span class="gem gem--b"></span>
              <div class="rv__img"><img src="${thumb(r.image)}" alt="${r.name || 'رأي عميلة'}" loading="lazy"></div>
            </button>
            ${r.name ? html`<figcaption class="rv__name">${r.name}</figcaption>` : ''}${r.caption ? html`<div class="rv__cap">${r.caption}</div>` : ''}
          </figure>`)}</div>
        </div></section>`;
      }
    };
    main.innerHTML = '<div class="page">' + home.sections.filter(s => s.visible && blocks[s.key]).map(s => String(blocks[s.key]())).join('') + '</div>';
  }

  async function pageShop(slug) {
    const q = new URLSearchParams(location.search).get('q') || '';
    const [products] = await Promise.all([api('/api/products' + (slug ? `?category=${encodeURIComponent(slug)}` : (q ? `?q=${encodeURIComponent(q)}` : '')))]);
    const cats = state.categories;
    const cat = slug ? cats.find(c => c.slug === slug) : null;
    if (slug && !cat) return pageNotFound();
    setTitle(cat ? cat.name : 'المتجر');
    const chips = html`<nav class="chips" aria-label="المجموعات"><a class="chip ${!slug ? 'is-active' : ''}" href="/shop">الكل</a>${cats.map(c => html`<a class="chip ${c.slug === slug ? 'is-active' : ''}" href="/collections/${encodeURIComponent(c.slug)}">${c.name}</a>`)}</nav>`;
    const head = cat
      ? html`<div class="cat-hero">${cat.image ? frame([cat.image], { variant: 'b', alt: cat.name, eager: true }) : ''}
          <div class="cat-hero__text"><div class="crumbs"><a href="/">الرئيسية</a><span>/</span><a href="/shop">المتجر</a></div>
          ${cat.name_en ? html`<span class="latin mute">${cat.name_en}</span>` : ''}<h1 class="display" style="font-size:clamp(2.8rem,9vw,5rem)">${cat.name}</h1>
          ${cat.description ? html`<p class="mute" style="max-width:520px;margin:8px 0 0;margin-inline:${'auto'}">${cat.description}</p>` : ''}</div></div>`
      : html`<header class="page-head"><div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>المتجر</span></div><span class="latin mute">La Boutique</span><h1>${q ? `نتائج «${q}»` : 'كل القطع'}</h1>${orn()}</header>`;
    main.innerHTML = html`<div class="page"><div class="wrap">${head}${chips}
      ${products.length ? html`<div class="grid grid--4">${products.map(cardRect)}</div>` : html`<div class="empty"><p class="display">قريباً</p><p>لا توجد قطع في هذه المجموعة حالياً.</p></div>`}
      <div style="height:clamp(60px,8vw,110px)"></div></div></div>`.s;
    if (cat) { const t = $('.cat-hero__text p', main); if (t && matchMedia('(min-width:900px)').matches) t.style.marginInline = '0'; }
  }

  async function pageProduct(slug) {
    let data;
    try { data = await api(`/api/products/${encodeURIComponent(slug)}`); } catch (e) { if (e.status === 404) return pageNotFound(); throw e; }
    const { product: p, related } = data;
    setTitle(p.name);
    const variants = p.variants;
    let sel = variants.find(v => v.stock > 0) || variants[0];
    let qty = 1;
    const imgs = p.images.length ? p.images : [];
    const soon = p.status === 'soon';

    main.innerHTML = html`<div class="page"><div class="wrap"><div class="pdp">
      <div class="gallery">
        <div class="gallery__track" id="gTrack">${imgs.length ? imgs.map((src, i) => html`<div class="gallery__slide" data-i="${i}"><img src="${src}" alt="${p.name}" ${i ? raw('loading="lazy"') : raw('fetchpriority="high"')} decoding="async"></div>`) : html`<div class="gallery__slide"></div>`}</div>
        ${imgs.length > 1 ? html`<div class="gallery__dots" id="gDots">${imgs.map((_, i) => html`<i class="${i ? '' : 'is-on'}"></i>`)}</div>
        <div class="cameos" id="gCameos">${imgs.map((src, i) => html`<button class="${i ? '' : 'is-on'}" data-i="${i}" aria-label="صورة ${num(i + 1)}">${frame([thumb(src)], { variant: 'a' })}</button>`)}</div>` : ''}
      </div>
      <div class="pinfo">
        <div class="crumbs"><a href="/">الرئيسية</a><span>/</span>${p.categories[0] ? html`<a href="/collections/${encodeURIComponent(p.categories[0].slug)}">${p.categories[0].name}</a>` : html`<a href="/shop">المتجر</a>`}</div>
        <h1>${p.name}</h1>
        <div class="pinfo__price" id="pPrice"></div>
        ${orn()}
        ${p.description ? html`<p class="pinfo__lead">${p.description}</p>` : html`<div style="height:20px"></div>`}
        <div class="field-label"><span>المقاس</span><span class="latin">Size</span></div>
        <div class="sizes" id="pSizes" role="radiogroup" aria-label="المقاس"></div>
        <div class="stock-note" id="pStock" aria-live="polite"></div>
        <div class="buy-row">
          <div class="qty" aria-label="الكمية"><button id="qPlus" aria-label="زيادة">+</button><output id="qVal">١</output><button id="qMinus" aria-label="تقليل">−</button></div>
          <button class="btn" id="addBtn">أضيفي إلى السلة</button>
        </div>
        <div class="acc">
          ${p.details ? html`<details open><summary>القماش والتفاصيل</summary><div class="acc__body">${p.details}</div></details>` : ''}
          <details><summary>التوصيل والدفع</summary><div class="acc__body">التوصيل لجميع المحافظات خلال ٢–٥ أيام عمل.
${state.brand.payment_note}.${state.brand.shipping_fee ? `\nرسوم الشحن ${money(state.brand.shipping_fee)}` : ''}${state.brand.free_shipping_over ? ` — مجاناً للطلبات فوق ${money(state.brand.free_shipping_over)}` : ''}</div></details>
        </div>
        <div class="assure"><div><b>أصلي</b>أقمشة مختارة</div><div><b>بعناية</b>تغليف هدية</div><div><b>آمن</b>دفع عند الاستلام</div></div>
      </div>
    </div>
    ${related.length ? html`<section style="padding-bottom:clamp(60px,8vw,110px)"><div class="sec-row"><div><span class="latin">You may also love</span><h3>قد يعجبكِ أيضاً</h3></div></div><div class="grid grid--4">${related.map(cardRect)}</div></section>` : ''}
    </div>
    <div class="sticky-buy" id="stickyBuy"><div class="sticky-buy__price" id="sbPrice"></div><button class="btn" id="sbAdd">أضيفي إلى السلة</button></div>
    </div>`.s;

    const inCart = vid => (cart.find(l => l.variant_id === vid) || { qty: 0 }).qty;
    function update() {
      const left = sel ? Math.max(0, sel.stock - inCart(sel.id)) : 0;
      if (qty > left) qty = Math.max(1, left);
      $('#pSizes').innerHTML = variants.map(v => html`<button class="size ${v.id === sel.id ? 'is-on' : ''} ${v.stock <= 0 ? 'is-out' : ''}" role="radio" aria-checked="${v.id === sel.id}" data-v="${v.id}">
        <bdi>${v.size_label}</bdi>${variants.some(x => x.price !== v.price) ? html`<small>${money(v.price)}</small>` : ''}</button>`.s).join('');
      $('#pPrice').textContent = sel ? money(sel.price) : '';
      $('#qVal').textContent = num(qty);
      const note = $('#pStock');
      note.classList.toggle('is-out', !sel || sel.stock <= 0);
      let canAdd = true;
      if (soon) { note.textContent = 'قريباً — ترقّبي إطلاق هذه القطعة'; canAdd = false; }
      else if (!sel || sel.stock <= 0) { note.textContent = 'نفدت الكمية من هذا المقاس'; canAdd = false; }
      else if (left <= 0) { note.textContent = 'أضفتِ كل الكمية المتاحة من هذا المقاس إلى سلتك'; canAdd = false; }
      else if (sel.stock <= 3) note.textContent = `متبقٍ ${num(sel.stock)} ${sel.stock === 1 ? 'قطعة واحدة' : 'قطع'} فقط`;
      else note.textContent = 'متوفر';
      $('#qPlus').disabled = !canAdd || qty >= left;
      $('#qMinus').disabled = qty <= 1;
      const label = soon ? 'قريباً' : (!sel || sel.stock <= 0 ? 'نفدت الكمية' : 'أضيفي إلى السلة');
      [$('#addBtn'), $('#sbAdd')].forEach(b => { b.disabled = !canAdd; b.textContent = label; });
      $('#sbPrice').innerHTML = html`${sel ? money(sel.price) : ''}<small>${sel ? sel.size_label : ''}</small>`.s;
    }
    $('#pSizes').addEventListener('click', e => {
      const b = e.target.closest('.size'); if (!b) return;
      sel = variants.find(v => v.id === Number(b.dataset.v)); qty = 1; update();
    });
    $('#qPlus').onclick = () => { qty++; update(); };
    $('#qMinus').onclick = () => { qty = Math.max(1, qty - 1); update(); };
    const add = () => {
      if (!sel || sel.stock <= 0) return;
      const ex = cart.find(l => l.variant_id === sel.id);
      const want = (ex ? ex.qty : 0) + qty;
      const line = { variant_id: sel.id, product_id: p.id, slug: p.slug, name: p.name, size_label: sel.size_label, price: sel.price, image: imgs[0] || null, stock: sel.stock, qty: Math.min(want, sel.stock) };
      if (ex) Object.assign(ex, line); else cart.push(line);
      saveCart(); qty = 1; update(); openDrawer();
    };
    $('#addBtn').onclick = add;
    $('#sbAdd').onclick = add;
    update();

    // Gallery: swipe track + dots + oval cameo thumbnails
    const track = $('#gTrack');
    const setOn = i => { $$('#gDots i').forEach((d, j) => d.classList.toggle('is-on', i === j)); $$('#gCameos button').forEach((d, j) => d.classList.toggle('is-on', i === j)); };
    track.addEventListener('scroll', () => { const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth); setOn(i); }, { passive: true });
    $$('#gCameos button').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.i);
      const dir = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
      track.scrollTo({ left: dir * i * track.clientWidth, behavior: 'smooth' }); setOn(i);
    });
    $$('.gallery__slide img', track).forEach(img => img.addEventListener('click', () => openLightbox(img.getAttribute('src'))));

    // Sticky add-to-cart on phones once the main button scrolls away
    const sticky = $('#stickyBuy');
    if ('IntersectionObserver' in window) {
      const o = new IntersectionObserver(([en]) => sticky.classList.toggle('is-on', !en.isIntersecting && en.boundingClientRect.top < 0), { threshold: 0 });
      o.observe($('#addBtn'));
      cleanup.push(() => o.disconnect());
    }
  }

  // ---------- Cart ----------
  function saveCart() { cartStore.set(cart); renderCartCount(); renderDrawer(); }
  function renderCartCount() {
    const n = cart.reduce((a, l) => a + l.qty, 0);
    $('#cartCount').textContent = n ? num(n) : '';
  }
  function totals() {
    const subtotal = cart.reduce((a, l) => a + l.price * l.qty, 0);
    const b = state.brand || {};
    const shipping = !cart.length ? 0 : (b.free_shipping_over && subtotal >= b.free_shipping_over ? 0 : (b.shipping_fee || 0));
    return { subtotal, shipping, total: subtotal + shipping };
  }
  function linesHtml(editable = true) {
    return cart.map(l => html`<div class="line" data-v="${l.variant_id}">
      <a class="line__img" href="/product/${encodeURIComponent(l.slug)}">${l.image ? html`<img src="${thumb(l.image)}" alt="">` : ''}</a>
      <div><div class="line__top"><a class="line__name" href="/product/${encodeURIComponent(l.slug)}">${l.name}</a><span>${money(l.price * l.qty)}</span></div>
        <div class="line__meta">المقاس: <bdi>${l.size_label}</bdi> · ${money(l.price)}</div>
        ${l.warn ? html`<div class="line__warn">${l.warn}</div>` : ''}
        ${editable ? html`<div class="line__row"><div class="qty qty--sm"><button data-act="inc" ${l.qty >= l.stock ? raw('disabled') : ''} aria-label="زيادة">+</button><output>${num(l.qty)}</output><button data-act="dec" ${l.qty <= 1 ? raw('disabled') : ''} aria-label="تقليل">−</button></div>
          <button class="line__rm" data-act="rm">إزالة</button></div>` : html`<div class="line__meta">الكمية: ${num(l.qty)}</div>`}
      </div></div>`);
  }
  function summaryHtml() {
    const t = totals();
    const b = state.brand || {};
    return html`<div class="sum-row"><span>المجموع</span><span>${money(t.subtotal)}</span></div>
      <div class="sum-row"><span>الشحن</span><span>${t.shipping ? money(t.shipping) : 'مجاناً'}</span></div>
      ${b.free_shipping_over && t.subtotal < b.free_shipping_over ? html`<div class="line__meta">أضيفي ${money(b.free_shipping_over - t.subtotal)} للحصول على شحن مجاني</div>` : ''}
      <div class="sum-row sum-row--total"><span>الإجمالي</span><span>${money(t.total)}</span></div>`;
  }
  function renderDrawer() {
    const body = $('#drawerBody');
    if (!cart.length) {
      body.innerHTML = html`<div class="empty"><p class="display">سلّتكِ فارغة</p><p>اكتشفي مجموعاتنا واختاري ما يشبهكِ.</p><a class="btn btn--ghost" href="/shop">تسوّقي الآن</a></div>`.s;
      $('#drawerFoot').innerHTML = '';
      return;
    }
    body.innerHTML = linesHtml(true).map(String).join('');
    $('#drawerFoot').innerHTML = html`${summaryHtml()}<div style="height:14px"></div><a class="btn btn--block" href="/checkout">إتمام الطلب <span class="arrow">←</span></a>`.s;
  }
  function onLineAction(e) {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const row = btn.closest('.line'); const vid = Number(row.dataset.v);
    const l = cart.find(x => x.variant_id === vid); if (!l) return;
    if (btn.dataset.act === 'inc') l.qty = Math.min(l.stock, l.qty + 1);
    if (btn.dataset.act === 'dec') l.qty = Math.max(1, l.qty - 1);
    if (btn.dataset.act === 'rm') cart = cart.filter(x => x !== l);
    delete l.warn;
    saveCart();
    if (location.pathname === '/checkout') renderCheckoutSummary();
  }
  // Refresh cart lines with live price & stock from the server.
  async function syncCart() {
    if (!cart.length) return;
    try {
      const { lines } = await api('/api/cart/validate', { method: 'POST', body: { items: cart.map(l => ({ variant_id: l.variant_id, qty: l.qty })) } });
      const next = [];
      for (const l of cart) {
        const s = lines.find(x => x.variant_id === l.variant_id);
        if (!s || s.missing) continue;
        const line = { ...l, name: s.name, slug: s.slug, size_label: s.size_label, price: s.price, image: s.image, stock: s.stock };
        delete line.warn;
        if (s.stock <= 0) line.warn = 'نفدت الكمية — برجاء إزالتها';
        else if (line.qty > s.stock) { line.qty = s.stock; line.warn = `تم تعديل الكمية للمتاح (${num(s.stock)})`; }
        if (l.price !== s.price && !line.warn) line.warn = 'تم تحديث السعر';
        next.push(line);
      }
      cart = next; saveCart();
    } catch { /* offline: keep local cart */ }
  }
  function openDrawer() {
    renderDrawer();
    $('#drawer').classList.add('is-open'); $('#scrim').classList.add('is-on');
    $('#drawer').setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    syncCart();
  }
  function closeDrawer() {
    $('#drawer').classList.remove('is-open'); $('#scrim').classList.remove('is-on');
    $('#drawer').setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
  }

  // ---------- Checkout ----------
  const custStore = storage('naqsh.customer.v1');
  const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الدقهلية', 'الشرقية', 'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد'];
  function renderCheckoutSummary() {
    const box = $('#coSum'); if (!box) return;
    if (!cart.length) { navigate('/shop', true); return; }
    box.innerHTML = html`<h2 class="display" style="font-size:2rem">ملخص الطلب</h2>${linesHtml(true)}<div style="margin-top:10px">${summaryHtml()}</div>`.s;
  }
  async function pageCheckout() {
    setTitle('إتمام الطلب');
    if (!cart.length) {
      main.innerHTML = html`<div class="page"><div class="wrap"><div class="empty" style="padding:120px 0"><p class="display">سلّتكِ فارغة</p><a class="btn btn--ghost" href="/shop">تسوّقي الآن</a></div></div></div>`.s;
      return;
    }
    const c = custStore.get({});
    main.innerHTML = html`<div class="page"><div class="wrap">
      <header class="page-head"><div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>إتمام الطلب</span></div><span class="latin mute">Checkout</span><h1>إتمام الطلب</h1>${orn()}</header>
      <div class="checkout">
        <form class="form" id="coForm" novalidate>
          <h2>بيانات التوصيل</h2>
          <div class="fld"><label for="f-name">الاسم بالكامل</label><input id="f-name" name="name" autocomplete="name" required value="${c.name || ''}"><span class="err"></span></div>
          <div class="fld"><label for="f-phone">رقم الهاتف</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" required value="${c.phone || ''}"><span class="err"></span></div>
          <div class="fld"><label for="f-city">المحافظة / المدينة</label><input id="f-city" name="city" list="cities" autocomplete="address-level1" required value="${c.city || ''}"><datalist id="cities">${CITIES.map(x => html`<option value="${x}">`)}</datalist><span class="err"></span></div>
          <div class="fld"><label for="f-address">العنوان التفصيلي</label><textarea id="f-address" name="address" autocomplete="street-address" placeholder="المنطقة، الشارع، رقم العقار، الدور، الشقة، علامة مميزة" required>${c.address || ''}</textarea><span class="err"></span></div>
          <div class="fld"><label for="f-notes">ملاحظات (اختياري)</label><input id="f-notes" name="notes" placeholder="مثال: الاتصال قبل التوصيل"><span class="err"></span></div>
          <div class="paybox"><i></i><div>${state.brand.payment_note}<div class="line__meta">ستتواصل معكِ الدار لتأكيد الطلب قبل الشحن</div></div></div>
          <div id="coAlert"></div>
          <button class="btn btn--block" id="coBtn" type="submit">تأكيد الطلب</button>
        </form>
        <aside class="checkout__sum" id="coSum"></aside>
      </div></div></div>`.s;
    renderCheckoutSummary();
    $('#coSum').addEventListener('click', onLineAction);
    syncCart().then(renderCheckoutSummary);
    $('#coForm').addEventListener('submit', submitOrder);
  }
  let submitting = false;
  async function submitOrder(e) {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    $$('.fld', form).forEach(f => { f.classList.remove('has-err'); $('.err', f).textContent = ''; });
    $('#coAlert').innerHTML = '';
    const local = {};
    if ((data.name || '').trim().length < 2) local.name = 'الاسم مطلوب';
    if (!/^[+0-9٠-٩\s-]{8,20}$/.test((data.phone || '').trim())) local.phone = 'رقم الهاتف غير صحيح';
    if ((data.city || '').trim().length < 2) local.city = 'المدينة مطلوبة';
    if ((data.address || '').trim().length < 6) local.address = 'برجاء كتابة العنوان بالتفصيل';
    if (Object.keys(local).length) return showFieldErrors(local);
    custStore.set({ name: data.name, phone: data.phone, city: data.city, address: data.address });
    submitting = true;
    const btn = $('#coBtn'); btn.disabled = true; btn.textContent = 'جارٍ تأكيد الطلب…';
    try {
      const res = await api('/api/orders', { method: 'POST', body: { customer: data, items: cart.map(l => ({ variant_id: l.variant_id, qty: l.qty })) } });
      cart = []; saveCart();
      navigate(`/order/${res.token}`);
    } catch (err) {
      if (err.data && err.data.code === 'FIELDS') showFieldErrors(err.data.details || {});
      else if (err.data && err.data.code === 'STOCK') {
        await syncCart();
        renderCheckoutSummary();
        $('#coAlert').innerHTML = html`<div class="alert">عذراً، بعض المقاسات نفدت أو قلّت كميتها أثناء طلبك. حدّثنا السلة بالكميات المتاحة — راجعيها ثم أكّدي الطلب.</div>`.s;
      } else $('#coAlert').innerHTML = html`<div class="alert">${err.message}</div>`.s;
      btn.disabled = false; btn.textContent = 'تأكيد الطلب';
    } finally { submitting = false; }
  }
  function showFieldErrors(errs) {
    let first = null;
    for (const [k, msg] of Object.entries(errs)) {
      const input = $(`#f-${k}`); if (!input) continue;
      const f = input.closest('.fld'); f.classList.add('has-err'); $('.err', f).textContent = msg;
      first = first || input;
    }
    if (first) first.focus({ preventScroll: false });
  }

  async function pageOrder(token) {
    let o;
    try { o = await api(`/api/orders/public/${encodeURIComponent(token)}`); } catch { return pageNotFound(); }
    setTitle('شكراً لكِ');
    main.innerHTML = html`<div class="page"><div class="wrap"><section class="thanks">
      ${frame([], { variant: 'b', inner: html`<div><div class="thanks__mark">شكراً</div><span class="latin" style="font-size:.55rem">Merci</span></div>` })}
      <span class="latin mute">Order confirmed</span>
      <h1>تم استلام طلبكِ</h1>
      <p class="mute" style="max-width:460px;margin:0 auto">عزيزتي ${o.customer_name}، سعداء باختياركِ نقش. سنتواصل معكِ على <span dir="ltr">${o.phone}</span> لتأكيد موعد التوصيل.</p>
      <div class="receipt">
        <div class="receipt__no"><span>رقم الطلب</span><b>${o.number}</b></div>
        ${o.items.map(i => html`<div class="line"><div class="line__img">${i.image ? html`<img src="${thumb(i.image)}" alt="">` : ''}</div>
          <div><div class="line__top"><span class="line__name">${i.product_name}</span><span>${money(i.line_total)}</span></div>
          <div class="line__meta">المقاس: <bdi>${i.size_label}</bdi> · الكمية: ${num(i.qty)} · ${money(i.unit_price)}</div></div></div>`)}
        <div class="sum-row"><span>المجموع</span><span>${money(o.subtotal)}</span></div>
        <div class="sum-row"><span>الشحن</span><span>${o.shipping ? money(o.shipping) : 'مجاناً'}</span></div>
        <div class="sum-row sum-row--total"><span>الإجمالي</span><span>${money(o.total)}</span></div>
        <div class="line__meta" style="margin-top:12px">التوصيل إلى: ${o.city} — ${o.address}</div>
      </div>
      <div style="margin-top:34px">${orn()}<div style="height:20px"></div><a class="btn btn--ghost" href="/shop">متابعة التسوّق</a></div>
    </section></div></div>`.s;
  }

  function pageNotFound() {
    setTitle('غير موجود');
    main.innerHTML = html`<div class="page"><div class="wrap"><div class="empty" style="padding:120px 0"><span class="latin">404</span><p class="display" style="font-size:3rem">الصفحة غير موجودة</p><a class="btn btn--ghost" href="/">العودة للرئيسية</a></div></div></div>`.s;
  }

  // ---------- Router ----------
  let cleanup = [];
  async function route() {
    cleanup.forEach(f => f()); cleanup = [];
    closeMenu(); closeDrawer(); closeLightbox();
    const path = decodeURIComponent(location.pathname).replace(/\/+$/, '') || '/';
    let m;
    try {
      if (path === '/') await pageHome();
      else if (path === '/shop') await pageShop(null);
      else if ((m = path.match(/^\/collections\/(.+)$/))) await pageShop(m[1]);
      else if ((m = path.match(/^\/product\/(.+)$/))) await pageProduct(m[1]);
      else if (path === '/checkout') await pageCheckout();
      else if (path === '/cart') { await pageShop(null); openDrawer(); }
      else if ((m = path.match(/^\/order\/([a-f0-9]{32})$/))) await pageOrder(m[1]);
      else pageNotFound();
    } catch (e) {
      main.innerHTML = html`<div class="wrap"><div class="empty" style="padding:120px 0"><p class="display">تعذّر التحميل</p><p>${e.message}</p><a class="btn btn--ghost" href="${location.pathname}" data-reload>إعادة المحاولة</a></div></div>`.s;
    }
    markNav(); reveal();
  }
  function navigate(url, replace = false) {
    if (replace) history.replaceState({}, '', url); else history.pushState({}, '', url);
    window.scrollTo(0, 0);
    route();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname.startsWith('/admin') || url.pathname.startsWith('/uploads')) return;
    e.preventDefault();
    if (a.hasAttribute('data-reload')) { route(); return; }
    if (url.pathname + url.search === location.pathname + location.search) { closeDrawer(); closeMenu(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    navigate(url.pathname + url.search);
  });
  window.addEventListener('popstate', route);

  // ---------- Menu, drawer, lightbox wiring ----------
  function openMenu() { $('#menu').classList.add('is-open'); $('#menu').setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden'; }
  function closeMenu() { $('#menu').classList.remove('is-open'); $('#menu').setAttribute('aria-hidden', 'true'); if (!$('#drawer').classList.contains('is-open')) document.documentElement.style.overflow = ''; }
  function openLightbox(src) { const s = safeSrc(src); if (!s) return; $('#lbImg').src = s; $('#lightbox').classList.add('is-open'); }
  function closeLightbox() { $('#lightbox').classList.remove('is-open'); }
  $('#menuBtn').onclick = openMenu;
  $('#menuClose').onclick = closeMenu;
  $('#cartBtn').onclick = openDrawer;
  $('#drawerClose').onclick = closeDrawer;
  $('#scrim').onclick = closeDrawer;
  $('#drawerBody').addEventListener('click', onLineAction);
  $('#lightbox').onclick = closeLightbox;
  main.addEventListener('click', e => { const b = e.target.closest('[data-lightbox]'); if (b) openLightbox(b.dataset.lightbox); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeMenu(); closeLightbox(); } });
  const header = $('#header');
  window.addEventListener('scroll', () => header.classList.toggle('is-scrolled', window.scrollY > 8), { passive: true });
  window.addEventListener('storage', e => { if (e.key === 'naqsh.cart.v1') { cart = cartStore.get([]); renderCartCount(); renderDrawer(); } });

  // ---------- Boot ----------
  (async function boot() {
    main.innerHTML = '<div class="skeleton"><span class="display">نقش</span></div>';
    try {
      if (location.pathname === '/') {
        state.site = await api('/api/site');
        state.brand = state.site.brand; state.categories = state.site.categories;
      } else {
        const r = await api('/api/brand');
        state.brand = r.brand; state.categories = r.categories;
      }
    } catch {
      state.brand = { name_ar: 'نقش', name_en: 'NAQSH', currency: 'ج.م', payment_note: 'الدفع عند الاستلام', tagline: '', footer_note: '' };
    }
    renderChrome();
    renderCartCount();
    route();
  })();
})();
