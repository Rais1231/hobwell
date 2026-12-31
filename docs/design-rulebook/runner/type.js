// Scripted checks for chapter 5 (type). Works for whichever font the page sets in --font; the size-matched fallback
// is expected to be named "<font> Fallback". Run: agent-browser eval "$(cat docs/design-rulebook/runner/type.js)"
(() => {
  const out = {}; const put = (id, ok, detail) => { out[id] = { ok, detail }; };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  const textEls = [...document.querySelectorAll('main *, header *, footer *')].filter(e => vis(e) && !e.closest('.step-note') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const family = getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, '').trim();
  put('T-016', document.fonts.check('600 18px "' + family + '"') && document.fonts.check('400 18px "' + family + '"'), 'Body font ' + family + ', loaded ' + document.fonts.check('400 18px "' + family + '"'));
  const sizes = [...new Set(textEls.map(e => Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10))].sort((a, b) => a - b);
  const close = []; sizes.forEach((s, i) => { if (i && s / sizes[i - 1] < 1.15) close.push(sizes[i - 1] + '/' + s); });
  put('T-010', close.length === 0, 'Sizes ' + sizes.join(', ') + (close.length ? ' | too close: ' + close.join(', ') : ''));
  put('T-011', sizes.length <= 8, sizes.length + ' sizes');
  const weights = [...new Set(textEls.map(e => getComputedStyle(e).fontWeight))]; put('T-012', weights.length <= 2, 'Weights ' + weights.join(', '));
  put('T-013', weights.every(w => +w >= 400), 'Lightest ' + Math.min(...weights.map(Number)));
  const body = parseFloat(getComputedStyle(document.body).fontSize); put('T-001', body >= 15 && body <= 25, 'Body ' + body + 'px');
  put('T-003', Math.min(...sizes) >= 14, 'Smallest ' + Math.min(...sizes) + 'px');
  // Pages may not use every level (a short page may have no h3): compare the levels that exist, in order.
  const h = ['h1', 'h2', 'h3'].map(s => document.querySelector('main ' + s)).filter(Boolean).map(e => [parseFloat(getComputedStyle(e).fontSize), parseFloat(getComputedStyle(e).lineHeight), getComputedStyle(e).letterSpacing]);
  put('T-038', h.every((x, i) => i === 0 || h[i - 1][0] > x[0]), 'Heading sizes ' + h.map(x => x[0]).join(' > '));
  put('T-005', h.every(x => x[1] / x[0] <= 1.3), 'Heading line heights ' + h.map(x => (x[1] / x[0]).toFixed(2)).join(', '));
  put('T-021', h.every(x => parseFloat(x[2]) < 0), 'Heading letter spacing ' + h.map(x => x[2]).join(', '));
  // Result rows may only exist after a check runs, so read the style rule rather than a rendered element.
  const tabRule = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).find(r => r.selectorText && r.selectorText.includes('.rows dd') && /tabular-nums/.test(r.cssText));
  put('T-019', !!tabRule, tabRule ? 'Result numbers use tabular figures (' + tabRule.selectorText + ')' : 'No tabular-nums rule for result rows');
  put('T-026', getComputedStyle(document.body).fontSynthesis === 'none' || getComputedStyle(document.body).fontSynthesisWeight === 'none', 'font-synthesis ' + getComputedStyle(document.body).fontSynthesis);
  put('T-041', getComputedStyle(document.documentElement).getPropertyValue('--step-body').includes('rem'), 'Body size token ' + getComputedStyle(document.documentElement).getPropertyValue('--step-body').trim());
  const files = [...new Set(performance.getEntriesByType('resource').filter(r => /\.woff2/.test(r.name)).map(r => r.name.split('/').pop().split('?')[0]))];
  put('T-054', files.length <= 3, files.length + ' font files: ' + files.join(', '));
  const pre = document.querySelector('link[rel=preload][as=font]'); put('T-049', !!pre, 'Preload ' + (pre ? pre.getAttribute('href').split('/').pop() : 'none'));
  const probe = f => { const s = document.createElement('span'); s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:18px;font-family:' + f; s.textContent = 'Check a builder against official UK records before you pay a penny.'; document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w; };
  const real = probe('"' + family + '"'), fb = probe('"' + family + ' Fallback"');
  put('T-053', Math.abs(fb / real - 1) <= 0.03, 'Fallback width ' + (fb / real * 100).toFixed(1) + '% of the real font (within 3%)');
  const caps = textEls.filter(e => getComputedStyle(e).textTransform === 'uppercase'); put('T-022', caps.every(e => parseFloat(getComputedStyle(e).letterSpacing) > 0), caps.length + ' uppercase labels');
  put('T-030', !textEls.some(e => getComputedStyle(e).textAlign === 'justify'), 'No justified text');
  put('T-024', !textEls.some(e => getComputedStyle(e).textDecorationLine.includes('underline') && !e.closest('a, button')), 'Underlines only on links');
  // Real characters per line (T-007, L-009), counted from rendered line boxes, not estimated.
  let worst = 0, which = '';
  document.querySelectorAll('main p, main dd, main li, footer p').forEach(p => {
    if (!p.offsetWidth) return; const lines = {}; const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
    // Screen-reader-only text (.sr-only) isn't seen, so it doesn't count toward line length.
    while ((n = w.nextNode())) if (!n.parentElement.closest('.sr-only')) for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const rc = r.getClientRects()[0]; if (rc) { const k = Math.round(rc.top); lines[k] = (lines[k] || 0) + 1; } }
    Object.values(lines).forEach(c => { if (c > worst) { worst = c; which = p.textContent.trim().slice(0, 28); } });
  });
  put('T-007', worst <= 75, 'Longest real line ' + worst + ' characters (' + which + ')');
  const h1 = document.querySelector('h1'); put('T-078', Math.round(h1.getBoundingClientRect().height / z / parseFloat(getComputedStyle(h1).lineHeight)) <= 3, 'Headline lines ' + Math.round(h1.getBoundingClientRect().height / z / parseFloat(getComputedStyle(h1).lineHeight)));
  return JSON.stringify(out);
})()
