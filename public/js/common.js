/* Shared helpers for storefront and admin. No dependencies. */
(function (global) {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ESC[c]);

  // Raw HTML marker so nested templates aren't double-escaped.
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  const raw = s => new Raw(s);
  function html(strings, ...vals) {
    let out = '';
    strings.forEach((s, i) => {
      out += s;
      if (i < vals.length) {
        const v = vals[i];
        if (v instanceof Raw) out += v.s;
        else if (Array.isArray(v)) out += v.map(x => (x instanceof Raw ? x.s : esc(x))).join('');
        else if (v === false || v == null) out += '';
        else out += esc(v);
      }
    });
    return raw(out);
  }

  // Only our own upload paths (or bundled assets) are ever used as image sources.
  const safeSrc = p => (typeof p === 'string' && /^\/(uploads|assets)\/[\w\-./]+$/.test(p) ? p : '');
  const thumb = p => (typeof p === 'string' && /^\/uploads\/[a-f0-9]{24}\.webp$/.test(p) ? p.replace('.webp', '-sm.webp') : safeSrc(p));

  const nf = new Intl.NumberFormat('ar-EG');
  let currency = 'ج.م';
  const money = n => `${nf.format(Math.round(Number(n) || 0))} ${currency}`;
  const num = n => nf.format(Number(n) || 0);
  const setCurrency = c => { if (c) currency = c; };

  function dateFmt(s, withTime = true) {
    if (!s) return '';
    const d = new Date(s.replace(' ', 'T') + (s.endsWith('Z') ? '' : 'Z'));
    return d.toLocaleString('ar-EG', withTime
      ? { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }
      : { year: 'numeric', month: 'long', day: 'numeric' });
  }

  async function api(path, opts = {}) {
    const init = { method: opts.method || 'GET', headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (opts.admin) init.headers['X-Naqsh-Admin'] = '1';
    if (opts.body instanceof FormData) init.body = opts.body;
    else if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    let res;
    try { res = await fetch(path, init); } catch { throw Object.assign(new Error('تعذّر الاتصال، تحققي من الإنترنت'), { status: 0 }); }
    let data = null;
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) throw Object.assign(new Error((data && data.error) || 'حدث خطأ'), { status: res.status, data });
    return data;
  }

  const ORN = '<svg viewBox="0 0 26 12" aria-hidden="true"><path d="M13 1l4 5-4 5-4-5z" fill="none" stroke="currentColor"/><circle cx="2" cy="6" r="1.3" fill="currentColor"/><circle cx="24" cy="6" r="1.3" fill="currentColor"/></svg>';
  const orn = () => raw(`<div class="orn">${ORN}</div>`);

  // Ornate oval frame. variant 'a' (fine filigree) or 'b' (engraved), tone 'ink' or 'white'.
  function frame(images, { variant = 'a', tone = 'ink', alt = '', eager = false, pos = '', inner = null, sizes = '' } = {}) {
    const list = (Array.isArray(images) ? images : [images]).map(safeSrc).filter(Boolean).slice(0, 2);
    const art = `/assets/frames/frame-${variant}${tone === 'white' ? '-white' : ''}.png`;
    const loading = eager ? 'eager' : 'lazy';
    const photo = inner ? inner
      : list.length
        ? raw(list.map((src, i) => `<img src="${esc(src)}" alt="${i ? '' : esc(alt)}" loading="${loading}" decoding="async"${eager && !i ? ' fetchpriority="high"' : ''}>`).join(''))
        : raw('<span class="frame__empty">نقش</span>');
    return html`<figure class="frame frame--${variant}"${pos ? raw(` style="--pos:${esc(pos)}"`) : ''}><div class="frame__photo">${photo}</div><img class="frame__art" src="${art}" alt="" aria-hidden="true" loading="${loading}"></figure>`;
  }

  function logo(brand, { cls = '' } = {}) {
    const src = brand && safeSrc(brand.logo);
    if (src) {
      return html`<span class="logo ${cls}" style="--logo-zoom:${Number(brand.logo_zoom) || 1}"><img src="${src}" alt="${brand.name_ar || 'نقش'} — ${brand.name_en || 'NAQSH'}"></span>`;
    }
    return html`<span class="logo logo--text ${cls}"><b>${(brand && brand.name_ar) || 'نقش'}</b><small>${(brand && brand.name_en) || 'NAQSH'}</small></span>`;
  }

  function storage(key) {
    return {
      get(def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; } },
      set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }
    };
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback below */ }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  global.N = { esc, html, raw, safeSrc, thumb, money, num, setCurrency, dateFmt, api, orn, ORN, frame, logo, storage, copyText };
})(window);
