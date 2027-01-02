(function (global) {
  'use strict';

  const UAL = global.UAL;

  function bootstrap() {
    if (!UAL) return;
    if (!UAL.services) {
      console.warn('UkraineApps Library: Firebase не ініціалізовано (обмежений режим).');
    }

    const { auth, db, storage } = UAL.services || UAL;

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
        UAL.profileView?.refresh();
      }
    });
    UAL.profileViewInit({ auth, db, storage });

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
        UAL.profileView?.refresh();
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
