// Scripted rulebook checks for chapters 1, 2, 3, 7 and 8 (see ../stages.md). Run in the browser on the page under test:
//   agent-browser eval "$(cat docs/design-rulebook/runner/rules.js)"
// Returns JSON: { ruleId: { ok, detail } }.
(() => {
  const out = {};
  const put = (id, ok, detail) => { out[id] = { ok, detail }; };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const main = document.querySelector('main');
  const text = main.innerText;
  const sentences = text.replace(/\n+/g, '. ').split(/[.!?]+\s/).map(s => s.trim()).filter(s => s.split(/\s+/).length > 2);
  const words = text.match(/[A-Za-z’']+/g) || [];
  const syl = w => { w = w.toLowerCase().replace(/[’']/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; };
  const sy = words.reduce((a, w) => a + syl(w), 0);
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (sy / words.length) - 15.59;
  put('W-001', grade + 5 <= 11, 'Reading age about ' + Math.round(grade + 5) + ' (Flesch-Kincaid grade ' + grade.toFixed(1) + '); target about 9');
  const lens = sentences.map(s => s.split(/\s+/).length);
  const long = sentences.filter(s => s.split(/\s+/).length > 25);
  put('W-002', long.length === 0, 'Average ' + (lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1) + ' words, longest ' + Math.max(...lens) + (long.length ? ': "' + long[0].slice(0, 60) + '…"' : ''));
  // Only what's shown counts: pages with steps keep the other steps' headings hidden.
  const shown = el => !el.closest('[hidden]') && el.getClientRects().length > 0;
  const h1s = [...document.querySelectorAll('h1')].filter(shown); put('I-004', h1s.length === 1, h1s.length + ' H1');
  const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => +h.tagName[1]);
  put('I-013', !levels.some((l, i) => i && l > levels[i - 1] + 1), 'Outline ' + levels.join(' '));
  put('I-022', document.querySelectorAll('header nav a').length <= 7, document.querySelectorAll('header nav a').length + ' main navigation items');
  const navShown = [...document.querySelectorAll('header nav a')].some(vis);
  put('L-074', navShown || !!document.querySelector('header button, header [aria-controls]'), navShown ? 'Navigation visible' : 'Navigation hidden at this width and there is no menu button');
  const logo = document.querySelector('header a:not(.skip)');
  put('I-025', !!logo && logo.getAttribute('href') === '/', 'Logo links to /');
  const t = document.title; put('I-036', /^Hobwell/.test(t), 'Title starts "' + t.slice(0, 30) + '…"'); put('W-048', t.length <= 65, 'Title is ' + t.length + ' characters');
  put('W-049', !!document.querySelector('meta[name="description"]'), document.querySelector('meta[name="description"]') ? 'Present' : 'No meta description');
  const mains = [...document.querySelectorAll('main > section')].map(s => [...s.querySelectorAll('.btn-main')].filter(shown).length); put('I-041', mains.every(n => n <= 1), 'Main buttons per section: ' + mains.join(','));
  // A data table has header cells (Few, WCAG); a table without any is being used for layout.
  put('I-076', ![...document.querySelectorAll('main table')].some(t => !t.querySelector('th')), 'No layout tables (data tables with headers allowed)');
  const searches = [...document.querySelectorAll('[role=search]')];
  put('A-070', searches.length < 2 || searches.every(s => s.getAttribute('aria-label') || s.getAttribute('aria-labelledby')), searches.length + ' search landmarks, ' + searches.filter(s => s.getAttribute('aria-label') || s.getAttribute('aria-labelledby')).length + ' labelled');
  put('A-069', document.querySelectorAll('main').length === 1, 'One main');
  const links = [...document.querySelectorAll('a')].filter(vis).map(a => ({ t: a.innerText.trim().replace(/\s+/g, ' '), h: a.getAttribute('href') }));
  put('W-018', !links.some(l => /^(click here|here|more|read more|learn more)$/i.test(l.t)), 'No vague link text');
  // Company names come from the register and keep their own capitals, "&" and first words ("A Smith Electrical Ltd").
  const CO = /(?:[A-Z0-9&][\w.&'’-]*\s+)+(?:LIMITED|Limited|Ltd|LTD|LLP|plc|PLC)\b/g;
  const weak = links.filter(l => /^(or|see|and|the|a)\b/i.test(l.t) && !/(Limited|Ltd|LLP|plc)\.?$/i.test(l.t)); put('W-019', weak.length === 0, weak.length ? 'Starts with a weak word: ' + weak.map(l => '"' + l.t + '"').join(', ') : 'All start with keywords');
  // Links hidden in closed sections have no visible text; they're not compared.
  const byText = {}; links.filter(l => l.t).forEach(l => { (byText[l.t] = byText[l.t] || new Set()).add(l.h); });
  const clash = Object.entries(byText).filter(([, s]) => s.size > 1); put('W-020', clash.length === 0, clash.length ? clash.map(([k]) => k).join(', ') : 'Same text, same destination');
  const heads = [...document.querySelectorAll('main h1, main h2, main h3, .btn')].map(e => e.innerText.trim().replace(CO, '').replace(/\bHobwell\b/g, '').trim());
  const titleCase = heads.filter(h => h.split(' ').filter(w => w.length > 3).length > 1 && h.split(' ').filter(w => w.length > 3).every(w => /^[A-Z]/.test(w)));
  put('W-022', titleCase.length === 0, titleCase.length ? 'Title Case: ' + titleCase.join(', ') : 'Sentence case');
  put('W-023', !heads.some(h => h.length > 12 && h === h.toUpperCase()), 'No capitals sentences');
  const numWords = text.match(/\b(two|three|four|five|six|seven|eight|nine|ten)\b/gi); put('W-026', !numWords, numWords ? 'Numbers in words: ' + numWords.join(', ') : 'Numerals used');
  put('W-030', !/ & /.test(text.replace(CO, '')), 'No ampersands in main copy'); put('W-031', !/!/.test(text), 'No exclamation marks');
  put('W-032', !/[A-Za-z]'[A-Za-z]|"/.test(document.body.innerText), 'Curly quotes');
  put('W-034', !/\b(e\.g\.|i\.e\.|etc\.)/i.test(text), 'No Latin abbreviations');
  const longH = [...document.querySelectorAll('main h1, main h2')].map(h => [h.innerText.replace(/\n/g, ' '), h.innerText.split(/\s+/).length]).filter(([, n]) => n > 8);
  put('W-047', longH.length === 0, longH.length ? longH.map(([h, n]) => '"' + h + '" (' + n + ' words)').join('; ') : 'All 8 words or fewer');
  const paras = [...main.querySelectorAll('p')].map(p => p.innerText.split(/[.!?](\s|$)/).filter(s => s && s.trim().length > 3).length);
  put('W-050', paras.every(n => n <= 4), 'Longest paragraph ' + Math.max(...paras) + ' sentences');
  put('W-061', !document.querySelector('main [placeholder]'), 'No placeholder text');
  put('W-079', !/\bclick\b/i.test(text), 'No "click"');
  put('W-080', !/\b(simply|just|easy|easily)\b/i.test(text), (text.match(/\b(simply|just|easy|easily)\b/gi) || ['none']).join(', '));
  // "size", "prize" and "seize" are UK spellings too, so only real -ize/-ization words count.
  put('W-076', !/\b(?!(?:size|prize|seize|capsize|resize|oversize|downsize)\b)\w+(?:ize|ization)\b|\b(?:color|center)\b/i.test(text), 'UK spelling');
  put('W-095', document.documentElement.lang === 'en-GB', document.documentElement.lang);
  // Screen-reader-only extras such as "(opens in a new tab)" aren't part of the visible label.
  const ctas = [...document.querySelectorAll('.btn')].map(b => { const c = b.cloneNode(true); c.querySelectorAll('.sr-only').forEach(n => n.remove()); return c.textContent.trim().split(/\s+/).length; }); put('W-091', ctas.every(n => n >= 2 && n <= 5), 'Button labels ' + ctas.join(',') + ' words');
  put('L-034', document.querySelectorAll('.card .card').length === 0, document.querySelectorAll('.card .card').length + ' card(s) nested inside a card');
  const box = document.querySelector('.search');
  // Pages without a search box (for example the quote checker) pass L-080 trivially.
  const sb = box ? getComputedStyle(box) : null, bb = box ? getComputedStyle(box.querySelector('button')) : null;
  const expect = box ? Math.max(0, parseFloat(sb.borderTopLeftRadius) - parseFloat(sb.paddingTop) - parseFloat(sb.borderTopWidth)) : 0;
  if (!box) put('L-080', true, 'No search box on this page'); else put('L-080', Math.abs(parseFloat(bb.borderTopLeftRadius) - expect) <= 2, 'Search box radius ' + sb.borderTopLeftRadius + ' with ' + sb.paddingTop + ' padding; inner button ' + bb.borderTopLeftRadius + ' (expected about ' + expect + 'px)');
  const gaps = [...document.querySelectorAll('main section h2')].filter(h => h.getBoundingClientRect().height > 0 && h.innerText.trim()).map(h => { // The next visible element: hidden messages (arrival notes, empty results) aren't what the reader sees next.
    let n = h.nextElementSibling; while (n && n.getBoundingClientRect().height === 0) n = n.nextElementSibling; n = n || h.parentElement.nextElementSibling; return n ? Math.round(n.getBoundingClientRect().top - h.getBoundingClientRect().bottom) : null; }).filter(g => g !== null);
  put('L-075', new Set(gaps).size <= 2, 'Gap from section heading to what follows: ' + gaps.join(', ') + 'px');
  const lh = parseFloat(getComputedStyle(document.body).lineHeight); put('L-018', lh % 4 === 0, 'Body line height ' + lh + 'px');
  const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  const hh = document.querySelector('header').getBoundingClientRect().height / z;
  put('L-072', innerWidth >= 768 ? hh >= 64 && hh <= 80 : hh >= 56 && hh <= 64, 'Header ' + Math.round(hh) + 'px tall (CSS px)');
  const mc = getComputedStyle(document.querySelector('main .container'));
  put('L-005', innerWidth < 600 ? parseFloat(mc.paddingLeft) === 16 : parseFloat(mc.paddingLeft) >= 24, 'Side margin ' + mc.paddingLeft);
  const inputs = [...document.querySelectorAll('input[name=q]')];
  put('F-010', inputs.every(i => i.type === 'search' || i.getAttribute('enterkeyhint') === 'search'), 'Search inputs are type=' + inputs.map(i => i.type).join(','));
  const req = inputs.filter(i => i.required && !i.form.noValidate); put('F-017', req.length === 0, req.length ? 'Empty search shows the browser pop-up' : 'Own error message');
  put('A-061', lh / parseFloat(getComputedStyle(document.body).fontSize) >= 1.495, 'Body line spacing ' + (lh / parseFloat(getComputedStyle(document.body).fontSize)).toFixed(2));
  return JSON.stringify(out);
})()
