(function (global) {
  'use strict';

  const state = {
    currentUser: null,
    activeCategory: null
  };

  function setUser(uid) {
    state.currentUser = uid || null;
  }

  function getUser() {
    return state.currentUser;
  }

  function setCategory(category) {
    state.activeCategory = category || null;
  }

  function getCategory() {
    return state.activeCategory;
  }

  global.UAL = global.UAL || {};
  global.UAL.state = state;
  global.UAL.store = { setUser, getUser, setCategory, getCategory };
})(window);
