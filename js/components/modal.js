(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;

  function openModal(modal) {
    if (!modal) return;
    // close other modals
    $$('.modal.active').forEach((m) => m.classList.remove('active'));
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('active');
    if (!$('.modal.active')) document.body.style.overflow = '';
  }

  function initPublishModal({ requireAuth }) {
    const publishModal = $('#publishModal');
    if (!publishModal) return { open: () => {}, close: () => {} };

    const openButtons = [
      '#openPublish',
      '#heroPublish',
      '#emptyPublish',
      '#promoPublish',
      '#mobilePublish',
      '#profile-publish-btn'
    ].map((selector) => $(selector)).filter(Boolean);

    const closeButton = $('#closePublish');
    const cancelButton = $('#cancelPublish');
    const overlay = publishModal.querySelector('.modal-overlay');

    function open() {
      if (typeof requireAuth === 'function' && !requireAuth()) return;
      openModal(publishModal);
    }

    function close() {
      closeModal(publishModal);
    }

    if (closeButton) closeButton.addEventListener('click', close);
    if (cancelButton) cancelButton.addEventListener('click', close);
    if (overlay) overlay.addEventListener('click', close);

    openButtons.forEach((button) => button.addEventListener('click', open));

    return { open, close };
  }

  function initInfoModals() {
    // open by data-open-modal
    document.addEventListener('click', (event) => {
      const openTrigger = event.target.closest('[data-open-modal]');
      if (openTrigger) {
        const id = openTrigger.getAttribute('data-open-modal');
        const modal = id ? document.getElementById(id) : null;
        if (modal) {
          event.preventDefault();
          openModal(modal);
        }
        return;
      }

      const closeTrigger = event.target.closest('[data-close-modal]');
      if (closeTrigger) {
        const id = closeTrigger.getAttribute('data-close-modal');
        const modal = id ? document.getElementById(id) : closeTrigger.closest('.modal');
        if (modal) {
          event.preventDefault();
          closeModal(modal);
        }
      }
    });

    // click on backdrop (outside card)
    $$('.modal').forEach((modal) => {
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const active = $$('.modal.active');
      if (!active.length) return;
      // close topmost (last)
      closeModal(active[active.length - 1]);
    });
  }

  global.UAL = global.UAL || {};
  global.UAL.modal = { initPublishModal, initInfoModals, openModal, closeModal };
})(window);
