(function (global) {
  'use strict';

  const { el } = global.UAL.dom;
  const { canManageBook, showToast } = global.UAL.utils;

  function createActionMenu(book, bookId, { db, storage, currentUserUid }) {
    const actionMenu = el('div', { className: 'action-menu' });

    if (!canManageBook(book.uid, currentUserUid)) return actionMenu;

    const deleteButton = el('button', {
      type: 'button',
      html: '<span class="material-symbols-rounded">delete</span> Видалити',
      onClick: async () => {
        if (!global.confirm('Видалити цей матеріал?')) return;
        deleteButton.disabled = true;
        try {
          await db.ref(`library/books/${bookId}`).remove();
          if (book.storagePath) {
            try {
              await storage.ref(book.storagePath).delete();
            } catch (storageError) {
              console.error('Не вдалося видалити файл матеріалу:', storageError);
            }
          }
          actionMenu.closest('.library-book')?.remove();
          showToast('Матеріал видалено', 'success');
        } catch (error) {
          console.error('Не вдалося видалити матеріал:', error);
          showToast('Не вдалося видалити матеріал. Перевір правила Firebase.', 'error');
          deleteButton.disabled = false;
        }
        actionMenu.style.display = 'none';
      }
    });
    actionMenu.appendChild(deleteButton);
    return actionMenu;
  }

  function createBookCard(book, bookId, context) {
    const card = el('article', {
      className: 'library-book liquid-glass',
      dataset: { bookId, category: book.category || '' }
    });

    card.append(
      el('span', { className: 'library-book-category', text: book.category || 'Без категорії' }),
      el('h3', { text: book.title || 'Матеріал без назви' }),
      el('p', { text: book.description || '' })
    );

    if (book.downloadURL) {
      card.appendChild(el('a', {
        className: 'library-book-download',
        href: book.downloadURL,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: `Завантажити ${book.fileName || 'матеріал'}`
      }));
    } else if (book.fileName) {
      card.appendChild(el('small', { text: book.fileName }));
    }

    const moreBtn = el('button', {
      type: 'button',
      className: 'more-btn',
      'aria-label': 'Дії з матеріалом',
      html: '<span class="material-symbols-rounded">more_vert</span>'
    });
    const actionMenu = createActionMenu(book, bookId, context);

    moreBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!actionMenu.childElementCount) {
        showToast('Дії доступні лише автору матеріалу');
        return;
      }
      actionMenu.style.display = actionMenu.style.display === 'none' ? 'flex' : 'none';
    });

    card.append(moreBtn, actionMenu);
    return card;
  }

  global.UAL = global.UAL || {};
  global.UAL.bookCard = { createBookCard, createActionMenu };
})(window);
