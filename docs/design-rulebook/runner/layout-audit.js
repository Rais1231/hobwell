// Layout and accessibility audit: contrast, lonely last lines, left edges, type combos, button heights, tap targets,
// spacing scale, uneven side-by-side cards, section heights and fold. Values are CSS px (page zoom removed).
// Run: agent-browser eval "$(cat docs/design-rulebook/runner/layout-audit.js)"
(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const texts = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main dt, main dd, main a, main button, footer a, footer h2')].filter(vis);
  const lum = c => { const m = c.match(/\d+(\.\d+)?/g).map(Number); const [r, g, b] = m.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bgOf = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !c.includes('rgba(0, 0, 0, 0)') && c !== 'transparent') return c; e = e.parentElement; } return 'rgb(255,255,255)'; };
  const lowC = []; texts.forEach(e => { const cs = getComputedStyle(e); const a = lum(cs.color), b = lum(bgOf(e)); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && cs.fontWeight >= 700); if (ratio < (big ? 3 : 4.5)) lowC.push(e.textContent.trim().slice(0, 24) + ' ' + ratio.toFixed(1)); });
  out.push('contrast fails: ' + (lowC.join('; ') || 'none'));
  const widows = []; document.querySelectorAll('main h1, main h2, main h3, main p.lead').forEach(h => { if (!vis(h)) return; const r = document.createRange(); r.selectNodeContents(h); const rects = [...r.getClientRects()]; const lines = [...new Set(rects.map(x => Math.round(x.top)))]; if (lines.length > 1) { const lastTop = Math.max(...lines); const lastW = rects.filter(x => Math.round(x.top) === lastTop).reduce((s, x) => s + x.width, 0); if (lastW < h.getBoundingClientRect().width * 0.2) widows.push(h.textContent.trim().slice(0, 26)); } });
  out.push('lonely last lines: ' + (widows.join('; ') || 'none'));
  const sizes = {}; texts.forEach(e => { const k = Math.round(parseFloat(getComputedStyle(e).fontSize)) + '/' + getComputedStyle(e).fontWeight; sizes[k] = 1; }); out.push('font size/weight combos: ' + Object.keys(sizes).sort().join(' '));
  out.push('button heights: ' + [...new Set([...document.querySelectorAll('.btn, .search button')].filter(vis).map(b => Math.round(b.getBoundingClientRect().height / z)))].join(','));
  const taps = [...document.querySelectorAll('a, button, input, textarea')].filter(vis).filter(e => e.getBoundingClientRect().height / z < 44 && !e.closest('p') && !e.closest('.step-note') && !e.classList.contains('sr-only') && !e.closest('.trap') && !(e.closest('label') && e.closest('label').getBoundingClientRect().height / z >= 44) /* a radio inside a 48px label: the label is the target */ && !(e.closest('li') && e.closest('li').textContent.trim().length > e.textContent.trim().length + 3)) /* inline links in sentences: WCAG 2.5.8 inline exception */.map(e => (e.textContent.trim() || e.name || '').slice(0, 16));
  out.push('tap targets under 44px: ' + (taps.length ? taps.length + ' e.g. ' + taps.slice(0, 4).join('; ') : 'none'));
  // Hidden things (bot traps, aria-hidden decoration) aren't part of the layout people see.
  const off = new Set(); document.querySelectorAll('main *, footer *').forEach(e => { if (e.closest('[aria-hidden="true"]')) return; const cs = getComputedStyle(e); ['paddingTop', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap'].forEach(p => { const v = parseFloat(cs[p]); if (v && v % 4) off.add(p + ' ' + v + ' on ' + (e.className || e.tagName).toString().slice(0, 18)); }); });
  out.push('spacing off the 4/8 scale: ' + ([...off].slice(0, 6).join('; ') || 'none'));
  const pairs = []; document.querySelectorAll('main .grid').forEach(g => { const cards = [...g.children].filter(c => c.classList.contains('card') && vis(c)); if (cards.length === 2) { const [a, b] = cards.map(c => c.getBoundingClientRect()); if (Math.abs(a.top - b.top) < 4 && Math.abs(a.bottom - b.bottom) > 8) pairs.push(Math.round(a.height) + ' vs ' + Math.round(b.height)); } });
  out.push('side-by-side cards with uneven bottoms: ' + (pairs.join('; ') || 'none'));
  const secs = [...document.querySelectorAll('main > section')].map(s => Math.round(s.getBoundingClientRect().height / z));
  const hero = document.querySelector('main > section, main > article > section').getBoundingClientRect();
  out.push('sections (CSS px): ' + secs.join(',') + ' | hero ends ' + Math.round(hero.bottom) + ' of ' + H + ' screen px (' + Math.round(hero.bottom / H * 100) + '%)');
  out.push('overflow ' + (document.documentElement.scrollWidth > W));
  return out.join('\n');
})()
