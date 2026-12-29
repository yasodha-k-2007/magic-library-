// Magic Library - Game Structure
document.addEventListener('DOMContentLoaded', () => {
  const gameContainer = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const startGameBtn = document.getElementById('start-game-btn');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const playerEl = document.getElementById('player');
  const booksLayer = document.getElementById('books-layer');
  const bookInfoEl = document.getElementById('book-info');
  const booksCountEl = document.getElementById('books-count');
  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');

  if (!gameContainer || !playerEl) {
    console.error('Game container or player element not found');
    return;
  }

  const BOOK_CATALOG = [
    {
      id: 'embers',
      title: 'Tome of Embers',
      element: 'Fire Magic',
      color: '#f97316',
      description: 'Radiates warm arcane sparks.',
      xRatio: 0.22,
      yRatio: 0.25,
    },
    {
      id: 'frost',
      title: 'Frostbound Grimoire',
      element: 'Ice Magic',
      color: '#38bdf8',
      description: 'Pages hum with winter frost.',
      xRatio: 0.76,
      yRatio: 0.25,
    },
    {
      id: 'astral',
      title: 'Astral Codex',
      element: 'Arcane Magic',
      color: '#c084fc',
      description: 'Maps forgotten starlight.',
      xRatio: 0.5,
      yRatio: 0.18,
    },
    {
      id: 'verdant',
      title: 'Verdant Almanac',
      element: 'Nature Magic',
      color: '#4ade80',
      description: 'Whispers of ancient roots.',
      xRatio: 0.24,
      yRatio: 0.75,
    },
    {
      id: 'shadow',
      title: 'Shadow Ledger',
      element: 'Shadow Magic',
      color: '#a78bfa',
      description: 'Ink shifts when unobserved.',
      xRatio: 0.74,
      yRatio: 0.75,
    },
  ];

  let spawnedBooks = [];
  let collectedCount = 0;
  let score = 0;

  const keys = new Set();
  const player = {
    x: 0,
    y: 0,
    width: 36,
    height: 44,
    speed: 4,
    active: false,
  };

  function centerPlayer() {
    player.x = (gameContainer.clientWidth - player.width) / 2;
    player.y = (gameContainer.clientHeight - player.height) / 2;
    renderPlayer();
  }

  function renderPlayer() {
    playerEl.style.transform = `translate(${player.x}px, ${player.y}px)`;
  }

  function spawnBooks() {
    if (!booksLayer) return;
    clearBooks();

    const width = gameContainer.clientWidth;
    const height = gameContainer.clientHeight;

    spawnedBooks = BOOK_CATALOG.map((book) => {
      const el = document.createElement('div');
      el.className = 'enchanted-book';
      el.style.backgroundColor = book.color;
      el.style.color = book.color;

      const x = Math.round(width * book.xRatio - 15);
      const y = Math.round(height * book.yRatio - 18);
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;

      booksLayer.appendChild(el);
      return { ...book, x, y, width: 30, height: 36, collected: false, el };
    });
  }

  function updateHud() {
    if (booksCountEl) {
      booksCountEl.textContent = `Books: ${collectedCount} / ${BOOK_CATALOG.length}`;
    }
    if (scoreEl) {
      scoreEl.textContent = `Score: ${score}`;
    }
  }

  function clearBooks() {
    if (booksLayer) {
      booksLayer.innerHTML = '';
    }
    spawnedBooks = [];
    if (bookInfoEl) {
      bookInfoEl.classList.add('hidden');
      bookInfoEl.innerHTML = '';
    }
  }

  function checkBookIdentification() {
    if (!bookInfoEl) return;

    let identified = null;
    const pad = 12;

    for (const book of spawnedBooks) {
      if (book.collected) continue;

      const isTouching =
        player.x < book.x + book.width &&
        player.x + player.width > book.x &&
        player.y < book.y + book.height &&
        player.y + player.height > book.y;

      if (isTouching) {
        book.collected = true;
        book.el.classList.add('collected');
        collectedCount += 1;
        score += 10;
        updateHud();
        identified = { ...book, justCollected: true };
        continue;
      }

      const isNear =
        player.x < book.x + book.width + pad &&
        player.x + player.width + pad > book.x &&
        player.y < book.y + book.height + pad &&
        player.y + player.height + pad > book.y;

      book.el.classList.toggle('nearby', isNear);
      if (isNear && !identified) {
        identified = book;
      }
    }

    if (identified) {
      const prefix = identified.justCollected ? 'Collected: ' : '';
      bookInfoEl.innerHTML = `
        <div class="book-title">${prefix}${identified.title} (${identified.element})</div>
        <div class="book-meta">${identified.description}</div>
      `;
      bookInfoEl.classList.remove('hidden');
    } else {
      bookInfoEl.classList.add('hidden');
    }
  }

  let animationFrameId = null;

  function updatePlayer() {
    if (!player.active) return;

    let dx = 0;
    let dy = 0;

    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      if (dx !== 0 && dy !== 0) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }

      const maxX = gameContainer.clientWidth - player.width;
      const maxY = gameContainer.clientHeight - player.height;
      player.x = Math.max(0, Math.min(maxX, player.x + dx * player.speed));
      player.y = Math.max(0, Math.min(maxY, player.y + dy * player.speed));
      renderPlayer();
      checkBookIdentification();
    }

    animationFrameId = requestAnimationFrame(updatePlayer);
  }

  function startGame() {
    if (startScreen) {
      startScreen.classList.add('hidden');
    }
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    player.active = true;
    playerEl.classList.add('active');
    collectedCount = 0;
    score = 0;
    updateHud();
    spawnBooks();
    centerPlayer();
    checkBookIdentification();
    animationFrameId = requestAnimationFrame(updatePlayer);
  }

  function resetGame() {
    player.active = false;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    keys.clear();
    collectedCount = 0;
    score = 0;
    updateHud();
    clearBooks();
    playerEl.classList.remove('active');
    if (startScreen) {
      startScreen.classList.remove('hidden');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  startGameBtn?.addEventListener('click', startGame);
  startBtn?.addEventListener('click', startGame);
  resetBtn?.addEventListener('click', resetGame);
});
