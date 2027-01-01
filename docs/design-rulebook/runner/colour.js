// Scripted checks for chapter 6, colour (see ../stages.md). Run in the browser on the page under test:
//   agent-browser eval "$(cat docs/design-rulebook/runner/colour.js)"
// Returns JSON: { ruleId: { ok, detail } }.
(() => {
  const out = {};
  const put = (id, ok, detail) => { out[id] = { ok, detail }; };
  const rgb = s => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] > 0.5) return c.slice(0, 3); } return [255, 255, 255]; };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };

  // C-011: every visible text node against its real background.
  const fails = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 });
  const seen = new Set();
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (seen.has(el) || !vis(el) || el.closest('.sr-only, .grid-overlay')) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 600;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const r = ratio(rgb(cs.color), bgOf(el));
    if (r < need) fails.push(el.textContent.trim().slice(0, 30) + ' ' + r.toFixed(2));
  }
  put('C-011', fails.length === 0, fails.length ? fails.slice(0, 5).join(' | ') : seen.size + ' text elements all pass');

  // C-012: edges of buttons, fields and the search box against what's around them.
  const edgeFails = [];
  document.querySelectorAll('.btn, .search, textarea, .watch-row input, .menu-btn').forEach(box => {
    if (!vis(box)) return;
    // A search box that draws no edge or fill of its own (phones, chapter 30 VW-036) hands the job to its field:
    // measure the input, which is then the visible control.
    const own = getComputedStyle(box);
    const bare = box.classList.contains('search') && !parseFloat(own.borderTopWidth) && rgb(own.backgroundColor)[3] === 0;
    const el = bare ? box.querySelector('input') || box : box;
    const cs = getComputedStyle(el);
    const around = bgOf(el.parentElement);
    const fill = rgb(cs.backgroundColor);
    const edge = parseFloat(cs.borderTopWidth) ? rgb(cs.borderTopColor) : null;
    const best = Math.max(edge ? ratio(edge, around) : 0, fill[3] === 0 ? 0 : ratio(fill.slice(0, 3), around));
    if (best < 3) edgeFails.push((el.textContent.trim() || el.className).slice(0, 24) + ' ' + best.toFixed(2));
  });
  put('C-012', edgeFails.length === 0, edgeFails.length ? edgeFails.join(' | ') : 'All control edges 3:1 or better');

  // C-019 / C-039: the main button's fill appears nowhere else.
  const mainBtn = document.querySelector('.btn-main');
  const actionFill = mainBtn && getComputedStyle(mainBtn).backgroundColor;
  const reused = actionFill ? [...document.querySelectorAll('body *')].filter(e => vis(e) && getComputedStyle(e).backgroundColor === actionFill && !e.classList.contains('btn-main')) : [];
  put('C-019', reused.length === 0, reused.length ? reused.length + ' non-action elements use the action fill' : 'Action fill only on main buttons');
  // C-056: non-interactive text never uses the link colour.
  // A page may have no text links in main (only buttons); then nothing can look like one.
  const firstLink = document.querySelector('main .link');
  const linkColour = firstLink ? getComputedStyle(firstLink).color : 'none';
  const lookalike = [...seen].filter(e => !e.closest('a, button, label') && getComputedStyle(e).color === linkColour);
  put('C-056', lookalike.length === 0, lookalike.length ? lookalike.length + ' non-interactive elements in the link colour' : 'Link colour only on interactive things');

  // C-047: no raw colour values inside the page's own styles (role tokens only).
  const inline = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
  const raw = inline.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi) || [];
  put('C-047', raw.length === 0, raw.length ? raw.length + ' raw colour values in page styles' : 'Page styles use tokens only');

  // C-054: section background tones.
  const tones = new Set([...document.querySelectorAll('main > section, footer')].map(s => bgOf(s).join(',')));
  put('C-054', tones.size <= 3, tones.size + ' section tones');

  // C-010: no pure black text.
  const black = [...seen].filter(e => getComputedStyle(e).color === 'rgb(0, 0, 0)').length;
  put('C-010', black === 0, black ? black + ' elements in pure black' : 'No pure black');

  // C-015: links in running text are underlined.
  // A link counts as underlined when it, or the text inside it (a result card's company name), is underlined.
  const bare = [...document.querySelectorAll('main p a, main li a, main dd a')].filter(a => vis(a) && ![a, ...a.querySelectorAll('*')].some(x => getComputedStyle(x).textDecorationLine.includes('underline')));
  put('C-015', bare.length === 0, bare.length ? bare.length + ' links without underline' : 'All in-text links underlined');
  return JSON.stringify(out);
})();
