(function (global) {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDXiLOi_lFBjffofMAFMUCjPvRTpBl2Grg",
    authDomain: "videovortex-235cd.firebaseapp.com",
    databaseURL: "https://videovortex-235cd-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "videovortex-235cd",
    storageBucket: "videovortex-235cd.appspot.com",
    messagingSenderId: "681594250269",
    appId: "1:681594250269:web:c6eb258b0803e8b7d052f4",
    measurementId: "G-5EBPY9YHSK"
  };

  function initFirebase() {
    if (typeof firebase === 'undefined') return null;
    if (!firebase.apps || !firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    const auth = typeof firebase.auth === 'function' ? firebase.auth() : null;
    const db = typeof firebase.database === 'function' ? firebase.database() : null;
    const storage = typeof firebase.storage === 'function' ? firebase.storage() : null;
    return { auth, db, storage };
  }

  const services = initFirebase();

  global.UAL = global.UAL || {};
  global.UAL.FIREBASE_CONFIG = FIREBASE_CONFIG;
  global.UAL.initFirebase = initFirebase;
  global.UAL.auth = services && services.auth;
  global.UAL.db = services && services.db;
  global.UAL.storage = services && services.storage;
  global.UAL.services = services;
})(window);
