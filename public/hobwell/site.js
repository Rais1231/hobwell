// Shared behaviour for every page on the new design: the phone menu, and "jump to and focus" links.
(() => {
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    const setMenu = open => {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }
  // A link with data-focus="<id>" moves to that field and puts the cursor in it (Tognazzini: anticipate the next step).
  document.querySelectorAll('[data-focus]').forEach(a => a.addEventListener('click', e => {
    const target = document.getElementById(a.dataset.focus);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: true });
  }));
  // Questions people ask: on phones a tap-to-open list keeps the page short; on computers accordions only add clicks,
  // so the answers show, in two columns (NN/g content dispersion, DK-010, DK-062). A list is 3 or more question items
  // directly inside one container, so a single "optional details" disclosure in a form stays closed.
  const wide = matchMedia('(min-width: 1024px)');
  const openFaqs = () => {
    if (!wide.matches) return;
    new Set([...document.querySelectorAll('main details.qa-item')].map(d => d.parentElement)).forEach(list => {
      const items = [...list.children].filter(c => c.matches('details.qa-item'));
      if (items.length < 3) return;
      list.classList.add('faq-open');
      items.forEach(d => { d.open = true; });
    });
    // A whole page of grouped questions (the help page) marks itself with data-faq.
    document.querySelectorAll('main [data-faq] details.qa-item').forEach(d => { d.open = true; });
  };
  openFaqs();
  wide.addEventListener('change', openFaqs);
})();
