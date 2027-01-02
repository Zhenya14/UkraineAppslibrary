(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;

  /* Навігація: анімації та поведінка як у VideoVortex */
  function initNavbar() {
    const header = $('.header');
    const dock = $('#smart-menu, .mobile-nav');
    const plus = $('#mobilePublish');
    const goTop = $('#go-top-btn');

    let lastScroll = global.scrollY || 0;

    function onScroll() {
      const y = global.scrollY || 0;

      // Верхня панель: pin при скролі
      if (header) header.classList.toggle('is-pinned', y > 24);

      // Нижня панель: ховається при скролі вниз, повертається вгору
      const hideDock = y > 120 && y > lastScroll + 6;
      if (dock) dock.classList.toggle('is-scroll-hidden', hideDock);
      if (plus) plus.classList.toggle('is-scroll-hidden', hideDock);

      // Кнопка «Вгору»
      if (goTop) goTop.classList.toggle('visible', y > 420);

      lastScroll = y;
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    global.requestAnimationFrame(() => {
      if (header) header.classList.add('is-ready');
      if (dock) dock.classList.add('is-entering');
      if (plus) plus.classList.add('is-entering');
      onScroll();
    });

    // Вгору по кліку
    if (goTop) {
      goTop.addEventListener('click', () => global.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    initHeaderSearch(header);
    bindSectionLinks();
    bindBrandAnimation();
  }

  function initHeaderSearch(header) {
    const toggle = $('#searchToggle');
    const closeBtn = $('#searchCloseBtn');
    const headerInput = $('#headerSearchInput');
    const container = $('#search-container');
    const libraryInput = $('#searchInput');
    const clearSearch = $('#clearSearch');
    if (!header || !toggle || !headerInput || !container) return;

    function setSearchActive(active) {
      header.classList.toggle('is-search-active', active);
      if (active) {
        global.requestAnimationFrame(() => headerInput.focus());
      } else if (document.activeElement === headerInput) {
        headerInput.blur();
      }
    }

    function syncQuery(value) {
      container.classList.toggle('has-query', Boolean(value));
      if (libraryInput && libraryInput.value !== value) {
        libraryInput.value = value;
        libraryInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (clearSearch) clearSearch.style.display = value ? 'flex' : 'none';
    }

    toggle.addEventListener('click', () => {
      if (header.classList.contains('is-search-active') && !headerInput.value) {
        setSearchActive(false);
      } else {
        setSearchActive(true);
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        headerInput.value = '';
        syncQuery('');
        setSearchActive(false);
      });
    }

    headerInput.addEventListener('input', () => syncQuery(headerInput.value));

    if (libraryInput) {
      libraryInput.addEventListener('input', () => {
        if (headerInput.value !== libraryInput.value) {
          headerInput.value = libraryInput.value;
          container.classList.toggle('has-query', Boolean(headerInput.value));
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.classList.contains('is-search-active')) {
        setSearchActive(false);
      }
    });
  }

  function bindSectionLinks() {
    const sections = ['#library', '#categories', '#how-it-works', '#saved']
      .map((selector) => $(selector))
      .filter(Boolean);
    const navLinks = $$('.mobile-nav a, .desktop-nav a, .nav a');

    if (sections.length && navLinks.length && 'IntersectionObserver' in global) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => link.classList.remove('active'));
          $(`.mobile-nav a[href="#${entry.target.id}"], .desktop-nav a[href="#${entry.target.id}"], .nav a[href="#${entry.target.id}"]`)?.classList.add('active');
        });
      }, { root: null, rootMargin: '-30% 0px -60% 0px', threshold: 0 });
      sections.forEach((section) => observer.observe(section));
    }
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
    const mobileLogin = $('#mobileLogin');
    const mobileProfile = $('#mobileProfile');

    if (logoutButton) logoutButton.style.setProperty('display', user ? 'flex' : 'none');
    if (loginButton) loginButton.style.setProperty('display', user ? 'none' : 'flex');
    if (mobileLogin) mobileLogin.style.setProperty('display', user ? 'none' : 'inline-flex');
    if (mobileProfile) mobileProfile.style.setProperty('display', user ? 'inline-flex' : 'none');
  }

  global.UAL = global.UAL || {};
  global.UAL.navbar = { initNavbar, updateAuthUI };
})(window);
