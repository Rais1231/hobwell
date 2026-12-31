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
})();
