// The quote check's scoring, shared by the homepage live result and /tools/quote-analyser so both always give
// the same answer. Runs in the browser only, on rules from quote-rules.js: the quote text is never sent anywhere.
(() => {
  const QUESTIONS = {
    'vat-plus': 'What is the total including VAT?',
    'vat-missing': 'Does the price include VAT?',
    'provisional': 'Which parts of the price could change, and by how much? Please agree any extra cost with me in writing first.',
    'validity': 'How long is this price held for?',
    'pay-upfront': 'Could we pay in stages as the work is done, rather than all up front?',
    'deposit-large': 'Could we agree a smaller deposit, linked to materials, with the rest paid in stages?',
    'pay-cash': 'Can I pay by bank transfer or card rather than cash?',
    'schedule-missing': 'Could you set out what I pay and when?',
    'waste-missing': 'Is clearing up and taking away waste included?',
    'dates-missing': 'When can you start, and how long will the work take?',
    'guarantee-missing': 'Is the work guaranteed, and for how long?',
    'insurance-missing': 'Could you send me proof of your public liability insurance?',
    'certificate': 'Who will provide the certificate or Building Regulations sign-off for this work?',
    'deposit-non-refundable': 'When would the deposit be refunded?',
    'limits-liability': 'Could you explain the limits on your responsibility in the terms?',
    'building-regs': 'Does this job need Building Regulations sign-off, and who will arrange it?',
    'cancellation': 'What are my cancellation rights?',
    'web-ownership': 'Will I own the website and its content once it’s paid for?',
    'web-running-costs': 'What will the running costs be after launch?',
    'web-scope': 'Could you list exactly what is and isn’t included?',
    'acct-fee': 'Is the fee fixed, and what would cost extra?',
    'acct-body': 'Which professional body are you a member of?',
    'acct-enquiry': 'What happens, and what would it cost, if HMRC opens an enquiry?',
  };
  const ORDER = { warn: 0, ask: 1, good: 2 };

  const kindOf = (text, kinds) =>
    (kinds.web || []).some(r => r.test(text)) ? 'web' : (kinds.accounting || []).some(r => r.test(text)) ? 'accounting' : 'home';

  function analyse(text) {
    const rules = window.HOBWELL_QUOTE_RULES || [];
    const kind = kindOf(text, window.HOBWELL_QUOTE_KINDS || {});
    const results = rules.filter(rule => {
      if (rule.kind !== 'any' && rule.kind !== kind) return false;
      if (rule.onlyIf && !rule.onlyIf.some(r => r.test(text))) return false;
      const found = rule.find.some(r => r.test(text));
      return rule.when === 'present' ? found : !found;
    });
    // A clear "VAT included" beats "no mention of VAT"; both can't apply, but guard anyway.
    const ids = new Set(results.map(r => r.id));
    const shown = results.filter(r => !(r.id === 'vat-missing' && (ids.has('vat-included') || ids.has('vat-plus'))));
    shown.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
    const warn = shown.filter(r => r.tone === 'warn').length;
    const ask = shown.filter(r => r.tone === 'ask').length;

    // The company, if its number is in the quote ("Company No. 01234567", "Reg. no. SC123456").
    const raw = (text.match(/\b(?:company|registration|registered|reg\.?)\s*(?:no\.?|number|num\.?)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\b/i) || [])[1];
    const number = raw ? raw.toUpperCase().replace(/^(\d{6,7})$/, m => m.padStart(8, '0')) : '';
    const limited = !number && /\b(?:ltd|limited)\b/i.test(text);

    // Prices mentioned, largest first.
    const prices = [...text.matchAll(/£\s?([\d,]+(?:\.\d{2})?)/g)].map(m => Number(m[1].replace(/,/g, ''))).filter(n => n > 0).sort((a, b) => b - a);

    // A ready-to-send reply: one plain question for each thing worth fixing or asking (fixes first, at most six).
    const asks = shown.filter(r => r.tone !== 'good' && QUESTIONS[r.id]).slice(0, 6).map(r => QUESTIONS[r.id]);
    const reply = asks.length
      ? 'Hi, thanks for the quote' + (prices.length ? ' for £' + prices[0].toLocaleString('en-GB') : '') + '. Before I go ahead, could you let me know:\n\n' + asks.map((q, i) => (i + 1) + '. ' + q).join('\n') + '\n\nThanks.'
      : '';

    return { kind, shown, warn, ask, number, rawNumber: raw || '', limited, prices, reply };
  }

  window.HOBWELL_QUOTE_ENGINE = { analyse, QUESTIONS };
})();
