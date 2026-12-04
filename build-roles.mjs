#!/usr/bin/env node
// Builds role-specific copies of the home and About pages from index.html and about.html.
//   node build-roles.mjs        -> writes <slug>.html and aboutme-<slug>.html for every role below
// Rerun after any edit to index.html or about.html so the role pages pick it up.
// Every swap must match the source exactly the expected number of times, or the build stops,
// so a reworded source never ships a half-tailored page.
//
// Adding a role: copy the ecommerce block, change slug and copy, add the slug to ROLES in
// site-chrome.js (keeps nav links on the role pages), then run this script.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(dirname(fileURLToPath(import.meta.url)));

// ---------- Source strings shared by every role (must match index.html / about.html) ----------
const HOME_H1_LINE1 = 'Product owner with a designer’s taste.';
const HOME_H1_LINE2A = 'Hand me a problem, ';
const HOME_H1_LINE2B = 'I’ll ship the fix.';
const HOME_POINTS = '<li>5 years owning and designing products end to end</li><li>Industries: B2B tech consulting, e-commerce, public safety, travel booking, AI chatbot aggregators, e-publishing</li><li>Discovering what users need and what the business is aiming for</li><li>Prioritizing the roadmap with stakeholders</li><li>Shipping experiences that drove $1M+ in business impact</li>';
const HOME_LISTS = "leadProjects: this.mapWork(WORK.filter(p => p.lead), mobile), firstProjects: this.mapWork(WORK.filter(p => p.first && !p.lead), mobile), projects: this.mapWork(WORK.filter(p => !p.lead && !p.first), mobile), visualWork: VISUAL_WORK.map(v => ({ ...v, coverPos: v.coverPos || 'center' })),";
const ABOUT_H1 = '>Product Owner</span></h1>';
const ABOUT_BIO = /<p class="am-bio">[\s\S]*?<\/p>/g;

const ROLES = [
  {
    slug: 'ecommerce',
    title: 'UX/CX Designer',
    h1: ['UX/CX designer for e-commerce brands.', 'Hand me a funnel, ', 'I’ll fix the leaks.'],
    points: [
      '5 years designing digital products end to end, from first click to checkout',
      'Industries: beauty & wellness e-commerce, travel booking, B2B industrial buying, fashion retail, food & hospitality',
      'Finding where shoppers drop off with A/B tests, heatmaps and session recordings',
      'Designing high-converting landing pages, redesigning checkouts and running conversion rate optimization',
      'Lifted conversion rate 10.6% and drove $1M+ in revenue impact'
    ],
    // Case studies to show, in order, by link (from WORK or RESEARCH in index.html)
    projects: ['/ayurveda', '/frontier', '/intech', '/cafe-n'],
    // Extra exact-text swaps on the home page: [from, to, expected count]
    homeSwaps: [
      ["desc: 'As product owner and designer, I turned 21 interviews", "desc: 'As UX designer and product owner, I turned 21 interviews", 1]
    ],
    aboutH1: 'UX/CX Designer',
    hideJourney: true,
    // About bio: one intro line, then bullet points (HTML allowed, <strong> for emphasis)
    aboutIntro: 'I’m a <strong>UX designer</strong> with <strong>5+ years</strong> in e-commerce and digital products.',
    aboutPoints: [
      '<strong>The Ayurveda Experience, UX manager and lead:</strong> ran A/B tests, user interviews, heatmaps and session recordings to optimize the funnel, led a team of 5 designers and ran accessibility workshops',
      '<strong>7 product launches</strong> with the digital marketing team, plus prototyping an in-house product with the business and tech teams',
      '<strong>A push notification strategy</strong> I started, which raised app engagement and sales',
      '<strong>More recently at Haptiq, product designer:</strong> designed B2B e-commerce for industrial buyers and built the roadmap toward AI-assisted buying',
      '<strong>Visual design roots</strong> in fashion retail, beauty and e-commerce, so I understand the customer and design around them',
      '<strong>Strategy, UX and CX research and CRO</strong> are as much a part of my work as visuals. I design and build websites myself and I’m very pro-AI, using it to move faster'
    ],
    // Exact-text swaps on the About page: [from, to, expected count]
    aboutSwaps: [
      ["body: 'I can frame the problem, research it, design it, make it beautiful and build it. Fewer handoffs and less lost in translation.',",
       "body: 'I find where shoppers hesitate, design the fix, make it look good and test it live. Fewer handoffs and faster wins on conversion.',", 1],
      ["items: ['Research', 'Strategy', 'UX & UI', 'Visual design', 'Front-end', 'Accessibility'],",
       "items: ['CRO & A/B testing', 'Funnel analysis', 'UX & UI', 'Visual design', 'Front-end', 'Accessibility'],", 1],
      ["proof: '5+ years across B2B, e-commerce and consumer products.' };",
       "proof: '+10.6% conversion rate and $1M+ in revenue impact at The Ayurveda Experience.' };", 1]
    ]
  }
];

// ---------- Build ----------
function swap(src, from, to, expected, file) {
  const n = typeof from === 'string' ? src.split(from).length - 1 : (src.match(from) || []).length;
  if (n !== expected) throw new Error(`${file}: expected ${expected} match(es) for ${String(from).slice(0, 70)}…, found ${n}. Update build-roles.mjs to match the source.`);
  return typeof from === 'string' ? src.split(from).join(to) : src.replace(from, to);
}

function headTags(role, base) {
  return `<title>${base} · ${role.title}</title>\n<meta name="robots" content="noindex">\n<meta name="am-role" content="${role.slug}">`;
}

const home = readFileSync('index.html', 'utf8');
const about = readFileSync('about.html', 'utf8');

for (const r of ROLES) {
  const aboutUrl = `/aboutme-${r.slug}`;
  let h = home;
  const s = (from, to, n) => { h = swap(h, from, to, n, `${r.slug}.html`); };
  s('<title>Alka Mahapatra</title>', headTags(r, 'Alka Mahapatra'), 1);
  // Hero: the static first-paint shell and the live React hero both carry the copy
  s(HOME_H1_LINE1, r.h1[0], 2);
  s(HOME_H1_LINE2A, r.h1[1], 2);
  s(HOME_H1_LINE2B, r.h1[2], 2);
  s(HOME_POINTS, r.points.map(p => `<li>${p}</li>`).join(''), 2);
  // Projects: only the listed case studies, in the listed order, all as the same card
  s('const NAV_H = 120;', `const ROLE_WORK = ${JSON.stringify(r.projects)}.map(h => [...WORK, ...RESEARCH].find(p => p.href === h));\nconst NAV_H = 120;`, 1);
  s(HOME_LISTS, 'leadProjects: [], firstProjects: this.mapWork(ROLE_WORK, mobile), projects: [], visualWork: [],', 1);
  s('research: RESEARCH.filter(', 'research: [].filter(', 1);
  // Hide the undergrad archive bar
  s('<sc-if value="{{ isDesktop }}" hint-placeholder-val="{{ true }}">\n        <a href="https://www.alkamahapatra.space/more-projects"', '<sc-if value="{{ showArchive }}" hint-placeholder-val="{{ false }}">\n        <a href="https://www.alkamahapatra.space/more-projects"', 1);
  s('goWork: () =>', 'showArchive: false, goWork: () =>', 1);
  // In-page About link
  s("AMGo('/aboutme') : (window.location.href = '/aboutme')", `AMGo('${aboutUrl}') : (window.location.href = '${aboutUrl}')`, 1);
  for (const [from, to, n] of r.homeSwaps || []) s(from, to, n);
  for (const p of r.projects) if (!home.includes(`href: '${p}'`)) throw new Error(`index.html has no project with href '${p}'`);
  writeFileSync(`${r.slug}.html`, h);

  let a = about;
  const t = (from, to, n) => { a = swap(a, from, to, n, `aboutme-${r.slug}.html`); };
  t('<title>About Me | Alka Mahapatra</title>', headTags(r, 'About Me | Alka Mahapatra'), 1);
  t(ABOUT_H1, `>${r.aboutH1}</span></h1>`, 1);
  t(ABOUT_BIO, `<div class="am-bio"><p>${r.aboutIntro}</p><ul>${r.aboutPoints.map(p => `<li>${p}</li>`).join('')}</ul></div>`, 1);
  t('.am-bio strong{', '.am-bio p{margin:0 0 10px}.am-bio ul{margin:0;padding-left:1.25em;display:flex;flex-direction:column;gap:8px}.am-bio li::marker{color:var(--brand)}\n.am-bio strong{', 1);
  // Drop the "my journey" education & experience timeline
  if (r.hideJourney) t(/\n *<section aria-labelledby="jr-h"[\s\S]*?\n    <\/section>\n/g, '\n', 1);
  for (const [from, to, n] of r.aboutSwaps || []) t(from, to, n);
  writeFileSync(`aboutme-${r.slug}.html`, a);

  console.log(`built: /${r.slug} -> ${r.slug}.html, ${aboutUrl} -> aboutme-${r.slug}.html`);
}
