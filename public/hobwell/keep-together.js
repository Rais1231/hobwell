// Keeps values on one line (chapter 38, TX-053, TX-054): dates, money, phone numbers, postcodes, company numbers and
// "2 years" never split across two lines. Only the spaces inside each value become non-breaking; the words are
// unchanged. Runs once, and again on content added later (results, answers).
(() => {
  const months = 'January|February|March|April|May|June|July|August|September|October|November|December';
  const value = new RegExp([
    `\\b\\d{1,2} (?:${months}) \\d{4}\\b`,
    `\\b(?:${months}) \\d{4}\\b`,
    '£[\\d,]+(?:\\.\\d\\d)? (?:to|and) £[\\d,]+(?:\\.\\d\\d)?',
    '\\b\\d+(?:\\.\\d+)? (?:days?|weeks?|months?|years?|hours?|minutes?|seconds?|miles?|jobs?|quotes?|towns?|companies|checks?)\\b',
    '(?:\\+44 ?|\\b0)\\d{2,4} ?\\d{3} ?\\d{3,4}\\b',
    '\\b[A-Z]{1,2}\\d[A-Z\\d]? \\d[A-Z]{2}\\b',
    '\\bCompany \\d{8}\\b',
    '\\b\\d+ in \\d+\\b',
  ].join('|'), 'g');
  const skip = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'OPTION']);
  const fix = root => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.parentElement && !skip.has(n.parentElement.tagName) && /\d/.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      // "30-minute", "90-day": a word joiner after the hyphen stops a break there (TX-036).
      const next = n.data.replace(value, m => m.replace(/ /g, '\u00a0')).replace(/\b(\d+)-(?!\u2060)([a-z]+)\b/g, '$1-\u2060$2');
      if (next !== n.data) n.data = next;
    });
  };
  const main = document.querySelector('main');
  if (!main) return;
  fix(main);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fix(main); });
  }).observe(main, { childList: true, subtree: true });
})();
