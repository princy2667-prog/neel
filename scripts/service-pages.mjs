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

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (id) => `${SITE}/services/${id}/`;
const phone = `+91${C.phone}`;
const wa = `https://wa.me/${C.whatsapp}`;

function page(s) {
  const t = s.title.replace(/ in Surat$/i, '');
  const title = `${t} in Surat | 24/7 at Home – HealthMitra Medicare`;
  const desc = `${s.shortDesc} Book ${t.toLowerCase()} at home in Surat and Ahmedabad. Call ${phone} or WhatsApp HealthMitra Medicare.`.slice(0, 300);
  const faqs = [
    [`Do you provide ${t.toLowerCase()} in all areas of Surat?`, `Yes. HealthMitra Medicare provides ${t.toLowerCase()} at home across Surat, including Adajan, Vesu, Piplod, Varachha, Katargam, Rander, Pal and Athwa, and also in Ahmedabad.`],
    [`How quickly can ${t.toLowerCase()} start?`, `Call or WhatsApp us on ${phone}. We discuss the patient's needs and arrange care as soon as a suitable caregiver is available, often the same day.`],
    [`Is ${t.toLowerCase()} available 24 hours?`, `Yes. Care can be arranged for day shifts, night shifts or round-the-clock 24-hour support, depending on what the patient needs.`],
  ];
  const others = services.filter((o) => o.id !== s.id);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', name: `${t} in Surat`, serviceType: t, description: s.fullDesc, url: url(s.id),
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
<h1>${esc(t)} in Surat</h1>
<p class="lead">${esc(s.shortDesc)}</p>
<div class="cta"><a class="btn p" href="tel:${phone}">Call ${esc(phone)}</a><a class="btn" href="${wa}?text=${encodeURIComponent(`Hi, I need ${t} in Surat`)}">WhatsApp us</a></div>
<h2>About our ${esc(t.toLowerCase())} service</h2>
<p>${esc(s.fullDesc)}</p>
<p>HealthMitra Medicare arranges ${esc(t.toLowerCase())} at home for families across Surat — Adajan, Vesu, Piplod, Varachha, Katargam, Rander, Pal and Athwa — and in Ahmedabad, so patients can recover in comfort without long hospital stays.</p>
<h2>What's included</h2>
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
