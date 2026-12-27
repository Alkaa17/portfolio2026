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
const HOME_H1_LINE1 = 'UX Strategist &amp; Visual Storyteller.';
const HOME_POINTS = '<li><strong>5 years</strong> designing websites, apps and B2B products for clients and in-house teams, with <strong>$1M+</strong> in business impact</li><li><strong>UX strategy:</strong> interviews, site maps, wireframes and testing that give every design decision a clear why</li><li><strong>Visual design:</strong> typography, brand identity, polished UI and design systems, crafted in Figma and Adobe Creative Suite</li>';
const HOME_LISTS = "leadProjects: this.mapWork(WORK.filter(p => p.lead), mobile), firstProjects: this.mapWork(WORK.filter(p => p.first && !p.lead), mobile), projects: this.mapWork(WORK.filter(p => !p.lead && !p.first), mobile), visualWork: VISUAL_WORK.map(v => ({ ...v, coverPos: v.coverPos || 'center' })),";
const ABOUT_H1 = '>UX/UI Designer</span></h1>';
const ABOUT_BIO = /<div class="am-now-row am-intro">[\s\S]*?<section class="am-now"[\s\S]*?<\/section>/g;

const ROLES = [
  {
    slug: 'ecommerce',
    title: 'UX/CX Designer',
    h1: ['UX/CX designer for e-commerce brands.', 'Hand me the goal, ', 'I’ll find growth.'],
    points: [
      '5 years designing digital products end to end, from first click to checkout',
      'Industries: beauty & wellness e-commerce, travel booking, B2B industrial buying, fashion retail, food & hospitality',
      'Running CRO with A/B tests, heatmaps and session recordings to build high-converting landing pages and checkouts',
      'Going beyond fixes: finding new ways to grow revenue, testing several ideas and pitching the winners',
      'Taking ideas live myself, from vendor calls to integration',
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
    // Skills shown as always-visible cards in place of the petal diagram, in this order.
    // tone: pink | sky | lemon | mint | tangerine | matcha
    aboutSkills: [
      { title: 'CRO & experimentation', tone: 'pink', tags: ['A/B testing', 'Funnel analysis', 'Heatmaps & recordings', 'GA4', 'Hotjar', 'Microsoft Clarity'],
        proof: '+10.6% conversion rate and $1M+ in revenue impact at The Ayurveda Experience' },
      { title: 'UX & CX research', tone: 'sky', tags: ['User interviews', 'Usability testing', 'Surveys', 'Journey mapping', 'Heuristic evaluation'],
        proof: 'M.S. in UX Research & Design, University of Michigan (GPA 4.0)' },
      { title: 'UX & UI design', tone: 'tangerine', tags: ['Landing pages', 'Checkout flows', 'User flows', 'Prototyping', 'Design systems', 'Figma'],
        proof: '7 product launches with the digital marketing team' },
      { title: 'Strategy & roadmaps', tone: 'lemon', tags: ['Prioritization', 'Success metrics & KPIs', 'Stakeholder workshops', 'Competitive analysis', 'Roadmaps'],
        proof: 'Roadmap toward AI-assisted buying for industrial buyers at Haptiq' },
      { title: 'Visual & brand design', tone: 'mint', tags: ['Typography', 'Brand & identity', 'Campaign & email creative', 'Photoshop', 'Illustrator'],
        proof: 'Bachelor of Design, NIFT Delhi · graphic designer in fashion retail' },
      { title: 'Build with AI', tone: 'matcha', tags: ['HTML/CSS', 'Claude Code', 'Cursor', 'Figma Make', 'v0', 'Lovable'],
        proof: 'I designed and built this portfolio myself with Claude Code' }
    ],
    aboutA11y: ['WCAG 2.2 AA', 'VoiceOver, NVDA & TalkBack', 'Axe audits', 'Accessibility workshops for my team'],
    // About bio: one intro line, then bullet points (HTML allowed, <strong> for emphasis)
    aboutIntro: 'I’m a <strong>UX designer</strong> with <strong>5+ years</strong> in e-commerce and digital products. I don’t wait for a brief. I find the <strong>core goal</strong>, try <strong>more than one way</strong> to reach it, test them and take the winner live.',
    aboutPoints: [
      '<strong>The Ayurveda Experience, UX manager and lead:</strong> ran A/B tests, user interviews, heatmaps and session recordings to optimize the funnel, led a team of 5 designers and ran accessibility workshops',
      '<strong>7 product launches</strong> with the digital marketing team, plus prototyping an in-house product with the business and tech teams',
      '<strong>A push notification strategy</strong> that was my own initiative: I pitched it, launched it and it raised app engagement and sales',
      '<strong>More recently at Haptiq, product designer:</strong> designed B2B e-commerce for industrial buyers and built the roadmap toward AI-assisted buying',
      '<strong>Visual design roots</strong> in fashion retail, beauty and e-commerce, so I understand the customer and design around them',
      '<strong>Strategy, UX and CX research and CRO</strong> are as much a part of my work as visuals. I design and build websites myself and I’m very pro-AI, using it to move faster'
    ],
    // Exact-text swaps on the About page: [from, to, expected count]
    aboutSwaps: [
      ["body: 'I can research it, structure it, make it beautiful, present it to clients and QA the build. Fewer handoffs and less lost in translation.',",
       "body: 'I find where shoppers hesitate, design the fix, make it look good and test it live. Fewer handoffs and faster wins on conversion.',", 1],
      ["items: ['Research', 'IA & UX', 'Visual design', 'Design systems', 'Client presentations', 'UX QA', 'Accessibility'],",
       "items: ['CRO & A/B testing', 'Funnel analysis', 'UX & UI', 'Visual design', 'Front-end', 'Accessibility'],", 1],
      ["proof: '5+ years across client consulting, start-ups and in-house teams.' };",
       "proof: '+10.6% conversion rate and $1M+ in revenue impact at The Ayurveda Experience.' };", 1]
    ]
  },
  {
    // Home is tailored; the About page changes only the title (bio, skills and journey match the main site).
    slug: 'research',
    title: 'UX Researcher',
    h1: ['UX researcher who finds the real “why”,', 'then guides teams to ', 'business impact.'],
    points: [
      '<strong>5 years</strong> researching and designing products end to end',
      '<strong>Industries:</strong> B2B tech consulting, e-commerce, public safety, travel booking, AI chatbot aggregators, e-publishing',
      'Finding where business goals and user problems meet, and the solution that serves both',
      'Fluent in <strong>30+ UX research methods</strong>, choosing the right one for each question',
      'Turning findings into fixes that drove <strong>$1M+</strong> in business impact'
    ],
    // Case studies, research-heaviest first (also hides visual work and the archive bar)
    projects: ['/poe', '/frontier', '/intech', '/ayurveda'],
    aboutH1: 'UX Researcher',
    // Walking figure on the About page: research tools in place of Figma, Pigcasso, Illustrator and Photoshop
    aboutSwaps: [
      // No ear flower
      [/<svg( aria-hidden="true")? viewBox="48 77 36 36"[\s\S]*?<\/svg>/g, '', 1],
      ["['figma', 74, 20, 22, 7]", "['zoom', 76, 20, 15, 7]", 1],
      ["['pigcasso', -6, 46, 28, -5], ['illustrator', 80, 60, 13, 6]", "['googledocs', 4, 50, 13, -5]", 1],
      ["['photoshop', 4, 16, 14, -7]", "['usertesting', 4, 16, 14, -7]", 1]
    ]
  },
  {
    slug: 'product-management',
    title: 'Product Manager',
    h1: ['Product manager with a designer’s eye.', 'Hand me a problem, ', 'I’ll ship the fix.'],
    points: [
      '<strong>5 years</strong> owning products end to end, from discovery to launch',
      '<strong>Industries:</strong> B2B tech consulting, e-commerce, public safety, travel booking, AI chatbot aggregators, e-publishing',
      'Running discovery with user interviews, usability tests and funnel data to find where user needs and business goals meet',
      'Turning insights into a <strong>prioritized roadmap</strong> with stakeholders, with success metrics set up front',
      'Working hands-on with engineering, marketing and design to take ideas live, from pitch to launch',
      'Shipping products that drove <strong>$1M+</strong> in business impact'
    ],
    // Case studies, strategy and roadmap work first
    projects: ['/intech', '/ayurveda', '/poe', '/frontier'],
    homeSwaps: [
      ["desc: 'As product owner and designer, I turned 21 interviews", "desc: 'As product owner, I turned 21 interviews", 1],
      ["org: 'CRO strategy · CX/UX & visual design · Team lead'", "org: 'CRO strategy · Experimentation · Team lead'", 1],
      ["desc: 'As UX designer, then UX manager of 5 designers, I redesigned landing pages, checkout and the app.", "desc: 'As UX manager leading 5 designers, I prioritized and A/B tested fixes across landing pages, checkout and the app.", 1],
      ["Issues turned up in 60% of tasks and became prioritized fixes", "Issues turned up in 60% of tasks, which I turned into prioritized fixes", 1]
    ],
    aboutH1: 'Product Manager',
    aboutSwaps: [
      ["body: 'I can research it, structure it, make it beautiful, present it to clients and QA the build. Fewer handoffs and less lost in translation.',",
       "body: 'I can frame the problem, research it, set the roadmap, design the solution and ship it with the team. Fewer handoffs and less lost in translation.',", 1],
      ["items: ['Research', 'IA & UX', 'Visual design', 'Design systems', 'Client presentations', 'UX QA', 'Accessibility'],",
       "items: ['Discovery', 'Roadmaps', 'Prioritization', 'Experimentation', 'UX & UI', 'Accessibility'],", 1]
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
  // Role headlines are longer than the main one, so they need a wider text column to clear the cards
  s('grid-template-columns:minmax(0,580px)', 'grid-template-columns:minmax(0,680px)', 2);
  // The main home page has a one-line headline; role pages add a second line (static shell, then real hero)
  s(`<h1><span>${HOME_H1_LINE1}</span></h1>`, `<h1><span>${r.h1[0]}</span><span class="hx-scr">${r.h1[1]}<em>${r.h1[2]}</em></span></h1>`, 1);
  s(`<span style="display:block">${HOME_H1_LINE1}</span></h1>`, `<span style="display:block">${r.h1[0]}</span><span class="hx-scr" style="display:block">${r.h1[1]}<span style="font:400 1.1em/1 var(--font-script);color:var(--brand)">${r.h1[2]}</span></span></h1>`, 1);
  // ...which leaves little room for the "limited edition!" jet, so that stays on the main home page only
  s(/<!-- le-jet: [\s\S]*?<!-- \/le-jet -->\n/g, '', 1);
  // Role pages keep the plain second line with only the end in script
  s('<span class="hx-scr"', '<span', 2);
  if (r.points) s(HOME_POINTS, r.points.map(p => `<li>${p}</li>`).join(''), 2);
  if (r.projects) {
    // Projects: only the listed case studies, in the listed order, all as the same card
    s('const NAV_H = 120;', `const ROLE_WORK = ${JSON.stringify(r.projects)}.map(h => [...WORK, ...RESEARCH].find(p => p.href === h));\nconst NAV_H = 120;`, 1);
    s(HOME_LISTS, 'leadProjects: [], firstProjects: this.mapWork(ROLE_WORK, mobile), projects: [], visualWork: [],', 1);
    s('research: RESEARCH.filter(', 'research: [].filter(', 1);
    // First-fold card stack: the same case studies, and preload the first one's cover
    s("const HERO_LIST = ['/intech', '/ayurveda', '/poe', '/frontier', '/ncci', '/cafe-n', 'https://canva.link/86hqehcb306thvz', 'https://canva.link/x5mskzh5zufzotv'];", `const HERO_LIST = ${JSON.stringify(r.projects)};`, 1);
    const cover = (home.match(new RegExp(`href: '${r.projects[0]}'[^\\n]*?photo: __res\\('([^']+)'\\)`)) || [])[1];
    if (!cover) throw new Error(`no cover photo for ${r.projects[0]} in index.html`);
    s('<link rel="preload" as="image" href="./assets/covers/intech-cover.jpg" fetchpriority="high">', `<link rel="preload" as="image" href="${cover}" fetchpriority="high">`, 1);
    // Hide the undergrad archive bar
    s('<sc-if value="{{ isDesktop }}" hint-placeholder-val="{{ true }}">\n        <a href="https://www.alkamahapatra.space/more-projects"', '<sc-if value="{{ showArchive }}" hint-placeholder-val="{{ false }}">\n        <a href="https://www.alkamahapatra.space/more-projects"', 1);
    s('goWork: () =>', 'showArchive: false, goWork: () =>', 1);
  }
  // In-page About link
  s("AMGo('/aboutme') : (window.location.href = '/aboutme')", `AMGo('${aboutUrl}') : (window.location.href = '${aboutUrl}')`, 1);
  for (const [from, to, n] of r.homeSwaps || []) s(from, to, n);
  for (const p of r.projects || []) if (!home.includes(`href: '${p}'`)) throw new Error(`index.html has no project with href '${p}'`);
  writeFileSync(`${r.slug}.html`, h);

  let a = about;
  const t = (from, to, n) => { a = swap(a, from, to, n, `aboutme-${r.slug}.html`); };
  t('<title>About Me | Alka Mahapatra</title>', headTags(r, 'About Me | Alka Mahapatra'), 1);
  t(ABOUT_H1, `>${r.aboutH1}</span></h1>`, 1);
  if (r.aboutIntro) {
    t(ABOUT_BIO, `<div class="am-bio"><p>${r.aboutIntro}</p><ul>${r.aboutPoints.map(p => `<li>${p}</li>`).join('')}</ul></div>`, 1);
    t('.am-bio strong{', '.am-bio p{margin:0 0 10px}.am-bio ul{margin:0;padding-left:1.25em;display:flex;flex-direction:column;gap:8px}.am-bio li::marker{color:var(--brand)}\n.am-bio strong{', 1);
  }
  // Replace the petal diagram with skill cards
  if (r.aboutSkills) {
    const TONE = { pink: 'var(--pink-300)', sky: 'var(--sky)', lemon: 'var(--lemon)', mint: 'var(--mint)', tangerine: 'var(--tangerine)', matcha: 'var(--olivine)' };
    const tag = (t, tone) => `<x-import component-from-global-scope="PinkWhimsyDesignSystem_dd5f68.Tag" tone="${tone}" hint-size="90px,32px">${t}</x-import>`;
    const cards = r.aboutSkills.map(k => `
        <li class="sx-card" style="--c:${TONE[k.tone]}">
          <h3>${k.title}</h3>
          <div class="sx-tags">${k.tags.map(t => tag(t, k.tone)).join('')}</div>
          <p class="sx-proof"><span aria-hidden="true">✦</span> ${k.proof}</p>
        </li>`).join('');
    const html = `
    <section aria-labelledby="sx-h" id="how" style="display:flex;flex-direction:column;gap:22px">
      <div id="sx-h"><x-import component-from-global-scope="PinkWhimsyDesignSystem_dd5f68.SectionHeading" style="{{ fullW }}" eyebrow="Skills" title="what I" script="bring" size="m" hint-size="100%,60px"></x-import></div>
      <ul class="sx-grid">${cards}
      </ul>
      <p class="sx-a11y"><strong>Accessible by default</strong>${r.aboutA11y.map(a => `<span aria-hidden="true">✦</span>${a}`).join('')}</p>
    </section>
`;
    t(/\n *<section aria-label="Skills"[\s\S]*?\n    <\/section>\n/g, html, 1);
    t('.am-bio strong{', '.sx-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:18px}.sx-card{display:flex;flex-direction:column;gap:14px;padding:22px 22px 20px;background:var(--white);border:1.5px solid var(--pink-200);border-top:6px solid var(--c);border-radius:22px}.sx-card h3{margin:0;font:600 20px/1.25 var(--font-display);color:var(--ink-900)}.sx-tags{display:flex;flex-wrap:wrap;gap:8px}.sx-proof{margin:auto 0 0;font-size:15px;line-height:1.5;color:var(--pink-700)}.sx-a11y{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:14px 20px;border-radius:16px;background:var(--mint);font-size:15px;line-height:1.5;color:var(--ink-900)}.sx-a11y span{color:#2C6B5C}\n.am-bio strong{', 1);
  }
  // Drop the "my journey" education & experience timeline
  if (r.hideJourney) t(",\n  { id: 'journey', label: 'education & experience' }", '', 1);
  if (r.aboutSkills) t("{ id: 'how', label: 'how I work' }", "{ id: 'how', label: 'skills' }", 1);
  if (r.hideJourney) t(/\n *<section aria-labelledby="jr-h"[\s\S]*?\n    <\/section>\n/g, '\n', 1);
  // The story card's testimonials link goes to this role's home page (only on pages that keep the main story)
  if (!r.aboutIntro) t('href="/#testimonials"', `href="/${r.slug}#testimonials"`, 1);
  for (const [from, to, n] of r.aboutSwaps || []) t(from, to, n);
  writeFileSync(`aboutme-${r.slug}.html`, a);

  console.log(`built: /${r.slug} -> ${r.slug}.html, ${aboutUrl} -> aboutme-${r.slug}.html`);
}
