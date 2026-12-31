// "Before you pay": remembers which of the four checks this visitor has finished (on this device only, for 30
// days, with nothing personal stored), ticks them off on the strip (checkJourney in lib/pages/journey.ts and its static
// copy in check.html) and says what is left. A page reports a finished check with
// (window.hbJourney = window.hbJourney || []).push(n), which works before or after this script loads.
(() => {
  const KEY = 'hobwell:checks-done';
  const KEEP = 30 * 24 * 60 * 60 * 1000;
  const STEPS = 4;
  const TICK = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const DONE = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#244B3D] text-[#FFFFFF]';

  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      const now = Date.now();
      return Object.fromEntries(Object.entries(saved).filter(([n, at]) => Number(n) >= 1 && Number(n) <= STEPS && now - Number(at) < KEEP));
    } catch {
      return {};
    }
  };

  const paint = () => {
    const done = read();
    document.querySelectorAll('[data-journey]').forEach(nav => {
      let count = 0;
      let next = null;
      nav.querySelectorAll('[data-journey-step]').forEach(item => {
        if (done[item.dataset.journeyStep]) {
          count++;
          const mark = item.querySelector('[data-journey-mark]');
          mark.innerHTML = TICK;
          mark.className = DONE;
          item.querySelector('[data-journey-state]').textContent = ' (done)';
        } else if (!next) {
          next = item.querySelector('a');
        }
      });
      const status = nav.querySelector('[data-journey-status]');
      if (!status || !count) return;
      status.replaceChildren();
      const lead = document.createElement('span');
      lead.className = 'font-semibold';
      if (count === STEPS) {
        lead.textContent = 'All four done. ';
        status.append(lead, 'Keep the deposit small, and pay by card where you can.');
      } else {
        lead.textContent = `${count} of ${STEPS} done. `;
        const link = document.createElement('a');
        link.href = next.getAttribute('href');
        link.className = 'font-medium text-[#244B3D] underline decoration-[#929E73] underline-offset-4';
        const title = next.querySelector('[data-journey-title]').firstChild.textContent.trim();
        link.textContent = `Next: ${/^[A-Z]{2}/.test(title) ? title : title.charAt(0).toLowerCase() + title.slice(1)} →`;
        status.append(lead, link);
      }
      status.hidden = false;
    });
  };

  const record = n => {
    const step = Number(n);
    if (!(step >= 1 && step <= STEPS)) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...read(), [step]: Date.now() }));
    } catch {}
    paint();
  };

  const waiting = Array.isArray(window.hbJourney) ? window.hbJourney : [];
  window.hbJourney = { push: (...steps) => steps.forEach(record) };
  waiting.forEach(record);
  paint();
})();
