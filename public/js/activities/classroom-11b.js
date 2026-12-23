const BOOKS = [
  {
    id: 'book_1',
    cover: './assets/media/book_1.svg',
    title: 'Алгебра',
    subtitle: '11 клас • 2011',
    memory: 'Той самий підручник, де формули логарифмів сусідували з хрестиками-нуликами на останньому розвороті.',
    prompt: 'Яка тема або вчителька з математики запам\'яталася вам найбільше?'
  },
  {
    id: 'book_2',
    cover: './assets/media/book_2.svg',
    title: 'Гаррі Поттер',
    subtitle: 'Філософський камінь',
    memory: 'Книга, яку читали під партою на уроці історії, сперечаючись, на який факультет потрапив би наш 11-Б.',
    prompt: 'Хто з однокласників точно був би у Ґрифіндорі, а хто — у Рейвенклові?'
  },
  {
    id: 'book_3',
    cover: './assets/media/book_3.svg',
    title: 'Тореадори з Васюківки',
    subtitle: 'Всеволод Нестайко',
    memory: 'Нескінченні пригоди Яви та Павлуші, які нагадували наші власні плани «метро під шкільним подвір\'ям».',
    prompt: 'Яку шкільну авантюру ви досі згадуєте зі сміхом?'
  },
  {
    id: 'book_4',
    cover: './assets/media/book_4.svg',
    title: 'Володар перснів',
    subtitle: 'Епоха братства',
    memory: 'Товстелезний том, який мандрував класом по черзі цілий семестр, і всі обіцяли «повернути в п\'ятницю».',
    prompt: 'Яку книгу ви позичили комусь із класу і чи повернулася вона?'
  },
  {
    id: 'book_5',
    cover: './assets/media/book_5.svg',
    title: 'Майстер і Маргарита',
    subtitle: 'Класика вечірніх читань',
    memory: 'Улюблений роман для філософських суперечок на перерві біля вікна та цитат, які всі знали напам\'ять.',
    prompt: 'Яка цитата чи герой із шкільної програми досі не виходить з голови?'
  },
  {
    id: 'book_6',
    cover: './assets/media/book_6.svg',
    title: 'Атлас світу',
    subtitle: 'Видання 2011 року',
    memory: 'На цьому атласі ми пальцями планували, куди поїдемо після випускного. Цікаво, хто куди реально дістався!',
    prompt: 'У якому місті чи країні зі шкільного атласу ви вже встигли побувати?'
  }
];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function openBookGalleryModal(onClose) {
  const modalRoot = document.getElementById('modal-root') || document.body;
  let selectedBook = null;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Книги нашої юності');

  function close() {
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    if (typeof onClose === 'function') onClose();
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      if (selectedBook) {
        selectedBook = null;
        render();
      } else {
        close();
      }
    }
  }

  function render() {
    const bodyHtml = selectedBook
      ? `
        <div class="book-detail">
          <div style="text-align:center">
            <img src="${escapeHtml(selectedBook.cover)}" alt="Обкладинка книги ${escapeHtml(selectedBook.title)}">
          </div>
          <div>
            <button type="button" class="btn btn-soft btn-sm" data-action="back" style="margin-bottom:10px">
              ← До всіх книг
            </button>
            <h3 style="font-family:var(--font-serif);font-size:26px;margin:0 0 4px">${escapeHtml(selectedBook.title)}</h3>
            <div style="font-size:13px;color:var(--ink-muted);margin-bottom:12px">${escapeHtml(selectedBook.subtitle)}</div>
            <p style="font-size:14.5px;margin:0 0 12px">${escapeHtml(selectedBook.memory)}</p>
            <div class="book-prompt-box">
              <strong style="display:block;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:var(--accent);margin-bottom:4px">
                Тема для розмови за партою
              </strong>
              <span style="font-family:var(--font-serif);font-size:15.5px">${escapeHtml(selectedBook.prompt)}</span>
            </div>
          </div>
        </div>
      `
      : `
        <p style="margin:0 0 14px;color:var(--ink-muted);font-size:13.5px">
          Натисніть на будь-яку обкладинку, щоб роздивитися книгу ближче й отримати запитання для теплої розмови з сусідом по парті.
        </p>
        <div class="books-grid">
          ${BOOKS.map((book) => `
            <button type="button" class="book-card" data-book-id="${escapeHtml(book.id)}">
              <img src="${escapeHtml(book.cover)}" alt="Обкладинка книги ${escapeHtml(book.title)}">
              <strong>${escapeHtml(book.title)}</strong>
              <span>${escapeHtml(book.subtitle)}</span>
            </button>
          `).join('')}
        </div>
      `;

    backdrop.innerHTML = `
      <div class="modal-card modal-wide">
        <div class="modal-header">
          <div class="modal-title-group">
            <h2>Книги нашої юності</h2>
            <p>Полиця спогадів • Кабінет 11-Б</p>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Закрити">&times;</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-footer">
          <span style="font-size:12px;color:var(--ink-muted)">
            Сідайте за сусідні парти — там тихіший радіус звуку для затишних бесід
          </span>
          <button type="button" class="btn btn-soft" data-action="close">Закрити</button>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
      btn.addEventListener('click', close);
    });

    backdrop.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      selectedBook = null;
      render();
    });

    backdrop.querySelectorAll('[data-book-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedBook = BOOKS.find((item) => item.id === btn.dataset.bookId) || null;
        render();
      });
    });
  }

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  document.addEventListener('keydown', onKeyDown);
  render();
  modalRoot.appendChild(backdrop);

  return { close };
}
