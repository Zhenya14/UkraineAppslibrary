(function (global) {
  'use strict';

  const VIEW_IDS = {
    library: 'library-view',
    auth: 'auth-view',
    profile: 'profile-view'
  };

  const SECTION_ORDER = ['library', 'categories', 'how-it-works'];
  const TRANSITION_CLASSES = [
    'vv-view-initial',
    'vv-view-entering',
    'vv-view-leaving',
    'vv-dir-forward',
    'vv-dir-backward',
    'vv-dir-push-detail',
    'vv-dir-predictive-back',
    'ual-wipe-forward',
    'ual-wipe-backward'
  ];

  let currentView = 'library';
  let hasRenderedFirstView = false;
  let leavingSection = null;
  let transitionTimer = null;
  let wipeTimer = null;
  let navIndex = 0;
  let gesture = null;

  function isReducedMotion() {
    return Boolean(
      document.body?.classList.contains('reduced-motion') ||
      global.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    );
  }

  function clearTransitionClasses(el) {
    if (!el) return;
    el.classList.remove(...TRANSITION_CLASSES);
    el.style.top = '';
    el.style.transform = '';
    el.style.opacity = '';
    el.style.borderRadius = '';
    el.style.transition = '';
  }

  function finalizeLeavingSection() {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    if (leavingSection) {
      clearTransitionClasses(leavingSection);
      if (VIEW_IDS[currentView] !== leavingSection.id) {
        leavingSection.classList.add('hidden');
      }
      leavingSection = null;
    }
    Object.values(VIEW_IDS).forEach((id) => {
      const section = document.getElementById(id);
      if (!section) return;
      section.classList.remove(...TRANSITION_CLASSES);
    });
  }

  function resolveDirection(prevView, targetView, options = {}) {
    if (options.direction) return options.direction;
    if (options.isBack) return 'predictive-back';
    if (prevView === 'library' && targetView !== 'library') return 'push-detail';
    if (prevView !== 'library' && targetView === 'library') return 'predictive-back';
    return 'forward';
  }

  function navigate(viewName, options = {}) {
    const targetView = VIEW_IDS[viewName] ? viewName : 'library';
    const prevView = currentView;

    if (hasRenderedFirstView && prevView === targetView && !options.force) {
      global.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    finalizeLeavingSection();

    const outgoingEl = document.getElementById(VIEW_IDS[prevView]);
    const incomingEl = document.getElementById(VIEW_IDS[targetView]);
    const prevScrollY = global.scrollY || document.documentElement.scrollTop || 0;
    const reduced = isReducedMotion();

    currentView = targetView;
    navIndex += 1;

    if (!hasRenderedFirstView || reduced || !incomingEl || !outgoingEl || outgoingEl === incomingEl) {
      Object.entries(VIEW_IDS).forEach(([key, id]) => {
        const section = document.getElementById(id);
        if (!section) return;
        clearTransitionClasses(section);
        section.classList.toggle('hidden', key !== targetView);
      });
      if (!hasRenderedFirstView && incomingEl && !reduced) {
        incomingEl.classList.add('vv-view-initial');
        transitionTimer = global.setTimeout(() => {
          incomingEl.classList.remove('vv-view-initial');
          transitionTimer = null;
        }, 260);
      }
      hasRenderedFirstView = true;
    } else {
      const dirClass = `vv-dir-${resolveDirection(prevView, targetView, options)}`;
      const baseTop = (global.innerWidth || 0) <= 768 ? 14 : 20;

      Object.entries(VIEW_IDS).forEach(([key, id]) => {
        const section = document.getElementById(id);
        if (!section) return;
        clearTransitionClasses(section);
        if (section !== outgoingEl && section !== incomingEl) {
          section.classList.add('hidden');
        }
      });

      outgoingEl.classList.remove('hidden');
      if (prevScrollY > 0) {
        outgoingEl.style.top = `${baseTop - prevScrollY}px`;
      }
      outgoingEl.classList.add('vv-view-leaving', dirClass);
      leavingSection = outgoingEl;

      incomingEl.classList.remove('hidden');
      incomingEl.classList.add('vv-view-entering', dirClass);
      void incomingEl.offsetWidth;

      transitionTimer = global.setTimeout(() => {
        finalizeLeavingSection();
      }, 360);
    }

    if (prevScrollY > 0) {
      global.scrollTo({ top: 0, behavior: 'instant' });
    }

    global.UALBus?.emit?.('router:change', { view: targetView });
    document.dispatchEvent(new CustomEvent('ual:view-change', { detail: targetView }));
  }

  /* Вайп-перехід між секціями всередині бібліотеки (нижня/верхня навігація) */
  function wipeToSection(sectionId, options = {}) {
    const target = document.getElementById(sectionId);
    if (!target) return;
    const view = document.getElementById(VIEW_IDS.library);
    if (!view || view.classList.contains('hidden')) {
      navigate('library');
      global.requestAnimationFrame(() => scrollWithWipe(target, options.direction));
      return;
    }
    scrollWithWipe(target, options.direction);
  }

  function scrollWithWipe(target, direction) {
    const view = document.getElementById(VIEW_IDS.library);
    if (!view) return;

    const top = Math.max(0, target.getBoundingClientRect().top + (global.scrollY || 0) - 12);

    if (isReducedMotion()) {
      global.scrollTo({ top, behavior: 'auto' });
      return;
    }

    if (wipeTimer) clearTimeout(wipeTimer);
    view.classList.remove('ual-wipe-forward', 'ual-wipe-backward');
    void view.offsetWidth;

    global.scrollTo({ top, behavior: 'instant' });
    view.classList.add(direction === 'backward' ? 'ual-wipe-backward' : 'ual-wipe-forward');
    document.dispatchEvent(new CustomEvent('ual:section-change', { detail: target.id }));
    wipeTimer = global.setTimeout(() => {
      view.classList.remove('ual-wipe-forward', 'ual-wipe-backward');
      wipeTimer = null;
    }, 320);
  }

  /* Жести свайпу: перемикання секцій та повернення назад (як у VideoVortex) */
  function isBlockedTarget(el) {
    if (!el || typeof el.closest !== 'function') return false;
    if (el.closest('input, textarea, select, button, a, .smart-menu, .mobile-nav, [data-no-swipe]')) {
      return true;
    }
    if (document.querySelector('.modal.active, #verification-gate:not(.hidden)')) {
      return true;
    }
    let cur = el;
    while (cur && cur !== document.body) {
      if (cur.scrollWidth > cur.clientWidth + 6) {
        const ox = global.getComputedStyle(cur).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function activeSection() {
    const line = global.innerHeight * 0.35;
    let best = 'library';
    let bestDist = Infinity;
    SECTION_ORDER.forEach((id) => {
      const sec = document.getElementById(id);
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > global.innerHeight) return;
      const dist = Math.abs((r.top + r.bottom) / 2 - line);
      if (dist < bestDist) {
        bestDist = dist;
        best = id;
      }
    });
    return best;
  }

  function initSwipeGestures() {
    document.addEventListener('touchstart', (e) => {
      if (isReducedMotion() || !e.touches || e.touches.length !== 1) return;
      if (isBlockedTarget(e.target)) return;
      const touch = e.touches[0];
      const section = document.getElementById(VIEW_IDS[currentView]);
      if (!section || section.classList.contains('hidden')) return;

      gesture = {
        startX: touch.clientX,
        startY: touch.clientY,
        dx: 0,
        startTime: Date.now(),
        axis: null,
        isEdgeBack: touch.clientX <= 26 && currentView !== 'library',
        section
      };
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!gesture || !e.touches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      gesture.dx = dx;

      if (!gesture.axis) {
        if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
          gesture = null;
          return;
        }
        if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          gesture.axis = 'x';
        }
      }

      if (gesture.axis === 'x') {
        const damp = Math.max(-72, Math.min(72, dx * 0.26));
        gesture.section.style.transition = 'none';
        gesture.section.style.transform = `translate3d(${damp}px, 0, 0)`;
        gesture.section.style.opacity = String(Math.max(0.78, 1 - Math.abs(dx) / 900));
      }
    }, { passive: true });

    const endGesture = () => {
      if (!gesture) return;
      const g = gesture;
      gesture = null;

      if (g.axis !== 'x') return;
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const vx = Math.abs(g.dx) / elapsed;
      const committed = Math.abs(g.dx) > 68 || (Math.abs(g.dx) > 36 && vx > 0.45);

      const reset = () => {
        g.section.style.transition = 'transform 0.22s cubic-bezier(0.2, 0, 0, 1), opacity 0.22s ease';
        g.section.style.transform = '';
        g.section.style.opacity = '';
        global.setTimeout(() => { g.section.style.transition = ''; }, 240);
      };

      if (!committed) return reset();

      g.section.style.transition = '';
      g.section.style.transform = '';
      g.section.style.opacity = '';

      if (g.isEdgeBack && g.dx > 0) {
        navigate('library', { isBack: true });
        return;
      }

      if (currentView !== 'library') {
        if (g.dx > 0) navigate('library', { isBack: true });
        return;
      }

      const idx = SECTION_ORDER.indexOf(activeSection());
      const nextIdx = Math.max(0, Math.min(SECTION_ORDER.length - 1, idx + (g.dx < 0 ? 1 : -1)));
      if (SECTION_ORDER[nextIdx] !== SECTION_ORDER[idx]) {
        wipeToSection(SECTION_ORDER[nextIdx], { direction: g.dx < 0 ? 'forward' : 'backward' });
      }
    };

    document.addEventListener('touchend', endGesture, { passive: true });
    document.addEventListener('touchcancel', endGesture, { passive: true });
  }

  function init() {
    currentView = Object.entries(VIEW_IDS).find(([, id]) => {
      const el = document.getElementById(id);
      return el && !el.classList.contains('hidden');
    })?.[0] || 'library';
    hasRenderedFirstView = true;
    initSwipeGestures();
  }

  global.UAL = global.UAL || {};
  global.UAL.router = {
    init,
    navigate,
    wipeToSection,
    getCurrentView: () => currentView
  };
  global.UALBus = global.UALBus || { emit() {} };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
