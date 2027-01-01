(function (global) {
  'use strict';

  const { $ } = global.UAL.dom;
  const { escapeHtml, formatFileSize, showToast } = global.UAL.utils;

  const MAX_COVER_SIZE = 5 * 1024 * 1024;
  const MAX_MATERIAL_SIZE = 50 * 1024 * 1024;

  function initPublishView({ auth, db, storage, onPublished }) {
    const form = $('#publishForm');
    if (!form) return;

    const description = $('#materialDescription');
    const descriptionCount = $('#descriptionCount');
    const materialFile = $('#materialFile');
    const coverFile = $('#coverFile');
    const selectedFile = $('#selectedFile');

    if (description && descriptionCount) {
      description.addEventListener('input', () => {
        descriptionCount.textContent = description.value.length;
      });
    }

    if (materialFile && selectedFile) {
      materialFile.addEventListener('change', () => {
        if (!materialFile.files.length) {
          selectedFile.style.display = 'none';
          selectedFile.textContent = '';
          return;
        }
        const file = materialFile.files[0];
        selectedFile.style.display = 'flex';
        selectedFile.innerHTML =
          '<span class="material-symbols-rounded">description</span>' +
          `${escapeHtml(file.name)} · ${formatFileSize(file.size)}`;
      });
    }

    if (coverFile) {
      coverFile.addEventListener('change', () => {
        if (!coverFile.files.length) return;
        if (coverFile.files[0].size > MAX_COVER_SIZE) {
          showToast('Обкладинка не може бути більшою за 5 МБ.', 'error');
          coverFile.value = '';
        }
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const user = auth && auth.currentUser;
      if (!user) {
        showToast('Потрібно увійти в акаунт', 'error');
        return;
      }

      const title = $('#materialTitle').value.trim();
      const descriptionValue = description.value.trim();
      const category = $('#materialCategory').value;

      if (!title) return showToast('Введи назву матеріалу.', 'error');
      if (!descriptionValue) return showToast('Додай опис матеріалу.', 'error');
      if (!category) return showToast('Обери категорію.', 'error');
      if (!materialFile.files.length) return showToast('Вибери файл матеріалу.', 'error');

      const file = materialFile.files[0];
      if (file.size > MAX_MATERIAL_SIZE) {
        return showToast('Файл матеріалу не може бути більшим за 50 МБ.', 'error');
      }

      const submitButton = form.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = true;

      const bookRef = db.ref('library/books').push();
      const bookId = bookRef.key;
      const storageRef = storage.ref().child(`library/books/${bookId}/${file.name}`);

      try {
        const uploadSnapshot = await storageRef.put(file);
        const downloadURL = await uploadSnapshot.ref.getDownloadURL();

        await bookRef.set({
          title,
          description: descriptionValue,
          category,
          uid: user.uid,
          fileName: file.name,
          downloadURL,
          storagePath: storageRef.fullPath,
          createdAt: firebase.database.ServerValue.TIMESTAMP
        });

        form.reset();
        if (descriptionCount) descriptionCount.textContent = '0';
        if (selectedFile) selectedFile.style.display = 'none';
        showToast('Матеріал успішно опубліковано.', 'success');
        if (typeof onPublished === 'function') onPublished();
      } catch (error) {
        console.error('Не вдалося опублікувати матеріал:', error);
        showToast('Не вдалося завантажити матеріал. Перевір підключення та правила Firebase. ' + error.message, 'error');
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  global.UAL = global.UAL || {};
  global.UAL.publishViewInit = initPublishView;
})(window);
