// Validates data integrity and internal links in public/. Exit 1 on problems.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/providers.json'), 'utf8'));
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const errs = [];
const REQUIRED = ['starting_price', 'scan_fees', 'forwarding_fees', 'check_deposit', 'cmra_form_1583', 'bank_notes', 'domicile', 'locations', 'terms'];
const dateRe = /^\d{4}-\d{2}-\d{2}$/;
for (const p of data.providers) {
  for (const k of REQUIRED) {
    const f = p.facts[k];
    if (!f) { errs.push(`${p.slug}: missing fact ${k}`); continue; }
    const s = Array.isArray(f.source) ? f.source : [f.source];
    if (!s.length || s.some(x => !/^https?:\/\//.test(x || ''))) errs.push(`${p.slug}.${k}: missing/invalid source`);
    if (!dateRe.test(f.checked || '')) errs.push(`${p.slug}.${k}: missing checked date`);
    if (!f.unknown && (!f.short || !f.detail)) errs.push(`${p.slug}.${k}: known fact needs short+detail`);
  }
  if (!p.plans || !p.plans.source || !dateRe.test(p.plans.checked || '')) errs.push(`${p.slug}: plans need source+checked`);
  if (p.affiliate_url && !/^https?:\/\//.test(p.affiliate_url)) errs.push(`${p.slug}: bad affiliate_url`);
}
if (site.affiliate_active && !data.providers.some(p => p.affiliate_url)) errs.push('site.affiliate_active is true but no provider has affiliate_url');
if (!site.affiliate_active && data.providers.some(p => p.affiliate_url)) errs.push('a provider has affiliate_url but site.affiliate_active is false (disclosure would be wrong)');
// internal links
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : f.endsWith('.html') && files.push(f); } })(PUB);
const base = site.base_path || '';
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  if (/\{\{/.test(html)) errs.push(`${path.relative(PUB, f)}: unresolved {{token}}`);
  if (!/<title>[^<]{10,}/.test(html) || !/name="description" content="[^"]{50,}/.test(html) || !/rel="canonical"/.test(html)) errs.push(`${path.relative(PUB, f)}: weak/missing title, description or canonical`);
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
    let u = m[1]; if (/^(https?:|mailto:|tel:)/.test(u)) continue;
    if (base && u.startsWith('/') && !u.startsWith(base + '/')) { errs.push(`${path.relative(PUB, f)}: internal link missing base_path ${m[1]}`); continue; }
    if (base && u.startsWith(base)) u = u.slice(base.length);
    if (!u.startsWith('/')) continue;
    let t = path.join(PUB, u); if (u.endsWith('/')) t = path.join(t, 'index.html');
    if (!fs.existsSync(t)) errs.push(`${path.relative(PUB, f)}: broken link ${m[1]}`);
  }
}
const sm = fs.readFileSync(path.join(PUB, 'sitemap.xml'), 'utf8');
if ((sm.match(/<loc>/g) || []).length < files.length - 1) errs.push('sitemap has fewer URLs than pages');
if (errs.length) { console.error('CHECK FAILED:\n - ' + errs.join('\n - ')); process.exit(1); }
console.log(`check ok: ${data.providers.length} providers, ${files.length} html files, ${(sm.match(/<loc>/g) || []).length} sitemap urls`);
