(function (global) {
  'use strict';

  const UAL = global.UAL;

  function bootstrap() {
    if (!UAL || !UAL.services) {
      console.error('UkraineApps Library: Firebase не ініціалізовано.');
      return;
    }

    const { auth, db, storage } = UAL.services;

    UAL.navbar.initNavbar();

    UAL.modal.initPublishModal({
      requireAuth: () => {
        if (auth.currentUser) return true;
        UAL.utils.showToast('Потрібно увійти в акаунт', 'error');
        UAL.authView?.showAuth();
        return false;
      }
    });
    UAL.modal.initInfoModals();

    UAL.publishViewInit({ auth, db, storage });
    UAL.libraryViewInit({ db });
    UAL.authViewInit({
      onSuccess: () => {
        UAL.libraryView?.refreshPermissions();
      }
    });

    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton && auth) {
      logoutButton.addEventListener('click', () => auth.signOut());
    }

    UAL.verification.initVerificationGate({
      auth,
      onVerified: (user) => {
        UAL.store.setUser(user ? user.uid : null);
        UAL.navbar.updateAuthUI(user);
        UAL.libraryView?.refreshPermissions();
      }
    });

    console.log('UkraineApps Library запущено (модульна архітектура).');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
