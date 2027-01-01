// Text fit check for chapter 38 (TX- rules). Run in agent-browser at 1366, 1440 and 1920 wide:
//   agent-browser eval "$(cat docs/design-rulebook/runner/text.js)"
// Returns JSON: counts per rule and up to 6 examples each. Only visible text inside <main> is checked.
(() => {
  const main = document.querySelector('main') || document.body;
  const vis = e => { const r = e.getBoundingClientRect(); return e.offsetParent !== null && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const px = (e, p) => parseFloat(getComputedStyle(e)[p]);
  const short = s => s.replace(/\s+/g, ' ').trim().slice(0, 60);
  const out = {};
  const add = (rule, ex) => { (out[rule] = out[rule] || { n: 0, ex: [] }).n++; if (out[rule].ex.length < 6) out[rule].ex.push(ex); };

  // Lines of an element: distinct line tops from its text's client rects.
  const lineTops = el => {
    const r = document.createRange(); r.selectNodeContents(el);
    const tops = [...r.getClientRects()].filter(x => x.width > 2 && x.height > 2).map(x => Math.round(x.top));
    return [...new Set(tops)];
  };
  // Words on the last line: walk text nodes, measure each word's top.
  const lastLineWords = el => {
    const words = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      const re = /\S+/g; let m;
      while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getClientRects()[0]; if (b && b.width > 0) words.push({ t: Math.round(b.top), w: m[0] }); }
    }
    if (words.length < 4) return null;
    const last = words[words.length - 1].t;
    return { lines: new Set(words.map(x => x.t)).size, onLast: words.filter(x => Math.abs(x.t - last) < 3).length, lastWord: words[words.length - 1].w };
  };

  // Sizes (TX-001..019)
  const sizes = {};
  ['h1', 'h2', 'h3', 'p'].forEach(t => { const s = [...main.querySelectorAll(t)].filter(vis).map(e => Math.round(px(e, 'fontSize'))); if (s.length) sizes[t] = [...new Set(s)].sort((a, b) => a - b); });
  out.sizes = sizes;

  // Measure per paragraph (TX-031..040)
  // Items that put a note on its own line (name, then price) are two short lines by design, not a narrow column.
  [...main.querySelectorAll('p, li, dd')].filter(e => vis(e) && e.innerText.trim().length > 60 && !e.querySelector('p, li, ul, ol, .row-note, .badge')).forEach(e => {
    const lines = lineTops(e).length;
    if (lines < 2) return;
    const cpl = Math.round(e.innerText.trim().length / lines);
    if (cpl > 75) add('TX-031 over 75 characters per line', cpl + ' cpl: ' + short(e.innerText));
    else if (cpl < 30) add('TX-040 under 30 characters per line (narrow)', cpl + ' cpl: ' + short(e.innerText));
    else if (cpl < 45 && e.innerText.trim().length > 140) add('TX-034 short lines for running text (30-44)', cpl + ' cpl: ' + short(e.innerText));
  });

  // One word alone on the last line (TX-049) and heading breaks (TX-041, TX-046)
  [...main.querySelectorAll('p, li, dd, h1, h2, h3, .lead')].filter(vis).forEach(e => {
    if (e.querySelector('p, li, ul, ol, h2, h3')) return;
    const l = lastLineWords(e);
    if (l && l.lines > 1 && l.onLast === 1) add(/^H/.test(e.tagName) ? 'TX-046 heading ends with one word' : 'TX-049 one word on the last line', '"' + l.lastWord + '" in: ' + short(e.innerText));
  });
  [...main.querySelectorAll('h1, h2')].filter(vis).forEach(e => {
    const lines = lineTops(e).length; const cpl = e.innerText.trim().length / lines;
    if (px(e, 'fontSize') >= 30 && cpl > 38) add('TX-041 display heading over 35 characters per line', Math.round(cpl) + ' cpl: ' + short(e.innerText));
  });

  // Values split across lines (TX-053, TX-054)
  const valueRe = /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b|£\s?[\d,]+(\.\d\d)?( to £[\d,]+)?|(?:\+44 ?|\b0)\d{2,4} ?\d{3} ?\d{3,4}\b|\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}\b|\b\d+ (days|months|years|weeks)\b/g;
  const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  let tn; while ((tn = tw.nextNode())) {
    if (!tn.parentElement || !vis(tn.parentElement)) continue;
    let m; valueRe.lastIndex = 0;
    while ((m = valueRe.exec(tn.data))) {
      const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length);
      const tops = new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top)));
      if (tops.size > 1) add('TX-053/054 value split across lines', '"' + m[0] + '" in: ' + short(tn.parentElement.innerText));
    }
  }

  // Short labels wrapping (TX-056) and long link/button labels (TX-057)
  [...main.querySelectorAll('dt, label, summary, .label, .h4, th')].filter(vis).forEach(e => {
    const words = e.innerText.trim().split(/\s+/).length;
    if (words <= 3 && lineTops(e).length > 1) add('TX-056 short label wraps', short(e.innerText));
  });
  [...main.querySelectorAll('a, button')].filter(vis).forEach(e => {
    if (e.closest('p, li') && !e.matches('.btn')) return;
    if (lineTops(e).length > 2) add('TX-057 link or button over 2 lines', short(e.innerText));
  });

  // Alignment (TX-061..063)
  [...main.querySelectorAll('p, h1, h2, h3, li')].filter(vis).forEach(e => {
    const a = getComputedStyle(e).textAlign;
    if (a === 'justify') add('TX-062 justified text', short(e.innerText));
    if (a === 'center' && lineTops(e).length > 2) add('TX-063 centred text block', short(e.innerText));
  });

  // Line height (TX-071, TX-027) and heading spacing (TX-074)
  [...main.querySelectorAll('p:not(.lead)')].filter(e => vis(e) && e.innerText.length > 120).forEach(e => {
    const lh = px(e, 'lineHeight') / px(e, 'fontSize');
    if (lh < 1.28) add('TX-071 body line height under 1.3', lh.toFixed(2) + ': ' + short(e.innerText));
  });
  [...main.querySelectorAll('h2, h3')].filter(vis).forEach(h => {
    const prev = h.previousElementSibling, next = h.nextElementSibling;
    if (!prev || !next || !vis(prev) || !vis(next)) return;
    const above = h.getBoundingClientRect().top - prev.getBoundingClientRect().bottom;
    const below = next.getBoundingClientRect().top - h.getBoundingClientRect().bottom;
    if (below > 0 && above < below * 1.5) add('TX-074 heading not closer to its own text', Math.round(above) + 'px above, ' + Math.round(below) + 'px below: ' + short(h.innerText));
  });

  return JSON.stringify(out);
})()
