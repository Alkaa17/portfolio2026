#!/bin/bash
# Run after exporting from Claude Design: moves the exported pages onto
# their clean deploy names and rewrites links to match. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"

# exported name : file on disk : clean URL used in links (see vercel.json)
PAGES=(
  "Portfolio v4.dc.html:index.html:/"
  "Resume v3.dc.html:about.html:/aboutme"
  "Playground.dc.html:playground.html:/playground"
  "Poe Case Study.html:poe.html:/poe"
  "Frontier Case Study.html:frontier.html:/frontier"
  "Ayurveda Case Study.html:ayurveda.html:/ayurveda"
  "NCCI Case Study.html:ncci.html:/ncci"
)

for pair in "${PAGES[@]}"; do
  old="${pair%%:*}"
  rest="${pair#*:}"
  new="${rest%%:*}"
  if [ -e "$old" ]; then
    mv -f "$old" "$new"
    echo "renamed: $old -> $new"
  fi
done

# Rewrite links to the old names (and old .html names) to clean URLs in every page and script.
sed_args=(-e "s|Portfolio v4\.dc\.html#work|/#projects|g" -e "s|'index\.html#work'|'/#projects'|g")
for pair in "${PAGES[@]}"; do
  old="${pair%%:*}"
  rest="${pair#*:}"
  file="${rest%%:*}"
  url="${rest#*:}"
  old_re="${old//./\\.}"
  file_re="${file//./\\.}"
  sed_args+=(-e "s|'$old_re'|'$url'|g" -e "s|'$file_re'|'$url'|g")
done
sed -i '' "${sed_args[@]}" *.html *.js

# Home-page work section is addressed as /#projects.
sed -i '' -e 's/<section id="work" /<section id="projects" /' \
  -e "s/if (location.hash === '#work') this.landOnWork/if (location.hash === '#projects' || location.hash === '#work') this.landOnWork/" \
  -e "s/getElementById('work')/getElementById('projects')/g" \
  -e "s/scrollToId('work')/scrollToId('projects')/g" index.html
sed -i '' -e "s/getElementById('work')/getElementById('projects')/g" -e "s|HOME + '#work'|HOME + '#projects'|" site-chrome.js

# Home-page check in the nav: match / and /index.html instead of the old filename.
# (isHome in site-chrome.js already handles / , /index.html and role pages like /ecommerce; no rewrite needed.)

# Favicon: add the link tag after the viewport meta if a page doesn't have it.
for f in *.html; do
  grep -q 'rel="icon"' "$f" || sed -i '' '/<meta name="viewport"/a\
<link rel="icon" type="image/png" href="assets/favicon.png">\
<link rel="apple-touch-icon" href="assets/favicon.png">
' "$f"
done

# Home-page first-fold speed. Nothing paints until support.js pulls React from unpkg,
# so start that download (and the hero art + fonts) from the <head> instead of waiting.
if ! grep -q 'perf:preload' index.html; then
  DS=_ds/pink-whimsy-design-system-dd5f6817-60f6-4a58-8d80-94aa49022c1a/fonts
  sed -i '' '/<meta name="view-transition"/a\
<!-- perf:preload -->\
<link rel="preconnect" href="https://unpkg.com" crossorigin>\
<link rel="preload" as="script" href="https://unpkg.com/react@18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous">\
<link rel="preload" as="script" href="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous">\
<link rel="preload" as="image" href="./assets/alka-walk-1.png" fetchpriority="high">\
<link rel="preload" as="image" href="./assets/alka-walk-2.png">\
<link rel="preload" as="image" href="./assets/ds/logo-script.png">\
<link rel="preload" as="font" type="font/woff2" href="'"$DS"'/Fredoka-400.woff2" crossorigin>\
<link rel="preload" as="font" type="font/woff2" href="'"$DS"'/Figtree-400.woff2" crossorigin>\
<link rel="preload" as="font" type="font/woff2" href="'"$DS"'/Pacifico-400.woff2" crossorigin>
' index.html
fi
# .image-slots.state.json holds every page's images (~1.7MB); the home page only uses the
# testimonial avatars, so give it a trimmed copy instead of starving the hero on mobile.
python3 - <<'PY'
import json
slots = json.load(open('.image-slots.state.json'))
home = {k: v for k, v in slots.items() if k.startswith(('avatar-', 'research-cover-', 'cover-work-'))}
json.dump(home, open('.image-slots.home.json', 'w'), separators=(',', ':'))
PY
sed -i '' "s#return (m\&\&r\&\&r\[m.getAttribute('data-resource-id')\])||p;};#return (m\&\&r\&\&r[m.getAttribute('data-resource-id')])||(p==='.image-slots.state.json'?'.image-slots.home.json':p);};#" index.html

# Hero walk frames (the mobile LCP element) are served as WebP, about half the size of the PNGs.
sed -i '' 's/alka-walk-\([12]\)\.png/alka-walk-\1.webp/g' index.html

# Static header + hero painted straight from the HTML so the first fold doesn't wait on
# React (see hero-shell.html). Re-inserted fresh each run so edits to the partial apply.
sed -i '' '/<!-- hero-shell:/,/<!-- \/hero-shell -->/d' index.html
sed -i '' '/^<body>$/r hero-shell.html' index.html

# support.js only waits on React before booting, so it needn't block the first paint.
# It normally hides the raw <x-dc> template on load; do that inline instead.
sed -i '' 's#^<script src="./support.js"></script>$#<style>x-dc{display:none!important}</style><script src="./support.js" defer></script>#' index.html

# Below-the-fold media shouldn't compete with the hero for bandwidth.
sed -i '' -e "s/playsInline: true, preload: 'auto'/playsInline: true, preload: 'metadata'/g" \
  -e 's|<img src="./assets/covers/thryve-pitch2win.png" alt=|<img src="./assets/covers/thryve-pitch2win.png" loading="lazy" decoding="async" alt=|' \
  -e 's|<img src="./assets/frontier-logo.png" alt=|<img src="./assets/frontier-logo.png" loading="lazy" alt=|' \
  -e 's|<img src="./assets/award-rosette.png" alt=|<img src="./assets/award-rosette.png" loading="lazy" alt=|' \
  -e '/<link rel="preload" as="image" href=".\/assets\/alka-walk-2\.[a-z]*">/d' index.html

# Home project covers: 800px WebP copies (cards never show them bigger) instead of the 1000–1200px JPGs.
sed -i '' -E "s#(\./assets/covers/(tae|ncci|poe|frontier|trendgully|blackberrys)-cover)\.jpg#\1.webp#g" index.html

# Ayurveda case study was ~21MB of PNG screenshots and the page people land on first.
# Serve the WebP copies (made with PIL: max 1600px wide, q80; longform 800px, q75),
# lazy-load every image after the first, and give its one image slot (tae-ing-a) a
# trimmed state file instead of the 1.7MB all-pages one.
sed -i '' -E -e 's#(assets/ayurveda/(push-banners|push-lock|audience|ing-labels|splash-after|splash-before|coll-before|coll-after|push-flow-1|push-flow-2|ing-png|app-hero|app-promo))\.png#\1.webp#g' \
  -e 's#assets/ayurveda/iyura-longform\.jpg#assets/ayurveda/iyura-longform.webp#g' \
  -e 's#\./assets/(tae-mothers-day|tae-app-banner)\.png#./assets/\1.webp#g' ayurveda.html
python3 - <<'PY'
import json, re
slots = json.load(open('.image-slots.state.json'))
json.dump({k: v for k, v in slots.items() if k.startswith('tae-')}, open('.image-slots.ayurveda.json', 'w'), separators=(',', ':'))
s = open('ayurveda.html').read()
first = s.index('<img ')
s = s[:first + 5] + re.sub(r'<img (?![^>]*\bloading=)', '<img loading="lazy" decoding="async" ', s[first + 5:])
res = "<script>window.__res=function(p){return p==='.image-slots.state.json'?'.image-slots.ayurveda.json':p;};</script>\n"
if 'window.__res' not in s:
    s = s.replace('<script src="./image-slot.js"></script>', res + '<script src="./image-slot.js"></script>', 1)
open('ayurveda.html', 'w').write(s)
PY

# Accessibility (WCAG 2.1 AA). Page-level fixes that can't live in the shared scripts:
# - pages missing a language
# - sound-button tooltips repeat the button's aria-label, so hide them from screen readers
# - home testimonials: side cards dimmed to 45% fail contrast; 85% with ink-700 role text passes
# - home project videos don't start on their own for people who ask for reduced motion
for f in index.html about.html playground.html; do
  sed -i '' -e 's/^<html>$/<html lang="en">/' \
    -e 's#<span role="tooltip" style="background:var(--ink-900)#<span aria-hidden="true" style="background:var(--ink-900)#' "$f"
done
sed -i '' -e 's/contentOp: on ? 1 : (mobile ? 0 : 0.45)/contentOp: on ? 1 : (mobile ? 0 : 0.85)/' \
  -e 's#color:var(--ink-500)">{{ t.role }}#color:var(--ink-700)">{{ t.role }}#' \
  -e "s/if (e.isIntersecting) v.play()/if (e.isIntersecting \&\& !matchMedia('(prefers-reduced-motion: reduce)').matches) v.play()/" index.html
# Shared contrast overrides (a11y.css, inlined so it doesn't cost a request) and ARIA fixes
# (a11y.js) go before </head> on every page. Re-inserted fresh each run so edits apply.
python3 - <<'PY'
import glob, re
css = open('a11y.css').read().strip()
block = '<!-- a11y: see a11y.css / a11y.js -->\n<style>\n' + css + '\n</style>\n<script src="./a11y.js" defer></script>\n<!-- /a11y -->\n'
for f in ['index.html', 'about.html', 'playground.html', 'poe.html', 'frontier.html', 'ayurveda.html', 'ncci.html', 'intech.html']:
    s = open(f).read()
    # Update in place when present so styles linked after it (case-study.css) keep their order.
    if '<!-- a11y: ' in s:
        s = re.sub(r'<!-- a11y: .*?<!-- /a11y -->\n', lambda m: block, s, count=1, flags=re.S)
    else:
        s = s.replace('</head>', block + '</head>', 1)
    open(f, 'w').write(s)
PY

leftover=$(grep -lE "Portfolio v4|Resume v3|Playground\.dc|Case Study\.html|Portfolio%20" *.html *.js || true)
if [ -n "$leftover" ]; then
  echo "warning: old page names still referenced in:"
  echo "$leftover"
  exit 1
fi
echo "done: pages renamed and links updated"

# Version the shared nav script so browsers fetch nav changes instead of a cached copy (bump when site-chrome.js changes).
CHROME_V=2026-12-04
sed -i '' -E "s#site-chrome\.js(\?v=[0-9-]+)?\"#site-chrome.js?v=$CHROME_V\"#g" *.html

# Rebuild role-specific home/about pages (/ecommerce etc.) from the fresh index.html and about.html.
node build-roles.mjs
