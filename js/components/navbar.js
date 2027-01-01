(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;

  function initNavbar() {
    const header = $('.header');
    if (header) {
      const syncHeader = () => header.classList.toggle('is-pinned', global.scrollY > 24);
      global.addEventListener('scroll', syncHeader, { passive: true });
      global.requestAnimationFrame(() => {
        header.classList.add('is-ready');
        syncHeader();
      });
    }

    const sections = ['#library', '#categories', '#saved']
      .map((selector) => $(selector))
      .filter(Boolean);
    const navLinks = $$('.mobile-nav a, .nav a');

    if (sections.length && navLinks.length && 'IntersectionObserver' in global) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => link.classList.remove('active'));
          const link = $(`.mobile-nav a[href="#${entry.target.id}"], .nav a[href="#${entry.target.id}"]`);
          if (link) link.classList.add('active');
        });
      }, { root: null, rootMargin: '-30% 0px -60% 0px', threshold: 0 });
      sections.forEach((section) => observer.observe(section));
    }
  }

  function updateAuthUI(user) {
    const logoutButton = $('#logoutButton');
    const loginButton = $('#loginButton');
    if (logoutButton) logoutButton.style.setProperty('display', user ? 'flex' : 'none');
    if (loginButton) loginButton.style.setProperty('display', user ? 'none' : 'flex');
  }

  global.UAL = global.UAL || {};
  global.UAL.navbar = { initNavbar, updateAuthUI };
})(window);
