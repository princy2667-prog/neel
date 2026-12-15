// Generates one static, crawlable HTML page per service into dist/services/<id>/
// and rewrites dist/sitemap.xml to list them. Runs after `vite build`.
import { createServer } from 'vite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const SITE = 'https://neel-deploy.vercel.app';
const BASE = (process.env.VITE_BASE ?? '/').replace(/\/?$/, '/');

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { SERVICES_DATA, PROCEDURES_DATA, FAQS_DATA, COMPANY_INFO: C } = await vite.ssrLoadModule('/src/data/medicareData.ts');
await vite.close();

// Home page: FAQ structured data built from the same FAQs the page shows.
const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS_DATA.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) };
const home = readFileSync('dist/index.html', 'utf8');
writeFileSync('dist/index.html', home.replace('</head>', `<script type="application/ld+json">${JSON.stringify(faqLd).replace(/</g, '\\u003c')}</script>\n</head>`));

const physio = PROCEDURES_DATA.find((p) => p.id === 'physiotherapy');
const services = [
  ...SERVICES_DATA,
  physio && { id: 'physiotherapy', title: 'Physiotherapy at Home', shortDesc: physio.desc, fullDesc: physio.desc,
    features: ['Stroke and paralysis rehabilitation', 'Post-surgery mobility exercises', 'Joint and back pain therapy', 'Home visits by certified physiotherapists'] },
].filter(Boolean);

// Keyword map: the main search phrase each page targets (used in title + H1),
// and the related phrases people search for, worked into the page as plain text.
const KW = {
  'home-nursing': ['Home Nursing Service in Surat', ['nurse at home in Surat', '24 hour nurse for patient at home', 'male nurse and female nurse at home', 'IV drip and injection at home', 'nursing care after surgery at home']],
  'elderly-care': ['Elderly Care at Home in Surat', ['old age care at home in Surat', 'caretaker for elderly parents', 'senior citizen home care', 'bedridden patient care at home', '24 hour attendant for old age']],
  'icu-care': ['ICU Setup at Home in Surat', ['ICU care at home in Surat', 'home ICU with ventilator', 'critical patient care at home', 'tracheostomy care at home', 'ICU trained nurse at home']],
  'baby-care': ['Baby Care & Mother Care at Home in Surat', ['newborn baby care at home', 'japa maid in Surat', 'post-delivery mother care', 'baby nurse at home', 'nanny for newborn in Surat']],
  'dementia-care': ['Dementia Care at Home in Surat', ["Alzheimer's care at home", 'memory care for elderly', 'caretaker for dementia patient', 'Parkinson patient care at home', 'supervised care for confused elderly']],
  'post-hospital-care': ['Post-Hospital & Post-Operative Care in Surat', ['post-operative care at home in Surat', 'care after hospital discharge', 'surgery recovery nurse at home', 'wound dressing at home', 'fracture patient care at home']],
  'disability-care': ['Disability & Paralysis Patient Care in Surat', ['paralysis patient care at home', 'stroke patient care at home', 'caretaker for disabled person', 'bedridden patient caretaker', 'spinal injury care at home']],
  'cancer-care': ['Cancer & Palliative Care at Home in Surat', ['palliative care at home in Surat', 'end of life care at home', 'cancer patient nursing at home', 'pain management at home', 'hospice care in Surat']],
  'physiotherapy': ['Physiotherapy at Home in Surat', ['physiotherapist home visit in Surat', 'stroke rehabilitation at home', 'knee replacement physiotherapy at home', 'back pain physiotherapy at home', 'paralysis physiotherapy at home']],
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (id) => `${SITE}/services/${id}/`;
const phone = `+91${C.phone}`;
const wa = `https://wa.me/${C.whatsapp}`;

function page(s) {
  const t = s.title.replace(/ in Surat$/i, '');
  const [h1, related] = KW[s.id] ?? [`${t} in Surat`, []];
  const title = `${h1} | 24/7 – HealthMitra Medicare`;
  const desc = `${h1}: ${s.shortDesc} ${related[0] ? `Also ${related.slice(0, 2).join(' and ')}. ` : ''}Call ${phone} or WhatsApp.`.slice(0, 300);
  const faqs = [
    [`Do you provide ${t.toLowerCase()} in all areas of Surat?`, `Yes. HealthMitra Medicare provides ${t.toLowerCase()} at home across Surat, including Adajan, Vesu, Piplod, Varachha, Katargam, Rander, Pal and Athwa, and also in Ahmedabad.`],
    [`How quickly can ${t.toLowerCase()} start?`, `Call or WhatsApp us on ${phone}. We discuss the patient's needs and arrange care as soon as a suitable caregiver is available, often the same day.`],
    [`Is ${t.toLowerCase()} available 24 hours?`, `Yes. Care can be arranged for day shifts, night shifts or round-the-clock 24-hour support, depending on what the patient needs.`],
  ];
  const others = services.filter((o) => o.id !== s.id);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', name: h1, serviceType: t, description: s.fullDesc, url: url(s.id),
        areaServed: C.cities.map((c) => ({ '@type': 'City', name: c })),
        provider: { '@type': 'MedicalBusiness', name: 'HealthMitra Medicare', telephone: phone, url: `${SITE}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: t, item: url(s.id) } ] },
      { '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${url(s.id)}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${url(s.id)}" />
<meta property="og:image" content="${SITE}/assets/og-image.png" />
<link rel="icon" type="image/svg+xml" href="${BASE}assets/healthmitra-mark.svg" />
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
:root{--fg:#0a0a0a;--mut:#555;--line:#e5e5e5}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:var(--fg);line-height:1.6;background:#fff}
a{color:inherit}.w{max-width:860px;margin:0 auto;padding:0 20px}
header{border-bottom:1px solid var(--line)}header .w{display:flex;justify-content:space-between;align-items:center;height:64px}
.logo{font-weight:700;text-decoration:none}nav a{margin-left:18px;font-size:14px;color:var(--mut);text-decoration:none}
.crumb{font-size:13px;color:var(--mut);margin:28px 0 8px}h1{font-size:clamp(30px,5vw,46px);line-height:1.15;margin:0 0 16px;letter-spacing:-.02em}
h2{font-size:24px;margin:40px 0 12px}.lead{font-size:18px;color:var(--mut)}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0}.btn{display:inline-block;padding:12px 22px;border-radius:999px;font-weight:600;text-decoration:none;border:1px solid var(--fg)}
.btn.p{background:var(--fg);color:#fff}ul.f{padding-left:20px}ul.f li{margin:6px 0}
details{border-bottom:1px solid var(--line);padding:14px 0}summary{font-weight:600;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;padding:0;list-style:none}.grid a{display:block;padding:14px;border:1px solid var(--line);border-radius:12px;text-decoration:none}
footer{margin-top:56px;border-top:1px solid var(--line);padding:24px 0;font-size:14px;color:var(--mut)}
</style>
</head>
<body>
<header><div class="w"><a class="logo" href="${BASE}">HealthMitra Medicare</a><nav><a href="${BASE}#services">Services</a><a href="${BASE}#contact">Contact</a></nav></div></header>
<main class="w">
<p class="crumb"><a href="${BASE}">Home</a> › ${esc(t)}</p>
<h1>${esc(h1)}</h1>
<p class="lead">${esc(s.shortDesc)}</p>
<div class="cta"><a class="btn p" href="tel:${phone}">Call ${esc(phone)}</a><a class="btn" href="${wa}?text=${encodeURIComponent(`Hi, I need ${t} in Surat`)}">WhatsApp us</a></div>
<h2>About our ${esc(t.toLowerCase())} service</h2>
<p>${esc(s.fullDesc)}</p>
<p>HealthMitra Medicare arranges ${esc(t.toLowerCase())} at home for families across Surat — Adajan, Vesu, Piplod, Varachha, Katargam, Rander, Pal and Athwa — and in Ahmedabad, so patients can recover in comfort without long hospital stays.</p>
${related.length ? `<h2>Families in Surat call us for</h2>\n<ul class="f">${related.map((r) => `<li>${esc(r[0].toUpperCase() + r.slice(1))}</li>`).join("")}</ul>\n` : ""}<h2>What's included</h2>
<ul class="f">${s.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
<h2>Frequently asked questions</h2>
${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
<h2>Other home care services in Surat</h2>
<ul class="grid">${others.map((o) => `<li><a href="${BASE}services/${o.id}/">${esc(o.title)}</a></li>`).join('')}</ul>
<div class="cta"><a class="btn p" href="tel:${phone}">Book ${esc(t.toLowerCase())} now</a></div>
</main>
<footer><div class="w">HealthMitra Medicare · Home nursing &amp; healthcare in Surat and Ahmedabad · <a href="tel:${phone}">${esc(phone)}</a></div></footer>
</body>
</html>`;
}

for (const s of services) {
  mkdirSync(`dist/services/${s.id}`, { recursive: true });
  writeFileSync(`dist/services/${s.id}/index.html`, page(s));
}

const urls = [`${SITE}/`, ...services.map((s) => url(s.id))];
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u, i) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq><priority>${i ? '0.8' : '1.0'}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`service pages: ${services.length} written`);
