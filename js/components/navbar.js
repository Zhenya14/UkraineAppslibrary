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
    const ids = ['library', 'categories', 'how-it-works', 'saved'];
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const navLinks = $$('.mobile-nav a[href^="#"], .desktop-nav a[href^="#"], .nav a[href^="#"]');
    let manualUntil = 0;

    // Підсвічування активного пункту в нижній та верхній навігації
    function setActive(id) {
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
      });
    }

    const order = ['library', 'categories', 'how-it-works', 'saved'];
    let activeId = 'library';

    navLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        const id = (link.getAttribute('href') || '').replace('#', '');
        if (!id) return;
        event.preventDefault();
        manualUntil = Date.now() + 600; // не перебиваємо під час вайпу
        const direction = order.indexOf(id) >= order.indexOf(activeId) ? 'forward' : 'backward';
        activeId = id;
        setActive(id);
        if (global.history?.replaceState) global.history.replaceState(null, '', `#${id}`);
        if (global.UAL?.router) {
          global.UAL.router.wipeToSection(id, { direction });
        } else {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    global.addEventListener('ual:section-change', (event) => {
      activeId = event.detail || activeId;
    });

    function syncActiveByScroll() {
      if (Date.now() < manualUntil) return;
      const authView = $('#auth-view');
      const profileView = $('#profile-view');
      if ((authView && !authView.classList.contains('hidden')) ||
          (profileView && !profileView.classList.contains('hidden'))) return;

      const line = global.innerHeight * 0.35;
      let best = null;
      let bestDist = Infinity;

      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > global.innerHeight) return;
        const dist = Math.abs((rect.top + rect.bottom) / 2 - line);
        const score = rect.top <= line && rect.bottom >= line ? dist * 0.1 : dist;
        if (score < bestDist) {
          bestDist = score;
          best = section;
        }
      });

      if (best && best.id !== activeId) {
        activeId = best.id;
        setActive(best.id);
        document.dispatchEvent(new CustomEvent('ual:section-change', { detail: best.id }));
      }
    }

    let ticking = false;
    global.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      global.requestAnimationFrame(() => {
        ticking = false;
        syncActiveByScroll();
      });
    }, { passive: true });
    global.addEventListener('resize', syncActiveByScroll, { passive: true });
    global.addEventListener('hashchange', () => setActive((global.location.hash || '').replace('#', '')));
    syncActiveByScroll();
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
        $$('.mobile-nav a, .desktop-nav a, .nav a').forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === '#library');
        });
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
    const profileButton = $('#profileButton');
    const mobileProfile = $('#mobileProfile');

    if (logoutButton) logoutButton.style.setProperty('display', user ? 'flex' : 'none');
    if (loginButton) loginButton.style.setProperty('display', user ? 'none' : 'flex');
    if (mobileLogin) mobileLogin.style.setProperty('display', user ? 'none' : 'inline-flex');
    if (profileButton) profileButton.style.setProperty('display', user ? 'inline-flex' : 'none');
    if (mobileProfile) mobileProfile.style.setProperty('display', 'inline-flex');
  }

  global.UAL = global.UAL || {};
  global.UAL.navbar = { initNavbar, updateAuthUI };
})(window);
