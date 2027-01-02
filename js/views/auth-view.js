(function (global) {
  'use strict';

  const UAL = global.UAL;
  const $ = UAL.dom.$;

  /* Перемикання views: Бібліотека ↔ Авторизація */
  function initAuthView({ onSuccess } = {}) {
    const libraryView = $('#library-view');
    const authView = $('#auth-view');
    if (!libraryView || !authView) return { showLibrary() {}, showAuth() {} };

    function switchView(name) {
      if (UAL.router) return UAL.router.navigate(name);
      authView.classList.toggle('hidden', name !== 'auth');
      libraryView.classList.toggle('hidden', name !== 'library');
    }

    function showLibrary() {
      switchView('library');
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showAuth() {
      switchAuthMode('login');
      switchView('auth');
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    $('#loginButton')?.addEventListener('click', showAuth);
    $('#mobileLogin')?.addEventListener('click', showAuth);

    initAuthForms({
      onSuccess: () => {
        showLibrary();
        if (typeof onSuccess === 'function') onSuccess();
      },
      onGuest: showLibrary
    });

    const view = { showLibrary, showAuth };
    UAL.authView = view;
    return view;
  }

  function setAuthEnteringState(mode, label) {
    const card = $('#auth-card');
    const banner = $('#auth-entering-banner');
    const spinner = $('#auth-entering-spinner');
    const check = $('#auth-entering-check');
    const labelEl = $('#auth-entering-label');
    if (!card || !banner || !labelEl) return;

    card.classList.remove('is-entering', 'is-success');

    if (mode === 'entering') {
      card.classList.add('is-entering');
      banner.classList.remove('hidden');
      spinner?.classList.remove('hidden');
      check?.classList.add('hidden');
      labelEl.textContent = label || 'Виконується вхід...';
    } else if (mode === 'success') {
      card.classList.add('is-success');
      banner.classList.remove('hidden');
      spinner?.classList.add('hidden');
      check?.classList.remove('hidden');
      labelEl.textContent = label || 'Ласкаво просимо!';
    } else {
      banner.classList.add('hidden');
      spinner?.classList.remove('hidden');
      check?.classList.add('hidden');
    }
  }

  function notify(message, type) {
    const slot = $('#auth-feedback-slot');
    if (!slot) return UAL.utils.showToast(message, type);
    slot.className = 'vv-inline-feedback' + (type ? ' ' + type : '');
    slot.textContent = message;
    slot.setAttribute('role', 'status');
  }

  function clearNotify() {
    const slot = $('#auth-feedback-slot');
    if (slot) {
      slot.className = 'vv-inline-feedback hidden';
      slot.textContent = '';
    }
  }

  function switchAuthMode(mode) {
    setAuthEnteringState('idle');
    clearNotify();
    $('#tab-login-btn')?.classList.toggle('btn-primary', mode === 'login');
    $('#tab-signup-btn')?.classList.toggle('btn-primary', mode === 'signup');
    $('#login-form')?.classList.toggle('hidden', mode !== 'login');
    $('#signup-form')?.classList.toggle('hidden', mode !== 'signup');
    $('#reset-password-form')?.classList.toggle('hidden', mode !== 'reset');
  }

  function bindPasswordToggles() {
    UAL.dom.$$('.password-toggle-btn').forEach((button) => {
      button.addEventListener('click', () => {
        const targetId = button.getAttribute('data-toggle-password');
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        const icon = button.querySelector('.material-symbols');
        if (icon) icon.textContent = show ? 'visibility_off' : 'visibility';
        button.setAttribute('aria-pressed', show ? 'true' : 'false');
        input.focus();
      });
    });
  }

  function resetPasswordFields() {
    UAL.dom.$$('.password-toggle-btn').forEach((button) => {
      const input = document.getElementById(button.getAttribute('data-toggle-password'));
      const icon = button.querySelector('.material-symbols');
      if (input) input.type = 'password';
      if (icon) icon.textContent = 'visibility';
      button.setAttribute('aria-pressed', 'false');
    });
  }

  /* Форми входу, реєстрації та відновлення пароля (як у VideoVortex) */
  function initAuthForms({ onSuccess, onGuest } = {}) {
    const { auth, db } = UAL.services || {};
    if (!auth) return;

    bindPasswordToggles();

    $('#tab-login-btn')?.addEventListener('click', () => switchAuthMode('login'));
    $('#tab-signup-btn')?.addEventListener('click', () => switchAuthMode('signup'));
    $('#open-reset-form-btn')?.addEventListener('click', () => switchAuthMode('reset'));
    $('#back-to-login-btn')?.addEventListener('click', () => switchAuthMode('login'));
    $('#guest-login-btn')?.addEventListener('click', () => typeof onGuest === 'function' && onGuest());

    async function completeAuthFlow(message) {
      setAuthEnteringState('success', 'Ласкаво просимо!');
      await new Promise((resolve) => global.setTimeout(resolve, 320));
      setAuthEnteringState('idle');
      UAL.utils.showToast(message || 'Успішний вхід!', 'success');
      if (typeof onSuccess === 'function') onSuccess();
      else global.location.href = 'index.html';
    }

    $('#login-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = $('#login-email')?.value.trim();
      const password = $('#login-password')?.value;
      if (!email || !password) return notify('Введіть email та пароль.', 'error');

      clearNotify();
      setAuthEnteringState('entering', 'Виконується вхід...');
      try {
        await auth.signInWithEmailAndPassword(email, password);
        event.target.reset();
        resetPasswordFields();
        await completeAuthFlow('Успішний вхід!');
      } catch (error) {
        console.error(error);
        setAuthEnteringState('idle');
        notify(UAL.utils.firebaseError(error), 'error');
      }
    });

    $('#signup-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = $('#signup-name')?.value.trim();
      const supername = $('#signup-supername')?.value.trim();
      const email = $('#signup-email')?.value.trim();
      const birthdate = $('#signup-birthdate')?.value;
      const password = $('#signup-password')?.value;
      const confirmation = $('#signup-confirm-password')?.value;

      if (!name || !email || !password || !confirmation || !birthdate) {
        return notify('Заповніть усі обов’язкові поля.', 'error');
      }
      if (password !== confirmation) return notify('Паролі не співпадають.', 'error');
      if (password.length < 6) return notify('Пароль має містити щонайменше 6 символів.', 'error');

      const [year, month, day] = birthdate.split('-');
      const formattedBirthdate = `${day}.${month}.${year}`;
      const birthYear = parseInt(year, 10);

      const button = $('#signup-submit-btn');
      if (button) button.disabled = true;
      clearNotify();
      setAuthEnteringState('entering', 'Створення акаунта...');

      try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        await db.ref('users/' + userCredential.user.uid).set({
          name,
          supername: supername || name.toLowerCase().replace(/\s+/g, '_'),
          email,
          birthdate: formattedBirthdate,
          birthYear,
          privateProfile: false,
          createdAt: new Date().toISOString()
        });
        event.target.reset();
        resetPasswordFields();
        await completeAuthFlow('Акаунт успішно створено!');
      } catch (error) {
        console.error(error);
        setAuthEnteringState('idle');
        notify(UAL.utils.firebaseError(error), 'error');
      } finally {
        if (button) button.disabled = false;
      }
    });

    $('#reset-password-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = $('#reset-email')?.value.trim();
      if (!email) return notify('Введіть електронну пошту.', 'error');

      clearNotify();
      setAuthEnteringState('entering', 'Надсилання листа...');
      try {
        await auth.sendPasswordResetEmail(email);
        event.target.reset();
        setAuthEnteringState('idle');
        switchAuthMode('login');
        notify('Лист для скидання пароля надіслано на пошту.', 'success');
      } catch (error) {
        console.error(error);
        setAuthEnteringState('idle');
        notify(UAL.utils.firebaseError(error), 'error');
      }
    });
  }

  UAL.authViewInit = initAuthView;
  UAL.switchAuthMode = switchAuthMode;
})(window);
