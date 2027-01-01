(function (global) {
  'use strict';

  const ADMIN_UID = 'L7FRYTytp6MhWbgq69w5mPFy0bJ3';

  function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = String(value == null ? '' : value);
    return div.innerHTML;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function showToast(message, type) {
    let container = document.getElementById('ual-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'ual-toast-container';
      container.className = 'vv-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'vv-toast';
    if (type === 'error') {
      toast.style.borderColor = 'rgba(239, 68, 68, 0.45)';
    } else if (type === 'success') {
      toast.style.borderColor = 'rgba(16, 185, 129, 0.45)';
    }
    toast.textContent = message;
    container.appendChild(toast);
    global.setTimeout(() => toast.remove(), 4200);
  }

  function firebaseError(error) {
    switch (error && error.code) {
      case 'auth/invalid-email':
        return 'Неправильний формат email.';
      case 'auth/user-not-found':
        return 'Користувача з таким email не знайдено.';
      case 'auth/wrong-password':
        return 'Неправильний пароль.';
      case 'auth/invalid-credential':
        return 'Неправильний email або пароль.';
      case 'auth/email-already-in-use':
        return 'Цей email вже використовується.';
      case 'auth/weak-password':
        return 'Пароль має містити щонайменше 6 символів.';
      case 'auth/network-request-failed':
        return 'Помилка мережі. Перевірте підключення до Інтернету.';
      case 'auth/too-many-requests':
        return 'Забагато спроб. Спробуйте пізніше.';
      default:
        return 'Сталася помилка. Спробуйте ще раз.';
    }
  }

  function canManageBook(uid, currentUserUid) {
    return Boolean(currentUserUid && (currentUserUid === uid || currentUserUid === ADMIN_UID));
  }

  global.UAL = global.UAL || {};
  global.UAL.utils = {
    ADMIN_UID,
    escapeHtml,
    formatFileSize,
    showToast,
    firebaseError,
    canManageBook
  };
})(window);
