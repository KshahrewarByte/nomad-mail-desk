# Content queue — one page per night

Rule for every page: only facts verified on a primary source this session, with source URL + checked date; unknowns marked Unknown. Anecdotes (Reddit/X) are labeled as such and never used as a provider fact.
Priority: P1 = do first (high intent, we already hold the facts), P2 = needs a few extra fetches, P3 = needs research that may not verify.
Type: GUIDE = hand-written in content/guides/, COMPARE = content/compare/<slug>.json + .html (template in build.mjs since 2026-12-03; see README), STATE = per-state template (not built yet).
Status: blank = not started; "Done YYYY-MM-DD → path" = published.

| # | Pri | Type | Page idea | What must be verified first | Status |
|---|-----|------|-----------|-----------------------------|--------|
| 1 | P1 | COMPARE | Traveling Mailbox vs Earth Class Mail (Virtual Mail) | Both already in data; add a side-by-side from providers.json | Done 2026-12-03 → /compare/traveling-mailbox-vs-earth-class-mail/ |
| 2 | P1 | COMPARE | Traveling Mailbox vs iPostal1 | iPostal1 forwarding fee currently Unknown — find official fee page (found 2026-12-04: services-pricing.php lists real-time shipping quotes, no separate handling fee; markup Unknown) | Done 2026-12-04 → /compare/traveling-mailbox-vs-ipostal1/ |
| 3 | P1 | COMPARE | Anytime Mailbox vs iPostal1 | Per-location price variance, sample 3 locations each | |
| 4 | P1 | GUIDE | What is a CMRA? USPS Form 1583 explained step by step | USPS DMM 508 §1.8, Form 1583 PDF, notary vs. online-ID options per provider | |
| 5 | P1 | GUIDE | Best virtual mailbox for small business LLC (registered agent vs mailbox) | Secretary of State rules on registered agent address; provider claims | |
| 6 | P1 | GUIDE | Cheapest virtual mailbox: what $10/month actually buys (fees stacked) | Build a worked cost example from sourced fees only | |
| 7 | P1 | USE CASE | Virtual mailbox for RVers and full-time travelers (non-SD) | Texas/Florida domicile requirements from state sites | |
| 8 | P1 | STATE | Florida domicile mail service for full-time travelers | FLHSMV residency docs; St. Brendan's Isle + Escapees FL facts | |
| 9 | P1 | STATE | Texas domicile mail service for full-time travelers | TxDMV rules; Escapees TX facts | |
| 10 | P2 | COMPARE | Escapees vs America's Mailbox (South Dakota) | America's Mailbox scan/forward fees currently Unknown | |
| 11 | P2 | USE CASE | Virtual mailbox for digital nomads | Provider international-forwarding fees; customs notes | |
| 12 | P2 | USE CASE | Virtual mailbox for military and deployed families | Compare with APO/FPO rules on usps.com | |
| 13 | P2 | USE CASE | Virtual mailbox for Amazon FBA / ecommerce sellers | Provider package-receiving policies; carrier restrictions | |
| 14 | P2 | USE CASE | Virtual mailbox for college students studying abroad | Parcel limits, forwarding costs | |
| 15 | P2 | GUIDE | Can you use a virtual mailbox address for a driver's license or voter registration? | State DMV/election pages (per-state; start with 3 states) | |
| 16 | P2 | GUIDE | Can I use a virtual address for the IRS / Social Security / USPS change of address? | IRS Form 8822, SSA, USPS pages | |
| 17 | P2 | GUIDE | Mail scanning privacy: who opens your mail and how long is it kept? | Each provider's privacy/retention policy text | |
| 18 | P2 | GUIDE | Check deposit by virtual mailbox: fees and limits compared | check_deposit facts; fill Unknowns for iPostal1/PostScan | |
| 19 | P2 | GUIDE | Virtual mailbox vs PO box vs UPS Store box vs home address | USPS PO box fees, UPS Store pricing pages | |
| 20 | P2 | GUIDE | Virtual mailbox vs registered agent: what is the difference? | State SOS pages | |
| 21 | P2 | COMPARE | PostScan Mail vs Anytime Mailbox | Needs PostScan location price samples | |
| 22 | P2 | COMPARE | US Global Mail vs Traveling Mailbox | Resolve US Global Mail monthly/annual ordering from checkout page | |
| 23 | P3 | STATE | Virtual mailbox in New York (best addresses, rules) | Provider location pages for NYC; NY rules | |
| 24 | P3 | STATE | Virtual mailbox in California | Provider location pages; CA SOS rules | |
| 25 | P3 | STATE | Virtual mailbox in Texas (Austin, Houston, Dallas) | Location pages per provider | |
| 26 | P3 | STATE | Virtual mailbox in Florida | Location pages per provider | |
| 27 | P3 | STATE | Virtual mailbox in Delaware / Wyoming for LLC formation | Provider addresses; formation rules | |
| 28 | P3 | STATE | Virtual mailbox in Nevada | Location pages | |
| 29 | P3 | GUIDE | Mail forwarding when you move abroad: USPS vs private forwarders | USPS forwarding limits (12 months etc.) from usps.com | |
| 30 | P3 | GUIDE | Glossary: PMB, CMRA, Form 1583, DMM 508, KYC address rule | Primary sources already cited in existing guides | |
| 31 | P3 | GUIDE | Provider price tracker (changelog of price changes) | Only meaningful after repeated checks; re-check monthly | |
| 32 | P3 | GUIDE | Do any virtual mailbox providers publish bank-acceptance stats? | Likely none; publish as "no data" if so | |

## Recurring maintenance (not new pages)
- Monthly: re-check every price/fee fact on provider pages; bump `checked` dates only for facts actually re-verified.
- Fill Unknowns on provider pages first — each one filled improves every page that uses it.
- Competition note: several review/comparison sites already exist for this niche; differentiation = sourced facts, dates, and honest unknowns.

## Using the queue
Add a template once (COMPARE/STATE), then each night is mostly data + one hand-written section. See `/workspace/mogul-site-notes/README.md`.
