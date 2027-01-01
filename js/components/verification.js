(function (global) {
  'use strict';

  const { el } = global.UAL.dom;
  const { showToast } = global.UAL.utils;

  function ensureVerificationGate() {
    if (document.getElementById('verification-gate')) return;
    const gate = el('div', { id: 'verification-gate', className: 'hidden' },
      el('div', { className: 'verification-modal vv-modal-card', role: 'dialog',
        'aria-modal': 'true', 'aria-labelledby': 'verification-title' },
        el('div', { className: 'verification-icon', 'aria-hidden': 'true', text: '✉️' }),
        el('h2', { id: 'verification-title', text: 'Підтвердіть електронну пошту' }),
        el('p', {
          style: { color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' },
          text: 'Ми надіслали лист із посиланням для підтвердження на адресу '
        }, ' ', el('strong', { id: 'verification-email' }), '. Підтвердьте пошту, щоб продовжити користування UkraineApps Library.'),
        el('div', { id: 'verification-status', className: 'vv-inline-feedback hidden', role: 'status' }),
        el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          el('button', {
            type: 'button', id: 'resend-verification-btn', className: 'btn btn-primary',
            text: 'Надіслати лист ще раз'
          }),
          el('button', {
            type: 'button', id: 'logout-verification-btn', className: 'btn',
            text: 'Вийти'
          })
        )
      )
    );
    document.body.appendChild(gate);
  }

  let verificationPoll = null;

  function clearVerificationGate() {
    if (verificationPoll) {
      global.clearInterval(verificationPoll);
      verificationPoll = null;
    }
    document.getElementById('verification-gate')?.classList.add('hidden');
  }

  function setVerificationGate(show, user) {
    if (!show) return clearVerificationGate();
    ensureVerificationGate();
    const gate = document.getElementById('verification-gate');
    if (!gate) return;
    const emailNode = document.getElementById('verification-email');
    if (emailNode) emailNode.textContent = (user && user.email) || '';
    gate.classList.remove('hidden');

    if (!verificationPoll) {
      verificationPoll = global.setInterval(async () => {
        const current = UAL.auth && UAL.auth.currentUser;
        if (!current) return clearVerificationGate();
        try {
          await current.reload();
          if (current.emailVerified) {
            clearVerificationGate();
            showToast('Електронну пошту підтверджено', 'success');
            global.location.reload();
          }
        } catch (error) {
          console.warn('Помилка перевірки email:', error);
        }
      }, 4000);
    }
  }

  function initVerificationGate({ auth, onVerified }) {
    if (!auth) return;
    ensureVerificationGate();

    document.getElementById('resend-verification-btn')?.addEventListener('click', async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        await user.sendEmailVerification();
        const status = document.getElementById('verification-status');
        if (status) {
          status.textContent = 'Лист надіслано ще раз. Перевірте пошту.';
          status.classList.remove('hidden');
        }
        showToast('Лист верифікації надіслано повторно', 'success');
      } catch (error) {
        showToast('Помилка надсилання листа: ' + error.message, 'error');
      }
    });

    document.getElementById('logout-verification-btn')?.addEventListener('click', async () => {
      try { await auth.signOut(); } catch (_) {}
      clearVerificationGate();
    });

    global.addEventListener?.('focus', async () => {
      const current = auth.currentUser;
      if (!current || document.getElementById('verification-gate')?.classList.contains('hidden')) return;
      try {
        await current.reload();
        if (current.emailVerified) {
          clearVerificationGate();
          global.location.reload();
        }
      } catch (_) {}
    });

    auth.onAuthStateChanged((user) => {
      if (typeof onVerified === 'function') onVerified(user);
      setVerificationGate(Boolean(user && !user.emailVerified), user);
    });
  }

  global.UAL = global.UAL || {};
  global.UAL.verification = {
    ensureVerificationGate,
    clearVerificationGate,
    setVerificationGate,
    initVerificationGate
  };
})(window);
