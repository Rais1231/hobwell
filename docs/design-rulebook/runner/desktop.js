// Desktop fit check for chapter 37 (DK-091 to DK-096). Run in agent-browser at 1366, 1440 and 1920 wide:
//   agent-browser eval "$(cat docs/design-rulebook/runner/desktop.js)"
// Prints one line per measure with PASS or CHECK. CHECK means "look at it", not always "wrong": a long guide can be
// long on purpose (DK-012).
(() => {
  const vw = innerWidth, vh = innerHeight, main = document.querySelector('main') || document.body;
  const visible = e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width > 40 && r.height > 8; };
  const cont = main.querySelector('.container') || main;
  const cr = cont.getBoundingClientRect();
  const out = [];
  const line = (ok, rule, text) => out.push((ok ? 'PASS  ' : 'CHECK ') + rule + '  ' + text);

  line(cr.width <= 1260, 'DK-017', 'container ' + Math.round(cr.width) + 'px (about 1020 to 1200 plus margins)');

  // Top-level sections: how much of the container their content spans, and empty space on the right.
  const sections = [...main.querySelectorAll('section')].filter(s => visible(s) && !s.parentElement.closest('section'));
  const lopsided = [];
  sections.forEach(s => {
    let l = 1e9, r = 0;
    s.querySelectorAll('h1,h2,h3,p,li,form,img,table,.card,.btn,figure,details,dl').forEach(e => {
      if (!visible(e)) return;
      const b = e.getBoundingClientRect(); l = Math.min(l, b.left); r = Math.max(r, b.right);
    });
    if (!r) return;
    const use = (r - l) / cr.width, emptyRight = cr.right - r;
    if (emptyRight > 300 && s.getBoundingClientRect().height > 500) {
      const h = s.querySelector('h1,h2,h3');
      lopsided.push('"' + (h ? h.textContent.trim().slice(0, 32) : s.className) + '" uses ' + Math.round(use * 100) + '%, ' + Math.round(emptyRight) + 'px empty on the right');
    }
  });
  line(!lopsided.length, 'DK-029/092', lopsided.length ? lopsided.length + ' lopsided section(s): ' + lopsided.join('; ') : 'no lopsided sections');

  const screens = document.documentElement.scrollHeight / vh;
  line(screens <= 6, 'DK-015/093', screens.toFixed(1) + ' screens tall (aim 2 to 4, look at it past 6)');

  const cpl = [...main.querySelectorAll('p')].filter(p => visible(p) && p.innerText.length > 120)
    .map(p => Math.round(p.getBoundingClientRect().width / (parseFloat(getComputedStyle(p).fontSize) * 0.5)));
  const maxCpl = cpl.length ? Math.max(...cpl) : 0;
  line(maxCpl <= 75, 'DK-041/094', 'longest line about ' + maxCpl + ' characters (max 75)');

  const h1 = main.querySelector('h1');
  const h1px = h1 ? Math.round(parseFloat(getComputedStyle(h1).fontSize)) : 0;
  line(h1px <= 50, 'DK-045/095', 'top heading ' + h1px + 'px (about 48)');

  const closed = [...main.querySelectorAll('details')].filter(d => visible(d) && !d.open).length;
  line(closed <= 3, 'DK-010/096', closed + ' closed accordion(s) in the main content (3 or fewer on desktop)');

  const section1 = sections[0] ? sections[0].getBoundingClientRect().bottom : 0;
  line(section1 < vh, 'DK-055/056', 'first band ends at ' + Math.round(section1) + 'px of a ' + vh + 'px screen (next content peeks in)');

  const dock = document.querySelector('.dock');
  line(!(dock && dock.offsetParent), 'DK-011', 'no phone action bar on desktop');

  return vw + 'x' + vh + '\n' + out.join('\n');
})()
