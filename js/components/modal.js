(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;

  function initPublishModal({ requireAuth }) {
    const publishModal = $('#publishModal');
    if (!publishModal) return { open: () => {}, close: () => {} };

    const openButtons = [
      '#openPublish',
      '#heroPublish',
      '#emptyPublish',
      '#promoPublish',
      '#mobilePublish'
    ].map((selector) => $(selector)).filter(Boolean);

    const closeButton = $('#closePublish');
    const cancelButton = $('#cancelPublish');
    const overlay = $('.modal-overlay', publishModal);

    function open() {
      if (typeof requireAuth === 'function' && !requireAuth()) return;
      publishModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      publishModal.classList.remove('active');
      document.body.style.overflow = '';
    }

    $$('button', publishModal)
      .filter((button) => button.id === 'closePublish' || button.id === 'cancelPublish')
      .forEach((button) => button.addEventListener('click', close));

    if (closeButton) closeButton.addEventListener('click', close);
    if (cancelButton) cancelButton.addEventListener('click', close);
    if (overlay) overlay.addEventListener('click', close);

    openButtons.forEach((button) => button.addEventListener('click', open));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && publishModal.classList.contains('active')) close();
    });

    return { open, close };
  }

  global.UAL = global.UAL || {};
  global.UAL.modal = { initPublishModal };
})(window);
