#!/usr/bin/env node
/* Fills a fresh store with demo content through the real admin API.
   Usage: node scripts/seed-demo.js http://localhost:3000 admin@email "password"
   Delete the demo items later from the dashboard, or start with an empty data folder. */
'use strict';
const fs = require('fs');
const path = require('path');

const [base = 'http://localhost:3000', email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD] = process.argv.slice(2);
const SEED = path.join(__dirname, '..', 'seed');
let cookie = '';

async function call(p, { method = 'GET', body, form } = {}) {
  const headers = { 'X-Naqsh-Admin': '1', cookie };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(base + '/api/admin' + p, { method, headers, body: payload });
  const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${p} → ${res.status} ${data && data.error}`);
  return data;
}
async function upload(files, kind = '') {
  const fd = new FormData();
  for (const f of files) fd.append('files', new Blob([fs.readFileSync(f)], { type: f.endsWith('.png') ? 'image/png' : 'image/jpeg' }), path.basename(f));
  return (await call('/upload' + (kind ? `?kind=${kind}` : ''), { method: 'POST', form: fd })).files.map(x => x.path);
}

(async () => {
  await call('/login', { method: 'POST', body: { email, password } });
  const photos = fs.readdirSync(path.join(SEED, 'photos')).sort().map(f => path.join(SEED, 'photos', f));
  const P = await upload(photos.slice(0, 6)).then(async a => a.concat(await upload(photos.slice(6))));
  const ph = name => P[photos.findIndex(f => f.includes(name))];

  if (fs.existsSync(path.join(SEED, 'logo.png'))) {
    const [logoPath] = await upload([path.join(SEED, 'logo.png')], 'logo');
    const s = await call('/settings');
    await call('/settings/brand', { method: 'PUT', body: { ...s.brand, logo: logoPath, logo_zoom: 1.9, whatsapp: '+20 100 000 0000', instagram: 'naqsh' } });
  }

  const cats = {};
  for (const [name, name_en, desc, img] of [
    ['شيفون', 'Chiffon', 'خفيف كنسمة، ينسدل بنعومة ويحتفظ بشكله طوال اليوم.', 'blush'],
    ['قطن', 'Cotton', 'قطن طبيعي يتنفس، لراحةٍ يومية لا تتنازل عن الأناقة.', 'ivory'],
    ['دفء الشتاء', 'Winter Warmth', 'صوف وكشمير ناعم لأيام الشتاء الهادئة.', 'mocha'],
    ['تفاصيل صغيرة', 'Little Things', 'بندانات، دبابيس، وإكسسوارات تُكمل الحكاية.', 'stone']
  ]) cats[name] = (await call('/categories', { method: 'POST', body: { name, name_en, description: desc, image: ph(img), visible: true } })).id;

  const products = [
    ['شيفون اللؤلؤ', ['شيفون'], ['blush', 'rose'], 'شيفون حريري بلمعة خافتة كضوء الصباح على اللؤلؤ.', 'شيفون كوري فاخر · حواف مخيطة يدوياً\nالعناية: غسيل يدوي بماء بارد', [['70×180', 350, 12], ['90×200', 420, 2]], true],
    ['شيفون الوردة الجافة', ['شيفون'], ['rose', 'blush'], 'لون وردي هادئ يليق بكل الإطلالات.', 'شيفون جورجيت · خفيف وغير شفاف', [['70×180', 340, 8], ['90×200', 400, 0]], true],
    ['شيفون الليل', ['شيفون'], ['navy', 'black'], 'كحلي عميق بأناقة المساء.', 'شيفون مطفي · لا يحتاج إلى بطانة', [['70×180', 340, 15]], false],
    ['قطن الصباح', ['قطن'], ['ivory', 'stone'], 'عاجيّ ناعم كأول ضوء.', 'قطن مصري ١٠٠٪ · ملمس مجعد طبيعي', [['مقاس واحد', 280, 20]], true],
    ['قطن الزيتون', ['قطن'], ['olive', 'sage'], 'لون الأرض بعد المطر.', 'قطن مودال · مرن ومريح', [['مقاس واحد', 290, 3]], false],
    ['قطن السماء', ['قطن'], ['sky', 'ivory'], 'أزرق سماوي باهت لصيفٍ هادئ.', 'قطن فوال خفيف', [['مقاس واحد', 270, 9]], false],
    ['شال الكشمير', ['دفء الشتاء'], ['camel', 'mocha'], 'دفء الكشمير بلون الجمل الكلاسيكي.', 'كشمير ممزوج بالصوف · ٧٥×٢٠٠ سم', [['75×200', 650, 6], ['90×200', 720, 4]], true],
    ['صوف النبيذ', ['دفء الشتاء'], ['wine', 'mocha'], 'لون نبيذي غني لأمسيات الشتاء.', 'صوف ميرينو ناعم لا يسبب حكة', [['75×200', 590, 1]], true],
    ['بندانة الحرير', ['تفاصيل صغيرة'], ['sage', 'stone'], 'طبقة ناعمة تحت الحجاب تثبّته بلطف.', 'حرير صناعي · مقاس مرن', [['مقاس واحد', 120, 30]], false],
    ['دبوس النقش', ['تفاصيل صغيرة', 'شيفون'], ['black', 'stone'], 'دبوس معدني بنقش عتيق.', 'معدن مطلي · مغناطيسي لا يثقب القماش', [['قطعة', 90, 25], ['طقم ٣ قطع', 240, 5]], false]
  ];
  for (const [name, cs, imgs, description, details, vars, featured] of products) {
    await call('/products', { method: 'POST', body: {
      name, description, details, featured, status: 'active',
      images: imgs.map(ph), categories: cs.map(c => cats[c]),
      variants: vars.map(([size_label, price, stock]) => ({ size_label, price, stock }))
    } });
  }

  const s = await call('/settings');
  await call('/settings/home', { method: 'PUT', body: { ...s.home, hero: { ...s.home.hero, images: [ph('rose'), ph('camel'), ph('sage')] }, editorial: { ...s.home.editorial, image: ph('ivory') } } });

  const rv = fs.readdirSync(path.join(SEED, 'reviews')).sort().map(f => path.join(SEED, 'reviews', f));
  const rp = await upload(rv);
  const names = ['منى', 'سارة', 'ياسمين', 'نور'];
  for (let i = rp.length - 1; i >= 0; i--) await call('/reviews', { method: 'POST', body: { image: rp[i], name: names[i] || '', show_on_home: true } });
  console.log('Demo content added.');
})().catch(e => { console.error(e.message); process.exit(1); });
