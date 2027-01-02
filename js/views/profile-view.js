(function (global) {
  'use strict';

  const UAL = global.UAL;
  const { $, $$ } = UAL.dom;
  const { ADMIN_UID, showToast, firebaseError } = UAL.utils;

  let services = null;
  let isOpen = false;
  let bound = false;

  function setProfileNavActive(active) {
    ['#navProfileBtn', '#mobileProfile', '#profileButton'].forEach((selector) => {
      $(selector)?.classList.toggle('active', Boolean(active));
    });
  }

  function hideProfileView() {
    isOpen = false;
    setProfileNavActive(false);
  }

  function showProfile() {
    if (!$('#profile-view')) return;
    isOpen = true;
    setProfileNavActive(true);
    if (UAL.router) {
      UAL.router.navigate('profile');
    } else {
      $('#library-view')?.classList.add('hidden');
      $('#auth-view')?.classList.add('hidden');
      $('#profile-view').classList.remove('hidden');
    }
    global.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }

  function initials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase() || '?';
  }

  function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function setText(selector, value) {
    const node = $(selector);
    if (node) node.textContent = value || '';
  }

  function setBadge(selector, visible, tone) {
    const node = $(selector);
    if (!node) return;
    node.classList.toggle('hidden', !visible);
    if (tone) node.setAttribute('data-tone', tone);
  }

  async function renderBooks(user) {
    const container = $('#profile-books');
    if (!container) return 0;
    container.textContent = '';

    if (!services || !services.db) return 0;

    let books = {};
    try {
      const snap = await services.db.ref('library/books').once('value');
      books = snap.val() || {};
    } catch (error) {
      console.error('Не вдалося завантажити матеріали профілю:', error);
      container.textContent = 'Не вдалося завантажити матеріали.';
      return 0;
    }

    const own = Object.entries(books).filter(([, book]) => book && book.uid === user.uid);
    const categories = new Set();

    if (!own.length) {
      const empty = document.createElement('p');
      empty.className = 'profile-empty';
      empty.textContent = 'Ви ще не опублікували жодного матеріалу. Натисніть «Опублікувати», щоб додати перший.';
      container.appendChild(empty);
      return 0;
    }

    own.forEach(([bookId, book]) => {
      if (book.category) categories.add(book.category);
      const row = document.createElement('div');
      row.className = 'profile-book-row';
      row.dataset.category = book.category || '';

      const info = document.createElement('div');
      info.className = 'profile-book-info';

      const title = document.createElement('strong');
      title.textContent = book.title || 'Матеріал без назви';

      const meta = document.createElement('small');
      meta.textContent = [book.category, book.fileName].filter(Boolean).join(' · ');

      info.append(title, meta);
      row.appendChild(info);

      row.appendChild(UAL.bookCard.createDeleteButton(book, bookId, {
        db: services.db,
        storage: services.storage,
        currentUserUid: user.uid,
        onDeleted: () => {
          const rows = [...container.querySelectorAll('.profile-book-row')];
          setText('#profile-stat-books', String(rows.length));
          setText('#profile-stat-categories', String(new Set(rows.map((r) => r.dataset.category).filter(Boolean)).size));
          if (!rows.length) {
            const empty = document.createElement('p');
            empty.className = 'profile-empty';
            empty.textContent = 'Ви ще не опублікували жодного матеріалу. Натисніть «Опублікувати», щоб додати перший.';
            container.appendChild(empty);
          }
        }
      }));

      container.appendChild(row);
    });

    return categories.size;
  }

  async function render() {
    if (!isOpen) return;
    const guest = $('#profile-guest');
    const authBlock = $('#profile-authenticated');
    const user = services?.auth?.currentUser || null;

    if (!user) {
      guest?.classList.remove('hidden');
      authBlock?.classList.add('hidden');
      return;
    }

    guest?.classList.add('hidden');
    authBlock?.classList.remove('hidden');

    let data = {};
    try {
      const snap = await services.db.ref('users/' + user.uid).once('value');
      data = snap.val() || {};
    } catch (error) {
      console.error('Не вдалося завантажити дані профілю:', error);
    }

    if (!isOpen || services?.auth?.currentUser?.uid !== user.uid) return;

    const name = data.name || user.displayName || (user.email || '').split('@')[0] || 'Користувач';
    const supername = data.supername || name.toLowerCase().replace(/\s+/g, '_');
    const email = data.email || user.email || '';

    const avatar = $('#profile-avatar');
    if (avatar) {
      avatar.textContent = initials(name);
      avatar.style.background = data.avatarColor || 'linear-gradient(145deg, var(--accent-primary), var(--accent-hover))';
    }

    setText('#profile-display-name', name);
    setText('#profile-handle', '@' + String(supername).replace(/^@/, ''));
    setText('#profile-email', email);
    setText('#profile-created', data.createdAt
      ? `Учасник з ${formatDate(data.createdAt)}`
      : (user.metadata?.creationTime ? `Учасник з ${formatDate(user.metadata.creationTime)}` : ''));

    setBadge('#profile-admin-badge', user.uid === ADMIN_UID, 'info');
    setBadge('#profile-verified-badge', Boolean(user.emailVerified), 'success');

    const categoryCount = await renderBooks(user);
    if (!isOpen) return;
    setText('#profile-stat-books', String($('#profile-books')?.querySelectorAll('.profile-book-row').length || 0));
    setText('#profile-stat-categories', String(categoryCount));
    setText('#profile-stat-status', user.emailVerified ? 'Підтверджено' : 'Очікує підтвердження');

    // Форма редагування
    const nameInput = $('#profile-edit-name');
    if (nameInput && document.activeElement !== nameInput) nameInput.value = data.name || '';
    const superInput = $('#profile-edit-supername');
    if (superInput && document.activeElement !== superInput) superInput.value = data.supername || '';
    const bioInput = $('#profile-edit-bio');
    if (bioInput && document.activeElement !== bioInput) bioInput.value = data.bio || '';
    const privateInput = $('#profile-edit-private');
    if (privateInput) privateInput.checked = data.privateProfile === true;

    // Безпека
    setText('#profile-security-email', email);
    const state = $('#profile-verification-state');
    if (state) {
      const verified = Boolean(user.emailVerified);
      state.textContent = verified ? 'Підтверджено' : 'Не підтверджено';
      state.setAttribute('data-tone', verified ? 'success' : 'warning');
    }
    const sendVerification = $('#profile-send-verification');
    if (sendVerification) sendVerification.classList.toggle('hidden', Boolean(user.emailVerified));
  }

  function feedback(message, type) {
    const slot = $('#profile-feedback');
    if (!slot) return showToast(message, type);
    slot.className = 'vv-inline-feedback' + (type ? ' ' + type : '');
    slot.textContent = message;
  }

  function bindEvents() {
    if (bound) return;
    bound = true;

    ['#navProfileBtn', '#profileButton', '#mobileProfile'].forEach((selector) => {
      $(selector)?.addEventListener('click', showProfile);
    });
    $$('[data-open-profile]').forEach((button) => button.addEventListener('click', showProfile));

    ['#profile-back-btn', '#profile-guest-back'].forEach((selector) => {
      $(selector)?.addEventListener('click', () => UAL.authView?.showLibrary());
    });
    $('#profile-guest-login')?.addEventListener('click', () => UAL.authView?.showAuth());

    $('#profile-logout-btn')?.addEventListener('click', () => services?.auth?.signOut());

    $('#profile-send-verification')?.addEventListener('click', async () => {
      const user = services?.auth?.currentUser;
      if (!user) return;
      try {
        await user.sendEmailVerification();
        showToast('Лист підтвердження надіслано на пошту.', 'success');
      } catch (error) {
        showToast(firebaseError(error), 'error');
      }
    });

    $('#profile-reset-password')?.addEventListener('click', async () => {
      const email = services?.auth?.currentUser?.email;
      if (!email) return;
      try {
        await services.auth.sendPasswordResetEmail(email);
        showToast('Лист для скидання пароля надіслано на пошту.', 'success');
      } catch (error) {
        showToast(firebaseError(error), 'error');
      }
    });

    $('#profile-edit-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const user = services?.auth?.currentUser;
      if (!user || !services.db) return;

      const name = $('#profile-edit-name')?.value.trim();
      const supername = $('#profile-edit-supername')?.value.trim();
      const bio = $('#profile-edit-bio')?.value.trim() || '';
      const privateProfile = Boolean($('#profile-edit-private')?.checked);
      if (!name) return feedback('Введіть ім’я.', 'error');

      const button = $('#profile-save-btn');
      if (button) button.disabled = true;
      try {
        await services.db.ref('users/' + user.uid).update({
          name,
          supername: supername || name.toLowerCase().replace(/\s+/g, '_'),
          bio,
          privateProfile,
          updatedAt: new Date().toISOString()
        });
        feedback('Зміни профілю збережено.', 'success');
        showToast('Профіль оновлено', 'success');
        await render();
      } catch (error) {
        console.error(error);
        feedback(firebaseError(error), 'error');
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function initProfileView({ auth, db, storage } = {}) {
    services = { auth, db, storage };
    bindEvents();

    // Перемикання view-ів: авторизація/бібліотека закриває профіль
    if (UAL.authView) {
      const authShowAuth = UAL.authView.showAuth;
      const authShowLibrary = UAL.authView.showLibrary;
      UAL.authView.showAuth = function () {
        hideProfileView();
        return authShowAuth.apply(this, arguments);
      };
      UAL.authView.showLibrary = function () {
        hideProfileView();
        return authShowLibrary.apply(this, arguments);
      };
    }

    document.addEventListener('ual:view-change', (event) => {
      const view = event.detail;
      isOpen = view === 'profile';
      setProfileNavActive(isOpen);
      if (isOpen) render();
    });

    auth?.onAuthStateChanged?.(() => {
      if (isOpen) render();
    });

    const view = { showProfile, hideProfileView, refresh: render, showLibrary: () => UAL.authView?.showLibrary() };
    UAL.profileView = view;
    return view;
  }

  UAL.profileViewInit = initProfileView;
})(window);
