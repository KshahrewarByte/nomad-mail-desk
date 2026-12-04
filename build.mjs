// Zero-dependency static site generator. Usage: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'public');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/providers.json'), 'utf8'));
const providers = data.providers;
const bySlug = Object.fromEntries(providers.map(p => [p.slug, p]));
const BASE = site.base_path || '';
const ABS = site.base_url.replace(/\/$/, '') + BASE;
const U = p => BASE + p;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const srcs = f => (Array.isArray(f.source) ? f.source : [f.source]).filter(Boolean);
const host = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };
const outbound = p => p.affiliate_url || p.url;
const outRel = p => p.affiliate_url ? 'sponsored nofollow noopener' : 'noopener';
const logoHtml = (() => { const parts = site.name.split(' '); const last = parts.pop(); return `<a class="logo" href="${U('/')}">${esc(parts.join(' '))} <span>${esc(last)}</span></a>`; })();

const FACT_ROWS = [
  ['starting_price', 'Starting price'],
  ['scan_fees', 'Scanning'],
  ['forwarding_fees', 'Forwarding'],
  ['check_deposit', 'Check deposit'],
  ['cmra_form_1583', 'CMRA / Form 1583'],
  ['bank_notes', 'Bank acceptance'],
  ['domicile', 'Domicile states'],
  ['locations', 'Locations'],
  ['terms', 'Terms'],
];

function cell(f, withDetail = false) {
  if (!f) return '<span class="unk">Unknown</span>';
  if (f.unknown) return '<span class="unk">Unknown</span>';
  return `${esc(f.short)}`;
}
function sourceLine(f) {
  const ss = srcs(f);
  const links = ss.map(s => `<a href="${esc(s)}" rel="noopener">${esc(host(s))}</a>`).join(', ');
  return `<span class="src">Source: ${links || 'n/a'} · checked ${esc(f.checked)}</span>`;
}

function layout({ path: pth, title, description, body, schema = [], noindex = false, crumbs = null, type = 'website' }) {
  const canonical = ABS + pth;
  const fullTitle = pth === '/' ? title : `${title} | ${site.name}`;
  const crumbSchema = crumbs ? [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: ABS + c.path }))
  }] : [];
  const footNote = site.affiliate_active
    ? 'Some links on this site are affiliate links; we may earn a commission if you sign up through them, at no cost to you. See our <a href="' + U('/affiliate-disclosure/') + '">affiliate disclosure</a>.'
    : 'We have no affiliate relationships active yet. If that changes, affiliate links will be labeled and explained on our <a href="' + U('/affiliate-disclosure/') + '">affiliate disclosure</a> page.';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta name="theme-color" content="#1f5f4a">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${U('/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${U('/style.css')}">
${[...schema, ...crumbSchema].map(jsonld).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site"><div class="wrap">
${logoHtml}
<nav class="main" aria-label="Main">
<a href="${U('/')}"${pth === '/' ? ' aria-current="page"' : ''}>Compare</a>
<a href="${U('/providers/')}"${pth === '/providers/' ? ' aria-current="page"' : ''}>Providers</a>
<a href="${U('/compare/')}"${pth.startsWith('/compare') ? ' aria-current="page"' : ''}>Head-to-head</a>
<a href="${U('/guides/')}"${pth.startsWith('/guides') ? ' aria-current="page"' : ''}>Guides</a>
<a href="${U('/about/')}"${pth === '/about/' ? ' aria-current="page"' : ''}>Methodology</a>
</nav></div></header>
<main id="main"><div class="wrap">
${crumbs ? `<div class="crumbs">${crumbs.map((c, i) => i < crumbs.length - 1 ? `<a href="${U(c.path)}">${esc(c.name)}</a>` : esc(c.name)).join(' › ')}</div>` : ''}
${body}
</div></main>
<footer class="site"><div class="wrap">
<div class="cols">
<div class="disc"><strong>${esc(site.name)}</strong> — independent, fact-checked comparisons. Facts are tied to a source URL and a last-checked date; anything we could not verify is marked <span class="unk">Unknown</span>.<br><br>${footNote}</div>
<div><a href="${U('/affiliate-disclosure/')}">Affiliate disclosure</a><br><a href="${U('/about/')}">About &amp; methodology</a><br><a href="${U('/guides/')}">Guides</a><br><a href="${U('/sitemap.xml')}">Sitemap</a></div>
</div>
<p style="margin-top:18px">Not legal, tax or financial advice. Provider prices and policies change; always confirm on the provider's site. Data last checked ${esc(site.checked_date)}.</p>
</div></footer>
</body></html>`;
}

// ---------- tables ----------
function comparisonTable() {
  const head = ['Provider', 'Starting price', 'Scanning', 'Forwarding', 'Check deposit', 'CMRA / Form 1583', 'Domicile', 'Locations'];
  const keys = ['starting_price', 'scan_fees', 'forwarding_fees', 'check_deposit', 'cmra_form_1583', 'domicile', 'locations'];
  const rows = providers.map(p => `<tr><th scope="row"><a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a></th>${keys.map(k => `<td>${cell(p.facts[k])}</td>`).join('')}</tr>`).join('\n');
  return `<div class="tablewrap" role="region" aria-label="Provider comparison table" tabindex="0"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function guideTable(kind) {
  if (kind === 'bank') {
    const rows = providers.map(p => { const f = p.facts.bank_notes; return `<tr><th scope="row"><a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a></th><td>${f.unknown ? '<span class="unk">Unknown</span>' : esc(f.detail)}${sourceLine(f)}</td></tr>`; }).join('');
    return `<div class="tablewrap"><table><thead><tr><th scope="col">Provider</th><th scope="col">What its pages say about banks</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  if (kind === 'domicile') {
    const rows = providers.filter(p => ['america-s-mailbox', 'americas-mailbox', 'escapees-mail-service'].includes(p.slug)).map(p => { const f = p.facts.domicile; return `<tr><th scope="row"><a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a></th><td>${esc(p.facts.starting_price.short)}</td><td>${esc(f.detail)}${sourceLine(f)}</td></tr>`; }).join('');
    return `<div class="tablewrap"><table><thead><tr><th scope="col">Provider</th><th scope="col">Starting price</th><th scope="col">South Dakota details (from the provider)</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  if (kind === 'expat') {
    const rows = providers.map(p => { const a = p.facts.forwarding_fees, b = p.facts.check_deposit; return `<tr><th scope="row"><a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a></th><td>${a.unknown ? '<span class="unk">Unknown</span>' : esc(a.short)}<span class="sub">${a.unknown ? '' : esc(a.detail)}</span></td><td>${b.unknown ? '<span class="unk">Unknown</span>' : esc(b.short)}<span class="sub">${b.unknown ? '' : esc(b.detail)}</span></td></tr>`; }).join('');
    return `<div class="tablewrap"><table><thead><tr><th scope="col">Provider</th><th scope="col">Forwarding fees</th><th scope="col">Check deposit</th></tr></thead><tbody>${rows}</tbody></table></div><p class="meta">Source for each row: the provider's pages listed on its provider page (checked ${esc(site.checked_date)}).</p>`;
  }
  throw new Error('unknown table ' + kind);
}
function tokens(html) {
  return html
    .replace(/\{\{p:([a-z0-9-]+)\}\}/g, (_, s) => { if (!bySlug[s]) throw new Error('bad provider token ' + s); return `<a href="${U('/providers/' + s + '/')}">${esc(bySlug[s].name)}</a>`; })
    .replace(/\{\{table:([a-z]+)\}\}/g, (_, k) => guideTable(k))
    .replace(/\{\{u:(\/[^}]*)\}\}/g, (_, p) => U(p)); // site-internal link with base_path, e.g. {{u:/guides/x/}}
}

// ---------- pages ----------
const pages = []; // {path, lastmod}
function write(rel, html) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
function addPage(pth, html, lastmod = site.checked_date, indexable = true) {
  write(pth === '/' ? 'index.html' : pth.replace(/^\//, '') + 'index.html', html);
  if (indexable) pages.push({ path: pth, lastmod });
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'static/style.css'), path.join(OUT, 'style.css'));
fs.copyFileSync(path.join(ROOT, 'static/favicon.svg'), path.join(OUT, 'favicon.svg'));

// guides
const guides = fs.readdirSync(path.join(ROOT, 'content/guides')).filter(f => f.endsWith('.json')).map(f => {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/guides', f), 'utf8'));
  meta.body = fs.readFileSync(path.join(ROOT, 'content/guides', f.replace('.json', '.html')), 'utf8');
  return meta;
}).sort((a, b) => a.slug.localeCompare(b.slug));

// head-to-head comparisons: content/compare/<slug>.json (metadata + providers[2..n]) + <slug>.html (hand-written section).
// The side-by-side tables, plans, unknowns, schema, index and sitemap entries are generated from data/providers.json.
const COMPARE_DIR = path.join(ROOT, 'content/compare');
const compares = (fs.existsSync(COMPARE_DIR) ? fs.readdirSync(COMPARE_DIR) : []).filter(f => f.endsWith('.json')).map(f => {
  const meta = JSON.parse(fs.readFileSync(path.join(COMPARE_DIR, f), 'utf8'));
  const bodyFile = path.join(COMPARE_DIR, f.replace('.json', '.html'));
  meta.body = fs.existsSync(bodyFile) ? fs.readFileSync(bodyFile, 'utf8') : '';
  meta.ps = (meta.providers || []).map(s => { if (!bySlug[s]) throw new Error(`compare ${meta.slug}: unknown provider ${s}`); return bySlug[s]; });
  if (meta.ps.length < 2) throw new Error(`compare ${meta.slug}: needs at least 2 providers`);
  return meta;
}).sort((a, b) => a.slug.localeCompare(b.slug));
const compareCard = c => `<a class="card" style="text-decoration:none;color:inherit" href="${U('/compare/' + c.slug + '/')}"><h3>${esc(c.h1)}</h3><p>${esc(c.lede)}</p><p class="meta">Updated ${esc(c.updated)}</p></a>`;

// home
{
  const faq = [
    { q: 'What is a virtual mailbox?', a: 'A service that receives your postal mail at a street address, scans the envelope (and, on request, the contents), and lets you forward, shred or deposit items from an online account. Providers must collect a USPS Form 1583 from each customer because USPS treats them as commercial mail receiving agencies.' },
    { q: 'Why do some cells in the table say Unknown?', a: 'We only publish facts we verified on the provider\'s own pages on the date shown. If a page did not state a fee or policy, we show Unknown rather than guess.' },
    { q: 'Do banks accept virtual mailbox addresses?', a: 'It depends on the bank. The federal ID rule does not mention mailbox services and no provider we checked guarantees acceptance. See our guide for what is verified.' }
  ];
  const body = `
<h1>Compare virtual mailbox and mail forwarding services — only verified facts</h1>
<p class="lede">Prices, scan and forwarding fees, Form 1583 steps and domicile support for nine providers. Every fact links to the provider page it came from, with the date we checked it. If we could not verify something, it says <span class="unk">Unknown</span>.</p>
<div class="notice">Starting prices are <strong>not like-for-like</strong>: some are monthly, some annual, and several (Anytime Mailbox, iPostal1, PostScan Mail, US Global Mail) vary by address. Open a provider page for the details behind each cell. ${site.affiliate_active ? 'Some links are affiliate links; see the <a href="' + U('/affiliate-disclosure/') + '">disclosure</a>.' : 'We have no active affiliate relationships yet; see the <a href="' + U('/affiliate-disclosure/') + '">disclosure</a>.'}</div>
<h2>Provider comparison</h2>
${comparisonTable()}
<p class="meta">Data last checked ${esc(site.checked_date)}. Scroll the table sideways on small screens.</p>
${compares.length ? `<h2>Head-to-head comparisons</h2>
<div class="cards">${compares.map(compareCard).join('')}</div>` : ''}
<h2>Start with a guide</h2>
<div class="cards">${guides.map(g => `<a class="card" style="text-decoration:none;color:inherit" href="${U('/guides/' + g.slug + '/')}"><h3>${esc(g.h1)}</h3><p>${esc(g.lede)}</p></a>`).join('')}</div>
<h2>Provider pages</h2>
<div class="cards">${providers.map(p => `<a class="card" style="text-decoration:none;color:inherit" href="${U('/providers/' + p.slug + '/')}"><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p><p><strong>${esc(cell(p.facts.starting_price).replace(/<[^>]+>/g, ''))}</strong></p></a>`).join('')}</div>
<h2>Frequently asked questions</h2>
${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
`;
  addPage('/', layout({
    path: '/', title: 'Virtual Mailbox & Mail Forwarding Comparison — Verified Prices and Fees',
    description: 'Compare nine virtual mailbox and mail forwarding services: starting prices, scan and forwarding fees, Form 1583, domicile support. Every fact sourced and dated; unknowns marked.',
    body,
    schema: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: ABS + '/', description: site.tagline, inLanguage: 'en-US' },
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Virtual mailbox and mail forwarding providers', itemListElement: providers.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: ABS + '/providers/' + p.slug + '/' })) },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
    ]
  }));
}

// providers index
{
  const body = `<h1>Virtual mailbox and mail forwarding providers</h1>
<p class="lede">Nine providers, each with a fact sheet. Click a name for plans, fees, what we verified and what we could not.</p>
<div class="cards">${providers.map(p => `<a class="card" style="text-decoration:none;color:inherit" href="${U('/providers/' + p.slug + '/')}"><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p><div class="tags">${p.best_for.map(b => `<span>${esc(b)}</span>`).join('')}</div></a>`).join('')}</div>`;
  addPage('/providers/', layout({ path: '/providers/', title: 'Virtual Mailbox Providers Compared', description: 'Fact sheets for nine virtual mailbox and mail forwarding providers with sourced prices, fees and unknowns marked.', body, crumbs: [{ name: 'Home', path: '/' }, { name: 'Providers', path: '/providers/' }] }));
}

// provider pages
for (const p of providers) {
  const unknowns = FACT_ROWS.filter(([k]) => p.facts[k].unknown).map(([k, label]) => `<li><strong>${esc(label)}:</strong> ${esc(p.facts[k].detail.replace(/^Not stated on the page\(s\) we checked: /, ''))}</li>`).join('');
  const factRows = FACT_ROWS.map(([k, label]) => { const f = p.facts[k]; return `<tr><th scope="row">${esc(label)}</th><td>${f.unknown ? '<span class="unk">Unknown</span> <span class="meta">' + esc(f.detail) + '</span>' : '<strong>' + esc(f.short) + '</strong><br>' + esc(f.detail)}${sourceLine(f)}</td></tr>`; }).join('');
  const plans = `<div class="tablewrap"><table><thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">What the page lists</th></tr></thead><tbody>${p.plans.list.map(pl => `<tr><th scope="row">${esc(pl.name)}</th><td>${esc(pl.price)}</td><td>${esc(pl.includes)}</td></tr>`).join('')}</tbody></table></div><p class="src">Source: <a href="${esc(p.plans.source)}" rel="noopener">${esc(host(p.plans.source))}</a> · checked ${esc(p.plans.checked)}</p>${p.plans.footnote ? `<p class="meta">${esc(p.plans.footnote)}</p>` : ''}`;
  const body = `
<h1>${esc(p.name)}: plans, fees and what we verified</h1>
<p class="lede">${esc(p.tagline)}</p>
<div class="tags">${p.best_for.map(b => `<span>${esc(b)}</span>`).join('')}</div>
<p><a class="btn" href="${esc(outbound(p))}" rel="${outRel(p)}" target="_blank">Visit ${esc(p.name)}</a> <span class="meta">${p.affiliate_url ? 'Affiliate link — see disclosure.' : 'Plain provider link (no affiliate relationship yet).'}</span></p>
<h2>Plans</h2>${plans}
<h2>Fact sheet</h2>
<div class="tablewrap"><table class="facts"><tbody>${factRows}</tbody></table></div>
${p.other_notes.length ? `<h2>Other notes</h2><ul>${p.other_notes.map(n => `<li>${esc(n.text)} <span class="src">Source: <a href="${esc(n.source)}" rel="noopener">${esc(host(n.source))}</a></span></li>`).join('')}</ul>` : ''}
<h2>What we could not verify</h2>
${unknowns ? `<ul>${unknowns}</ul>` : '<p>Nothing on our checklist was left unverified.</p>'}
<h2>Check before you sign up</h2>
<ul>${p.check_before_signup.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
<p class="meta">All facts on this page were checked on ${esc(data.checked)} from the provider's own pages unless a different source is shown. Providers change prices without notice. See our <a href="${U('/about/')}">methodology</a> and <a href="${U('/affiliate-disclosure/')}">affiliate disclosure</a>.</p>
${(() => { const cs = compares.filter(c => c.providers.includes(p.slug)); return cs.length ? `<h2>Head-to-head</h2><ul>${cs.map(c => `<li><a href="${U('/compare/' + c.slug + '/')}">${esc(c.h1)}</a></li>`).join('')}</ul>` : ''; })()}
<p>Compare with the others: <a href="${U('/')}">full comparison table</a>.</p>`;
  addPage(`/providers/${p.slug}/`, layout({
    path: `/providers/${p.slug}/`, title: `${p.name} Review: Plans, Fees & Verified Facts`,
    description: `${p.name}: ${p.facts.starting_price.short} starting price, scanning and forwarding fees, Form 1583, domicile and bank notes — each sourced and dated, unknowns marked.`,
    body, crumbs: [{ name: 'Home', path: '/' }, { name: 'Providers', path: '/providers/' }, { name: p.name, path: `/providers/${p.slug}/` }],
    schema: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: `${p.name}: plans, fees and verified facts`, url: ABS + `/providers/${p.slug}/`, dateModified: data.checked, inLanguage: 'en-US', about: { '@type': 'Organization', name: p.name, url: p.url } }]
  }), data.checked);
}

// guides index + pages
addPage('/guides/', layout({
  path: '/guides/', title: 'Virtual Mailbox Guides', description: 'Guides on banks and virtual mailbox addresses, South Dakota domicile mail services for RVers, and virtual mailboxes for expats — sourced and dated.',
  body: `<h1>Guides</h1><p class="lede">Long-form answers built on the same sourced data as the comparison table.</p><div class="cards">${guides.map(g => `<a class="card" style="text-decoration:none;color:inherit" href="${U('/guides/' + g.slug + '/')}"><h3>${esc(g.h1)}</h3><p>${esc(g.lede)}</p><p class="meta">Updated ${esc(g.updated)}</p></a>`).join('')}</div>`,
  crumbs: [{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides/' }]
}));
for (const g of guides) {
  const body = `<article class="prose"><h1>${esc(g.h1)}</h1><p class="lede">${esc(g.lede)}</p><p class="meta">Published ${esc(g.published)} · Updated ${esc(g.updated)} · ${site.affiliate_active ? 'Contains affiliate links' : 'No affiliate links on this page'}</p>${tokens(g.body)}
${g.faq && g.faq.length ? `<h2>FAQ</h2>${g.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}` : ''}</article>`;
  const schema = [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.description, datePublished: g.published, dateModified: g.updated, inLanguage: 'en-US', mainEntityOfPage: ABS + '/guides/' + g.slug + '/', author: { '@type': 'Organization', name: site.name }, publisher: { '@type': 'Organization', name: site.name } }];
  if (g.faq && g.faq.length) schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  addPage(`/guides/${g.slug}/`, layout({ path: `/guides/${g.slug}/`, title: g.title, description: g.description, body, schema, type: 'article', crumbs: [{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides/' }, { name: g.h1, path: `/guides/${g.slug}/` }] }), g.updated);
}

// compare index + pages (modelled on the guides loop)
if (compares.length) addPage('/compare/', layout({
  path: '/compare/', title: 'Head-to-Head Virtual Mailbox Comparisons', description: 'Side-by-side virtual mailbox comparisons built only from facts checked on each provider\'s own pages, with sources, dates and unknowns marked.',
  body: `<h1>Head-to-head comparisons</h1><p class="lede">Two providers side by side, using the same sourced and dated facts as the main table, plus a worked cost example.</p><div class="cards">${compares.map(compareCard).join('')}</div>`,
  crumbs: [{ name: 'Home', path: '/' }, { name: 'Head-to-head', path: '/compare/' }]
}));
for (const c of compares) {
  const ps = c.ps;
  const rowsSpec = c.rows ? FACT_ROWS.filter(([k]) => c.rows.includes(k)) : FACT_ROWS;
  const factCell = f => !f || f.unknown ? `<span class="unk">Unknown</span><span class="sub">${esc(f ? f.detail : '')}</span>${f ? sourceLine(f) : ''}` : `<strong>${esc(f.short)}</strong><span class="sub">${esc(f.detail)}</span>${sourceLine(f)}`;
  const side = `<div class="tablewrap" role="region" aria-label="Side-by-side comparison" tabindex="0"><table><thead><tr><th scope="col">Fact</th>${ps.map(p => `<th scope="col"><a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a></th>`).join('')}</tr></thead><tbody>${rowsSpec.map(([k, label]) => `<tr><th scope="row">${esc(label)}</th>${ps.map(p => `<td>${factCell(p.facts[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const plans = ps.map(p => `<h3>${esc(p.name)}</h3><div class="tablewrap"><table><thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">What the page lists</th></tr></thead><tbody>${p.plans.list.map(pl => `<tr><th scope="row">${esc(pl.name)}</th><td>${esc(pl.price)}</td><td>${esc(pl.includes)}</td></tr>`).join('')}</tbody></table></div><p class="src">Source: <a href="${esc(p.plans.source)}" rel="noopener">${esc(host(p.plans.source))}</a> · checked ${esc(p.plans.checked)}</p>`).join('');
  const notes = ps.filter(p => p.other_notes && p.other_notes.length).map(p => `<h3>${esc(p.name)}</h3><ul>${p.other_notes.map(n => `<li>${esc(n.text)} <span class="src">Source: <a href="${esc(n.source)}" rel="noopener">${esc(host(n.source))}</a>${n.checked ? ' · checked ' + esc(n.checked) : ''}</span></li>`).join('')}</ul>`).join('');
  const unknowns = ps.flatMap(p => rowsSpec.filter(([k]) => p.facts[k].unknown).map(([k, label]) => `<li><strong>${esc(p.name)} — ${esc(label)}:</strong> ${esc(p.facts[k].detail.replace(/^Not stated on the page\(s\) we checked: /, ''))} (checked ${esc(p.facts[k].checked)})</li>`)).join('');
  const buttons = ps.map(p => `<a class="btn${p === ps[0] ? '' : ' alt'}" href="${esc(outbound(p))}" rel="${outRel(p)}" target="_blank">Visit ${esc(p.name)}</a>`).join(' ');
  const body = `<article class="prose" style="max-width:none"><h1>${esc(c.h1)}</h1><p class="lede">${esc(c.lede)}</p><p class="meta">Published ${esc(c.published)} · Updated ${esc(c.updated)} · ${ps.some(p => p.affiliate_url) ? 'Contains affiliate links — see disclosure' : 'No affiliate links on this page'}</p>
<h2>Side by side</h2>${side}
<p class="meta">Each cell shows the provider's own wording, its source page and the date we checked it. Scroll sideways on small screens.</p>
${tokens(c.body)}
<h2>Plans as listed</h2>${plans}
${notes ? `<h2>Other verified notes</h2>${notes}` : ''}
<h2>What we could not verify</h2>${unknowns ? `<ul>${unknowns}</ul>` : '<p>Nothing on our checklist was left unverified.</p>'}
<p>${buttons}</p><p class="meta">${ps.some(p => p.affiliate_url) ? 'Some of these are affiliate links; see the <a href="' + U('/affiliate-disclosure/') + '">disclosure</a>.' : 'Plain provider links (no affiliate relationship).'} Full fact sheets: ${ps.map(p => `<a href="${U('/providers/' + p.slug + '/')}">${esc(p.name)}</a>`).join(' · ')} · <a href="${U('/')}">all providers</a>.</p>
${c.faq && c.faq.length ? `<h2>FAQ</h2>${c.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}` : ''}</article>`;
  const schema = [{ '@context': 'https://schema.org', '@type': 'Article', headline: c.h1, description: c.description, datePublished: c.published, dateModified: c.updated, inLanguage: 'en-US', mainEntityOfPage: ABS + '/compare/' + c.slug + '/', author: { '@type': 'Organization', name: site.name }, publisher: { '@type': 'Organization', name: site.name }, about: ps.map(p => ({ '@type': 'Organization', name: p.name, url: p.url })) }];
  if (c.faq && c.faq.length) schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: c.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  addPage(`/compare/${c.slug}/`, layout({ path: `/compare/${c.slug}/`, title: c.title, description: c.description, body, schema, type: 'article', crumbs: [{ name: 'Home', path: '/' }, { name: 'Head-to-head', path: '/compare/' }, { name: c.h1, path: `/compare/${c.slug}/` }] }), c.updated);
}

// affiliate disclosure
{
  const programs = providers.filter(p => p.affiliate_program && p.affiliate_program.source);
  const body = `<article class="prose"><h1>Affiliate disclosure</h1>
<p class="lede">How this site makes money, and how that does and does not affect what you read.</p>
<h2>Current status</h2>
${site.affiliate_active ? '<p>Some links on this site are <strong>affiliate links</strong>. If you click one and sign up or buy, the provider may pay us a commission at no extra cost to you. Links that are affiliate links are marked <code>rel="sponsored"</code> and sit next to a note saying so.</p>' : '<p>As of ' + esc(site.checked_date) + ' we have <strong>not joined any affiliate or referral program</strong>. Outbound links go to the plain provider website. This site is built so that we can add affiliate links later; when we do, this page will be updated first, affected links will be labeled, and the footer note will change.</p>'}
<h2>Our rules</h2>
<ul>
<li>Commissions never change a fact in a table. Every fact comes from a source we link, with the date checked; unknowns are shown as unknown.</li>
<li>We list providers whether or not they have an affiliate program.</li>
<li>We will not publish fabricated reviews, ratings or testimonials.</li>
<li>Where a provider's affiliate terms limit how we can promote it (for example, restrictions on paid ads), we follow them.</li>
</ul>
<h2>Why disclose</h2>
<p>In the United States the Federal Trade Commission expects clear disclosure of material connections between a publisher and the companies it recommends. This page and the footer note on every page are our disclosure.</p>
<p class="meta">Last updated ${esc(site.checked_date)}.</p></article>`;
  addPage('/affiliate-disclosure/', layout({ path: '/affiliate-disclosure/', title: 'Affiliate Disclosure', description: 'How ' + site.name + ' earns money, our current affiliate status and the rules we follow so commissions never change the facts we publish.', body, crumbs: [{ name: 'Home', path: '/' }, { name: 'Affiliate disclosure', path: '/affiliate-disclosure/' }] }));
}

// about / methodology
{
  const body = `<article class="prose"><h1>About and methodology</h1>
<p class="lede">${esc(site.name)} compares virtual mailbox and mail forwarding services using only facts we can point to.</p>
<h2>What we publish</h2>
<p>For each provider we record starting price, plans, scanning and forwarding fees, check deposit, CMRA / Form 1583 steps, what the provider says about banks, domicile support, locations and terms. Each recorded fact stores: the value, the exact page it came from, and the date we checked.</p>
<h2>How we check</h2>
<ol>
<li>We open the provider's own pricing, FAQ and policy pages (not third-party summaries) on the date shown.</li>
<li>We copy what the page says. We do not estimate, average or fill gaps.</li>
<li>If a page does not state something, the fact is marked <span class="unk">Unknown</span> and listed under "What we could not verify" on the provider page.</li>
<li>Rules and law (USPS, federal bank ID rule, state driver licensing) are cited to the primary source.</li>
</ol>
<h2>Things we do not do</h2>
<ul><li>We do not publish search-volume, traffic or earnings numbers. </li><li>We do not rank providers with invented scores or star ratings.</li><li>Community posts (Reddit, X) are labeled as anecdotes and are never used as the source for a provider fact.</li></ul>
<h2>Known limits</h2>
<ul>
<li>Several providers (Anytime Mailbox, iPostal1, PostScan Mail, US Global Mail) vary price and fees by address. We show the headline or generic plan and say so.</li>
<li>Pages change. Check the provider before you buy; the date beside each fact tells you how stale it may be.</li>
<li>Some provider pages blocked our automated fetcher; for those we say so on the provider page.</li>
</ul>
<h2>Corrections</h2>
<p>${site.contact_email ? 'Spotted something out of date? Email <a href="mailto:' + esc(site.contact_email) + '">' + esc(site.contact_email) + '</a> with the page URL and a source.' : 'A public contact address is coming soon.'}</p>
<h2>How we make money</h2>
<p>See the <a href="${U('/affiliate-disclosure/')}">affiliate disclosure</a>.</p>
<p class="meta">Data last checked ${esc(site.checked_date)}.</p></article>`;
  addPage('/about/', layout({ path: '/about/', title: 'About & Methodology', description: 'How ' + site.name + ' verifies virtual mailbox provider facts: primary sources only, a last-checked date on every fact, and unknowns marked instead of guessed.', body, crumbs: [{ name: 'Home', path: '/' }, { name: 'Methodology', path: '/about/' }] }));
}

// 404
write('404.html', layout({ path: '/404.html', title: 'Page not found', description: 'The page you requested was not found. Use the comparison table or the guides to find virtual mailbox facts.', noindex: true, body: `<h1>Page not found</h1><p>Try the <a href="${U('/')}">comparison table</a> or the <a href="${U('/guides/')}">guides</a>.</p>` }));

// sitemap + robots
const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `  <url><loc>${ABS}${p.path}</loc><lastmod>${p.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
write('sitemap.xml', sm);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ABS}/sitemap.xml\n`);
console.log(`built ${pages.length} indexable pages -> ${path.relative(ROOT, OUT)}/`);
