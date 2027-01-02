(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;

  /* Навігаційна панель: анімації як у VideoVortex (sticky pin + brand swap/restore) */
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

    bindBrandAnimation();
  }

  function bindBrandAnimation() {
    const brand = $('#brand-home-btn');
    if (!brand) return;

    const triggerSwap = () => {
      brand.classList.remove('is-restoring');
      brand.classList.remove('is-switching');
      void brand.offsetWidth;
      brand.classList.add('is-switching');
      global.setTimeout(() => brand.classList.remove('is-switching'), 280);
    };

    brand.addEventListener('click', () => {
      triggerSwap();
      global.requestAnimationFrame(() => {
        if (global.UAL?.authView?.showLibrary) {
          global.UAL.authView.showLibrary();
        } else {
          document.getElementById('library-view')?.classList.remove('hidden');
          document.getElementById('auth-view')?.classList.add('hidden');
          global.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    // Restore animation when returning to top (mirrors VideoVortex brand restore feel)
    let wasPinned = false;
    const watchPin = () => {
      const pinned = global.scrollY > 24;
      if (wasPinned && !pinned) {
        brand.classList.remove('is-switching');
        brand.classList.remove('is-restoring');
        void brand.offsetWidth;
        brand.classList.add('is-restoring');
        global.setTimeout(() => brand.classList.remove('is-restoring'), 340);
      }
      wasPinned = pinned;
    };
    global.addEventListener('scroll', watchPin, { passive: true });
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
