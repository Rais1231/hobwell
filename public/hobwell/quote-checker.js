// The quote checker on the new design (lib/pages/quote-checker.ts). Everything runs in the browser: the rules
// (quote-rules.js), the engine (quote-engine.js), and reading photos and PDFs (pdf.js, Tesseract). Only the optional
// "did we miss something?" note is ever sent, with which checks fired, never the quote.
(() => {
  const $ = id => document.getElementById(id);
  const ENGINE = window.HOBWELL_QUOTE_ENGINE;
  if (!ENGINE) return;
  const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // Same colour code as the rest of the site: red = fix first, amber = ask first, green = fine (C-018, C-045).
  const TONE = { warn: ['is-serious', 'Fix first'], ask: ['is-ask', 'Ask first'], good: ['is-clear', 'Fine'] };
  const KIND_LABEL = { home: 'Read as a quote for home or building work.', web: 'Read as a website or software proposal.', accounting: 'Read as an accountant’s quote or engagement letter.' };
  // A made-up quote with the traps people search about ("builder asking for 50 deposit", "builder wants cash", "does a builder's quote include VAT").
  const EXAMPLE = 'Quote for a single-storey kitchen extension.\nEstimated total £18,500, VAT if applicable.\n50% deposit before we start. Cash preferred.\nStart date to be confirmed.\nAny extras charged as we go.';
  const text = $('qc-text');
  const form = $('qc-form');
  const status = $('qc-status');
  let fired = [];

  $('qc-example').addEventListener('click', () => {
    text.value = EXAMPLE;
    text.dataset.example = '1';
    $('qc-example-note').hidden = false;
    form.requestSubmit();
    track('Quote example tried');
  });
  text.addEventListener('input', () => { delete text.dataset.example; $('qc-example-note').hidden = true; form.classList.remove('has-error'); });

  const syncReply = () => { $('qc-reply-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent($('qc-reply-text').value); };
  $('qc-reply-text').addEventListener('input', syncReply);
  $('qc-reply-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('qc-reply-text').value); $('qc-reply-status').textContent = 'Copied. Paste it into a message to the builder.'; }
    catch { $('qc-reply-text').select(); $('qc-reply-status').textContent = 'Selected. Copy it with your keyboard or the menu.'; }
    track('Quote reply copied');
  });

  const companyNumber = raw => raw ? raw.toUpperCase().replace(/^(\d{6,7})$/, m => m.padStart(8, '0')) : '';

  form.addEventListener('submit', event => {
    event.preventDefault();
    const quote = text.value.trim();
    if (quote.length < 40) { form.classList.add('has-error'); text.focus(); return; }
    form.classList.remove('has-error');
    const analysis = ENGINE.analyse(quote);
    const { kind, shown, warn, ask, prices } = analysis;
    fired = shown.map(r => r.id);

    // Verdict first (Y-020): how many things to fix and to ask about.
    // Kept to 8 words or fewer (H-068).
    $('qc-title').textContent = warn && ask ? warn + ' to fix and ' + ask + ' to ask about'
      : warn ? warn + ' thing' + (warn === 1 ? '' : 's') + ' to fix before you sign'
      : ask ? ask + ' thing' + (ask === 1 ? '' : 's') + ' to ask about first' : 'This quote covers the main points';
    $('qc-kind').textContent = KIND_LABEL[kind] || '';

    const rows = shown.map(r => {
      const [cls, word] = TONE[r.tone] || TONE.ask;
      // Status word, then the finding, then the advice (verdict first, then reasons: Y-007, Y-008).
      const row = el('div');
      const dt = el('dt');
      dt.append(el('span', 'qc-word ' + cls, word), r.title);
      row.append(dt, el('dd', null, r.advice));
      return row;
    });
    $('qc-items').replaceChildren(...rows);

    // The company and the price, carried to the next checks (after the #, so they never reach a server).
    const extras = [];
    const co = companyNumber(analysis.rawNumber);
    if (co) {
      const p = el('p');
      const a = el('a', 'link', 'Check the company before you pay a deposit');
      a.href = '/check/' + encodeURIComponent(co);
      p.append('Company number ' + co + ' found. ', a, '.');
      extras.push(p);
    } else if (/\b(?:ltd|limited)\b/i.test(quote)) {
      const p = el('p');
      const a = el('a', 'link', 'check the company');
      a.href = '/check';
      p.append('It mentions a limited company but no company number. Limited companies must show it on business documents, so ask for it, then ', a, '.');
      extras.push(p);
    }
    if (prices.length) {
      const p = el('p');
      const carry = new URLSearchParams();
      if (prices[0] <= 100000) carry.set('price', String(Math.round(prices[0])));
      if (co) carry.set('company', co);
      const a = el('a', 'link', 'Compare it with typical prices');
      // The price check is further down this page: fill it in place (the price and number stay in the browser).
      a.href = '#' + carry.toString();
      a.addEventListener('click', event => {
        if (!window.hbFillPriceCheck) return;
        event.preventDefault();
        history.replaceState(null, '', '#' + carry.toString());
        window.hbFillPriceCheck();
      });
      p.append('The largest price mentioned is £' + prices[0].toLocaleString('en-GB') + '. ', a, '.');
      extras.push(p);
    }
    $('qc-extras').replaceChildren(...extras);

    if (analysis.reply) {
      $('qc-reply-text').value = analysis.reply;
      $('qc-reply-status').textContent = '';
      syncReply();
      $('qc-reply').hidden = false;
    } else {
      $('qc-reply').hidden = true;
    }

    $('qc-feedback-status').textContent = '';
    $('qc-result').hidden = false;
    // The made-up example doesn't count as checking your own quote.
    if (!text.dataset.example) (window.hbJourney = window.hbJourney || []).push(1);
    $('qc-title').focus();
    track('Quote analysed', { kind, warn, ask });
  });

  // A quote pasted on the homepage arrives in this tab's sessionStorage (never sent anywhere).
  try {
    const handed = sessionStorage.getItem('hobwell:quote-text');
    if (handed) { sessionStorage.removeItem('hobwell:quote-text'); text.value = handed.slice(0, 30000); form.requestSubmit(); }
  } catch {}

  // "Did we miss something?": which checks fired and an optional note. Never the quote.
  $('qc-feedback').addEventListener('submit', async ev => {
    ev.preventDefault();
    const note = $('qc-note').value.trim().slice(0, 500);
    const out = $('qc-feedback-status');
    out.textContent = 'Sending…';
    try {
      const res = await fetch('/api/quote-analyser/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fired, note }) });
      out.textContent = res.ok ? 'Thank you. It helps us make the checks better.' : 'That didn’t send. Please try again later.';
      if (res.ok) $('qc-note').value = '';
    } catch { out.textContent = 'That didn’t send. Please try again later.'; }
  });

  // Reading a photo or PDF, all on the device. pdf.js and Tesseract load only when first needed.
  const progress = $('qc-progress');
  const setProgress = (fraction, message) => {
    progress.hidden = fraction === null;
    progress.value = Math.round((fraction || 0) * 100);
    if (message !== undefined) status.textContent = message;
  };
  let pdfLib = null, ocrWorker = null;
  const loadPdf = async () => {
    if (!pdfLib) { pdfLib = await import('/hobwell/vendor/pdf/pdf.min.mjs'); pdfLib.GlobalWorkerOptions.workerSrc = '/hobwell/vendor/pdf/pdf.worker.min.mjs'; }
    return pdfLib;
  };
  const loadOcr = async onProgress => {
    if (!window.Tesseract) await new Promise((resolve, reject) => { const s = Object.assign(document.createElement('script'), { src: '/hobwell/vendor/ocr/tesseract.min.js?v=a8e29918', onload: resolve, onerror: reject }); document.head.appendChild(s); });
    if (!ocrWorker) ocrWorker = await window.Tesseract.createWorker('eng', 1, { workerPath: '/hobwell/vendor/ocr/worker.min.js?v=aca12296', corePath: '/hobwell/vendor/ocr/', langPath: '/hobwell/vendor/ocr', workerBlobURL: false, gzip: true, logger: m => m.status === 'recognizing text' && onProgress(m.progress) });
    return ocrWorker;
  };
  const toCanvas = source => {
    const scale = Math.min(1, 2000 / Math.max(source.width, source.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(source.width * scale), height: Math.round(source.height * scale) });
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  const ocrCanvases = async canvases => {
    setProgress(0.02, 'Getting the reader ready (first time only)…');
    let done = 0;
    const worker = await loadOcr(p => setProgress((done + p) / canvases.length, 'Reading the text…'));
    let out = '';
    for (const canvas of canvases) { const { data } = await worker.recognize(canvas); out += data.text + '\n'; done++; }
    return out;
  };
  const readPdf = async file => {
    setProgress(0.05, 'Opening the PDF…');
    const lib = await loadPdf();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const pages = Math.min(doc.numPages, 10);
    let out = '';
    for (let i = 1; i <= pages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      out += content.items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('') + '\n';
      setProgress(i / pages, 'Reading the PDF…');
    }
    if (out.replace(/\s/g, '').length >= 40) return out;
    const canvases = [];
    for (let i = 1; i <= Math.min(doc.numPages, 3); i++) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      canvases.push(toCanvas(canvas));
    }
    return ocrCanvases(canvases);
  };
  const readImage = async file => {
    const bitmap = await createImageBitmap(file);
    const canvas = toCanvas(bitmap);
    bitmap.close?.();
    return ocrCanvases([canvas]);
  };
  $('qc-file').addEventListener('change', async () => {
    const file = $('qc-file').files[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { setProgress(null, 'That file is over 25 MB. Try a smaller photo or PDF.'); return; }
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    try {
      const read = (isPdf ? await readPdf(file) : await readImage(file)).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      setProgress(null, '');
      if (read.length < 40) { status.textContent = 'We couldn’t read much text from that. Try a sharper photo in good light, or paste the text instead.'; return; }
      text.value = read.slice(0, 30000);
      track('Quote file read', { type: isPdf ? 'pdf' : 'photo' });
      form.requestSubmit();
      status.textContent = 'We read the text into the box. If anything was misread, correct it and check it again.';
    } catch {
      setProgress(null, 'We couldn’t read that file. Try a photo, a PDF, or paste the text instead.');
    } finally {
      $('qc-file').value = '';
    }
  });
})();
