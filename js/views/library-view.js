(function (global) {
  'use strict';

  const { $, $$ } = global.UAL.dom;
  const { state, store } = global.UAL;
  const { createBookCard, createDeleteButton } = global.UAL.bookCard;
  const { canManageBook } = global.UAL.utils;

  function applyFilter(grid, category, query) {
    const q = (query || '').trim().toLowerCase();
    $$('.library-book', grid).forEach((card) => {
      const matchesCategory = !category || card.dataset.category === category;
      const matchesQuery = !q || (card.textContent || '').toLowerCase().includes(q);
      card.hidden = !(matchesCategory && matchesQuery);
    });
    $$('.category').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.category === category);
    });
  }

  function initLibraryView({ db }) {
    const grid = $('#libraryGrid');
    const searchInput = $('#searchInput');
    const clearSearch = $('#clearSearch');
    if (!grid || !db) return;

    if (searchInput && clearSearch) {
      searchInput.addEventListener('input', () => {
        clearSearch.style.display = searchInput.value ? 'flex' : 'none';
        applyFilter(grid, store.getCategory(), searchInput.value);
      });
      clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        clearSearch.style.display = 'none';
        applyFilter(grid, store.getCategory(), '');
        searchInput.focus();
      });
    }

    $$('.category').forEach((category) => {
      category.addEventListener('click', () => {
        const selected = category.dataset.category;
        store.setCategory(store.getCategory() === selected ? null : selected);
        applyFilter(grid, store.getCategory(), searchInput && searchInput.value);
        $('#library')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    db.ref('library/books').on('child_added', (snapshot) => {
      const book = snapshot.val();
      const bookId = snapshot.key;
      if (!book) return;

      grid.querySelector('.empty-library')?.remove();

      const card = createBookCard(book, bookId, {
        db,
        storage: global.UAL.storage,
        currentUserUid: state.currentUser
      });

      const category = store.getCategory();
      const query = searchInput && searchInput.value;
      if (category && book.category !== category) card.hidden = true;
      if (query && !(card.textContent || '').toLowerCase().includes(query.trim().toLowerCase())) {
        card.hidden = true;
      }
      grid.appendChild(card);
    }, (error) => {
      console.error('Не вдалося прочитати library/books:', error);
      let errorMessage = grid.querySelector('.library-load-error');
      if (!errorMessage) {
        errorMessage = document.createElement('p');
        errorMessage.className = 'library-load-error';
        grid.prepend(errorMessage);
      }
      errorMessage.textContent = `Не вдалося завантажити книги з Firebase: ${error.message}`;
    });

    /* Оновлення прав на видалення після зміни користувача */
    global.UAL.libraryView = {
      refreshPermissions: () => {
        db.ref('library/books').once('value', (snapshot) => {
          snapshot.forEach((child) => {
            const book = child.val();
            const card = grid.querySelector(`[data-book-id="${child.key}"]`);
            if (!card || !book) return;
            card.querySelector('.delete-book-btn')?.remove();
            if (canManageBook(book.uid, state.currentUser)) {
              const top = card.querySelector('.library-book-top');
              if (top) {
                top.appendChild(createDeleteButton(book, child.key, {
                  db,
                  storage: global.UAL.storage,
                  currentUserUid: state.currentUser
                }));
              }
            }
          });
        }).catch((error) => console.error('Не вдалося оновити права:', error));
      }
    };
  }

  global.UAL = global.UAL || {};
  global.UAL.libraryViewInit = initLibraryView;
})(window);
