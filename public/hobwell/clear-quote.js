// The clear quote check: the quote checker's rules (quote-rules.js, loaded first) run on a quote a business
// writes, so the business dashboard and the customer's quote page (/q/<id>) give the same answer the customer's
// own quote checker would. Wording only: it says what a quote mentions, not whether the work is good.
window.hobwellClearQuote = text => {
  const rules = window.HOBWELL_QUOTE_RULES || [];
  const kinds = window.HOBWELL_QUOTE_KINDS || {};
  const kind = (kinds.web || []).some(r => r.test(text)) ? 'web' : (kinds.accounting || []).some(r => r.test(text)) ? 'accounting' : 'home';
  const fired = rules.filter(rule => {
    if (rule.kind !== 'any' && rule.kind !== kind) return false;
    if (rule.onlyIf && !rule.onlyIf.some(r => r.test(text))) return false;
    const found = rule.find.some(r => r.test(text));
    return rule.when === 'present' ? found : !found;
  });
  const ids = new Set(fired.map(r => r.id));
  const shown = fired.filter(r => !(r.id === 'vat-missing' && (ids.has('vat-included') || ids.has('vat-plus'))));
  // "Plus VAT" warns the customer to add 20%, but a quote that says so plainly is clear about it.
  const gaps = shown.filter(r => (r.tone === 'warn' || r.tone === 'ask') && r.id !== 'vat-plus');
  return { kind, gaps, warn: gaps.filter(r => r.tone === 'warn').length, clear: !gaps.some(r => r.tone === 'warn') && gaps.length <= 1 };
};
