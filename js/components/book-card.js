(function (global) {
  'use strict';

  const { el } = global.UAL.dom;
  const { canManageBook, showToast } = global.UAL.utils;

  function createDeleteButton(book, bookId, { db, storage, onDeleted }) {
    const deleteButton = el('button', {
      type: 'button',
      className: 'btn btn-danger delete-book-btn',
      'aria-label': 'Видалити матеріал',
      title: 'Видалити матеріал',
      html: '<span class="material-symbols-rounded">delete</span> Видалити'
    });

    deleteButton.addEventListener('click', async (event) => {
      event.stopPropagation();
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
        deleteButton.closest('.library-book, .profile-book-row')?.remove();
        if (typeof onDeleted === 'function') onDeleted(bookId);
        showToast('Матеріал видалено', 'success');
      } catch (error) {
        console.error('Не вдалося видалити матеріал:', error);
        showToast('Не вдалося видалити матеріал. Перевір правила Firebase.', 'error');
        deleteButton.disabled = false;
      }
    });

    return deleteButton;
  }

  function createActionMenu(book, bookId, context) {
    return createDeleteButton(book, bookId, context);
  }

  function createBookCard(book, bookId, context) {
    const card = el('article', {
      className: 'library-book liquid-glass',
      dataset: { bookId, category: book.category || '' }
    });

    const top = el('div', { className: 'library-book-top' });
    top.appendChild(el('span', {
      className: 'library-book-category',
      text: book.category || 'Без категорії'
    }));

    if (canManageBook(book.uid, context.currentUserUid)) {
      top.appendChild(createDeleteButton(book, bookId, context));
    }
    card.appendChild(top);

    card.append(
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

    return card;
  }

  global.UAL = global.UAL || {};
  global.UAL.bookCard = { createBookCard, createActionMenu, createDeleteButton };
})(window);
