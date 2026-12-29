// Magic Library - Game Structure
document.addEventListener('DOMContentLoaded', () => {
  const gameContainer = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const startGameBtn = document.getElementById('start-game-btn');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const muteBtn = document.getElementById('mute-btn');
  const playerEl = document.getElementById('player');
  const booksLayer = document.getElementById('books-layer');
  const hazardsLayer = document.getElementById('hazards-layer');
  const bookInfoEl = document.getElementById('book-info');
  const healthEl = document.getElementById('health');
  const healthFillEl = document.getElementById('health-fill');
  const timerEl = document.getElementById('timer');
  const booksCountEl = document.getElementById('books-count');
  const arrangementPanel = document.getElementById('arrangement-panel');
  const puzzleSlotsEl = document.getElementById('puzzle-slots');
  const collectedTrayEl = document.getElementById('collected-tray');
  const checkArrangementBtn = document.getElementById('check-arrangement-btn');
  const arrangementFeedbackEl = document.getElementById('arrangement-feedback');
  const magicBannerEl = document.getElementById('magic-banner');
  const secretPassageEl = document.getElementById('secret-passage');
  const levelCompleteScreen = document.getElementById('level-complete-screen');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const winMenuBtn = document.getElementById('win-menu-btn');
  const gameOverScreen = document.getElementById('game-over-screen');
  const gameOverReasonEl = document.getElementById('game-over-reason');
  const restartLevelBtn = document.getElementById('restart-level-btn');
  const mainMenuBtn = document.getElementById('main-menu-btn');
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

  const LEVEL_2_EXTRA_BOOKS = [
    {
      id: 'chrono',
      title: 'Chrono Scroll',
      element: 'Time Magic',
      color: '#facc15',
      description: 'Ticks with echoes of the past.',
      xRatio: 0.38,
      yRatio: 0.45,
    },
    {
      id: 'storm',
      title: 'Storm Grimoire',
      element: 'Storm Magic',
      color: '#22d3ee',
      description: 'Crackles with bound lightning.',
      xRatio: 0.62,
      yRatio: 0.45,
    },
  ];

  function getActiveCatalog() {
    return currentLevel >= 2 ? [...BOOK_CATALOG, ...LEVEL_2_EXTRA_BOOKS] : BOOK_CATALOG;
  }

  let spawnedBooks = [];
  let spawnedHazards = [];
  let collectedCount = 0;
  let score = 0;
  let health = 3;
  let invulnerableUntil = 0;
  let timeLeft = 60;
  let countdownTimer = null;
  let currentLevel = 1;
  let level2Unlocked = false;
  let selectedBookId = null;
  let slotPlacements = {};
  let soundEnabled = true;
  let audioCtx = null;
  let bgMusicTimer = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.18, type = 'sine', volume = 0.08) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function playCollectSound() {
    playTone(523.25, 0.12, 'triangle', 0.1);
    setTimeout(() => playTone(659.25, 0.16, 'triangle', 0.1), 80);
  }

  function playMagicSound() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.25, 'sine', 0.1), i * 90);
    });
  }

  function startBgMusic() {
    stopBgMusic();
    if (!soundEnabled) return;
    const melody = [261.63, 329.63, 392.0, 329.63];
    let step = 0;
    bgMusicTimer = setInterval(() => {
      if (!soundEnabled) return;
      playTone(melody[step % melody.length], 0.45, 'sine', 0.03);
      step += 1;
    }, 650);
  }

  function stopBgMusic() {
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
  }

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

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function getObstacles() {
    const containerRect = gameContainer.getBoundingClientRect();
    const obstacles = [];
    const selectors = [
      { sel: '.bookshelf.left', label: 'Left Bookshelf', message: 'Ancient leather-bound volumes line the shelves.' },
      { sel: '.bookshelf.right', label: 'Right Bookshelf', message: 'Glowing scrolls and arcane tomes rest here.' },
      { sel: '.library-door', label: 'Arcane Door', message: 'Sealed by magic. Collect and arrange all 5 books!' },
    ];

    for (const item of selectors) {
      const el = gameContainer.querySelector(item.sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      obstacles.push({
        x: r.left - containerRect.left,
        y: r.top - containerRect.top,
        width: r.width,
        height: r.height,
        label: item.label,
        message: item.message,
      });
    }
    return obstacles;
  }

  function spawnBooks() {
    if (!booksLayer) return;
    clearBooks();

    const width = gameContainer.clientWidth;
    const height = gameContainer.clientHeight;

    spawnedBooks = getActiveCatalog().map((book) => {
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
    if (healthEl) {
      healthEl.textContent = `Health: ${health}`;
    }
    if (healthFillEl) {
      healthFillEl.style.width = `${(health / 3) * 100}%`;
    }
    if (timerEl) {
      timerEl.textContent = `Time: ${timeLeft}s`;
    }
    if (booksCountEl) {
      booksCountEl.textContent = `Books: ${collectedCount} / ${getActiveCatalog().length}`;
    }
    if (scoreEl) {
      scoreEl.textContent = `Score: ${score}`;
    }
    if (levelEl) {
      levelEl.textContent = `Level: ${currentLevel}`;
    }
  }

  function spawnHazards() {
    if (!hazardsLayer) return;
    clearHazards();
    if (currentLevel < 2) return;

    const width = gameContainer.clientWidth;
    const height = gameContainer.clientHeight;
    const configs = [
      { x: width * 0.3, y: height * 0.35, vx: 2.4, vy: 1.6 },
      { x: width * 0.65, y: height * 0.6, vx: -2.2, vy: 1.8 },
    ];

    spawnedHazards = configs.map((cfg) => {
      const el = document.createElement('div');
      el.className = 'magic-hazard';
      hazardsLayer.appendChild(el);
      return { ...cfg, width: 26, height: 26, el };
    });
  }

  function clearHazards() {
    if (hazardsLayer) hazardsLayer.innerHTML = '';
    spawnedHazards = [];
  }

  function updateHazards() {
    if (!player.active || spawnedHazards.length === 0) return;

    const maxX = gameContainer.clientWidth - 26;
    const maxY = gameContainer.clientHeight - 26;
    const now = Date.now();

    for (const h of spawnedHazards) {
      h.x += h.vx;
      h.y += h.vy;
      if (h.x <= 0 || h.x >= maxX) h.vx *= -1;
      if (h.y <= 0 || h.y >= maxY) h.vy *= -1;
      h.x = Math.max(0, Math.min(maxX, h.x));
      h.y = Math.max(0, Math.min(maxY, h.y));
      h.el.style.transform = `translate(${h.x}px, ${h.y}px)`;

      if (now > invulnerableUntil && rectsOverlap(player, h)) {
        health = Math.max(0, health - 1);
        invulnerableUntil = now + 1000;
        updateHud();
        playTone(160, 0.25, 'sawtooth', 0.12);
        playerEl.classList.add('hit');
        setTimeout(() => playerEl.classList.remove('hit'), 400);

        if (health <= 0) {
          showGameOver('You ran out of health from the arcane hazards!');
        }
      }
    }
  }

  function startCountdown() {
    stopCountdown();
    timeLeft = currentLevel >= 2 ? 75 : 60;
    updateHud();
    countdownTimer = setInterval(() => {
      if (!player.active) return;
      timeLeft = Math.max(0, timeLeft - 1);
      updateHud();
      if (timeLeft <= 0) {
        showGameOver("Time's up! The library's magic faded.");
      }
    }, 1000);
  }

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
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
        playCollectSound();
        identified = { ...book, justCollected: true };
        if (collectedCount === getActiveCatalog().length) {
          openArrangementPuzzle();
        }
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
      return true;
    }
    bookInfoEl.classList.add('hidden');
    return false;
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
      const obstacles = getObstacles();
      let bumpedObstacle = null;

      const nextX = Math.max(0, Math.min(maxX, player.x + dx * player.speed));
      const boxX = { x: nextX, y: player.y, width: player.width, height: player.height };
      const hitX = obstacles.find((obs) => rectsOverlap(boxX, obs));
      if (!hitX) {
        player.x = nextX;
      } else {
        bumpedObstacle = hitX;
      }

      const nextY = Math.max(0, Math.min(maxY, player.y + dy * player.speed));
      const boxY = { x: player.x, y: nextY, width: player.width, height: player.height };
      const hitY = obstacles.find((obs) => rectsOverlap(boxY, obs));
      if (!hitY) {
        player.y = nextY;
      } else {
        bumpedObstacle = bumpedObstacle || hitY;
      }

      renderPlayer();
      updateHazards();
      checkPassageEntry();
      const bookShown = checkBookIdentification();
      if (!bookShown && bumpedObstacle && bookInfoEl) {
        bookInfoEl.innerHTML = `
          <div class="book-title">${bumpedObstacle.label}</div>
          <div class="book-meta">${bumpedObstacle.message}</div>
        `;
        bookInfoEl.classList.remove('hidden');
      }
    } else {
      updateHazards();
    }

    animationFrameId = requestAnimationFrame(updatePlayer);
  }

  function openArrangementPuzzle() {
    if (!arrangementPanel) return;
    player.active = false;
    selectedBookId = null;
    slotPlacements = {};
    if (arrangementFeedbackEl) arrangementFeedbackEl.textContent = '';
    renderPuzzle();
    arrangementPanel.classList.remove('hidden');
  }

  function renderPuzzle() {
    if (!puzzleSlotsEl || !collectedTrayEl) return;

    const catalog = getActiveCatalog();
    puzzleSlotsEl.innerHTML = '';
    catalog.forEach((expected) => {
      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      slotBtn.className = 'puzzle-slot';
      const placedId = slotPlacements[expected.id];
      const placedBook = catalog.find((b) => b.id === placedId);

      if (placedBook) {
        slotBtn.classList.add('filled');
        slotBtn.innerHTML = `<strong>${placedBook.title}</strong><span>${expected.element}</span>`;
      } else {
        slotBtn.innerHTML = `<span>Slot:</span><strong>${expected.element}</strong>`;
      }

      slotBtn.addEventListener('click', () => {
        if (selectedBookId) {
          slotPlacements[expected.id] = selectedBookId;
          selectedBookId = null;
          renderPuzzle();
        } else if (placedId) {
          delete slotPlacements[expected.id];
          renderPuzzle();
        }
      });

      puzzleSlotsEl.appendChild(slotBtn);
    });

    const placedIds = new Set(Object.values(slotPlacements));
    const trayBooks = [...catalog].reverse().filter((b) => !placedIds.has(b.id));

    collectedTrayEl.innerHTML = '';
    trayBooks.forEach((book) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-book';
      if (selectedBookId === book.id) btn.classList.add('selected');
      btn.style.backgroundColor = book.color;
      btn.textContent = book.title;
      btn.addEventListener('click', () => {
        selectedBookId = selectedBookId === book.id ? null : book.id;
        renderPuzzle();
      });
      collectedTrayEl.appendChild(btn);
    });
  }

  function checkArrangement() {
    if (!puzzleSlotsEl || !arrangementFeedbackEl) return;

    const catalog = getActiveCatalog();
    const slotButtons = puzzleSlotsEl.querySelectorAll('.puzzle-slot');
    let allCorrect = true;

    catalog.forEach((expected, index) => {
      const slotBtn = slotButtons[index];
      const isCorrect = slotPlacements[expected.id] === expected.id;
      slotBtn.classList.remove('correct', 'wrong');
      slotBtn.classList.add(isCorrect ? 'correct' : 'wrong');
      if (!isCorrect) allCorrect = false;
    });

    if (allCorrect) {
      score += 50;
      updateHud();
      activateMagic();
      arrangementFeedbackEl.textContent = 'Magic Activated! The Secret Passage is open!';
      setTimeout(() => {
        if (arrangementPanel) arrangementPanel.classList.add('hidden');
        player.active = true;
        animationFrameId = requestAnimationFrame(updatePlayer);
      }, 1400);
    } else {
      arrangementFeedbackEl.textContent = 'Some books are out of place. Try again!';
    }
  }

  function checkPassageEntry() {
    if (!secretPassageEl || !secretPassageEl.classList.contains('unlocked')) return;

    const containerRect = gameContainer.getBoundingClientRect();
    const r = secretPassageEl.getBoundingClientRect();
    const passageBox = {
      x: r.left - containerRect.left,
      y: r.top - containerRect.top,
      width: r.width,
      height: r.height,
    };

    if (rectsOverlap(player, passageBox)) {
      player.active = false;
      stopCountdown();
      level2Unlocked = true;
      if (magicBannerEl) {
        magicBannerEl.textContent = `Level ${currentLevel} Complete!`;
        magicBannerEl.classList.remove('hidden');
      }
      if (levelCompleteScreen) {
        const titleEl = levelCompleteScreen.querySelector('.game-title');
        const subEl = levelCompleteScreen.querySelector('.game-subtitle');
        if (currentLevel >= 2) {
          if (titleEl) titleEl.textContent = 'Level 2 Complete!';
          if (subEl) subEl.textContent = 'You conquered the Arcane Hazards and mastered the Magic Library!';
          if (nextLevelBtn) nextLevelBtn.textContent = 'Play Again';
        } else {
          if (titleEl) titleEl.textContent = 'Level 1 Complete!';
          if (subEl) subEl.textContent = 'You unlocked the Secret Passage and awakened the Arcane Library.';
          if (nextLevelBtn) nextLevelBtn.textContent = 'Start Level 2';
        }
        levelCompleteScreen.classList.remove('hidden');
      }
    }
  }

  function activateMagic() {
    gameContainer.classList.add('magic-active');
    playMagicSound();
    if (magicBannerEl) {
      magicBannerEl.classList.remove('hidden');
    }
    if (secretPassageEl) {
      secretPassageEl.classList.remove('locked');
      secretPassageEl.classList.add('unlocked');
    }
  }

  function deactivateMagic() {
    gameContainer.classList.remove('magic-active');
    if (magicBannerEl) {
      magicBannerEl.classList.add('hidden');
    }
    if (secretPassageEl) {
      secretPassageEl.classList.remove('unlocked');
      secretPassageEl.classList.add('locked');
    }
  }

  function showGameOver(reason) {
    player.active = false;
    stopCountdown();
    stopBgMusic();
    if (gameOverReasonEl) gameOverReasonEl.textContent = reason;
    if (gameOverScreen) gameOverScreen.classList.remove('hidden');
  }

  function startGame() {
    if (startScreen) {
      startScreen.classList.add('hidden');
    }
    if (arrangementPanel) {
      arrangementPanel.classList.add('hidden');
    }
    if (levelCompleteScreen) {
      levelCompleteScreen.classList.add('hidden');
    }
    if (gameOverScreen) {
      gameOverScreen.classList.add('hidden');
    }
    deactivateMagic();
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    player.active = true;
    playerEl.classList.add('active');
    collectedCount = 0;
    score = 0;
    health = 3;
    invulnerableUntil = 0;
    updateHud();
    spawnBooks();
    spawnHazards();
    centerPlayer();
    checkBookIdentification();
    startBgMusic();
    startCountdown();
    animationFrameId = requestAnimationFrame(updatePlayer);
  }

  function resetGame() {
    player.active = false;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    keys.clear();
    stopBgMusic();
    stopCountdown();
    currentLevel = 1;
    level2Unlocked = false;
    collectedCount = 0;
    score = 0;
    health = 3;
    timeLeft = 60;
    updateHud();
    clearBooks();
    clearHazards();
    if (arrangementPanel) {
      arrangementPanel.classList.add('hidden');
    }
    if (levelCompleteScreen) {
      levelCompleteScreen.classList.add('hidden');
    }
    if (gameOverScreen) {
      gameOverScreen.classList.add('hidden');
    }
    deactivateMagic();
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

  muteBtn?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    muteBtn.textContent = soundEnabled ? 'Sound: On' : 'Sound: Off';
    if (!soundEnabled) {
      stopBgMusic();
    } else if (player.active) {
      startBgMusic();
    }
  });
  restartLevelBtn?.addEventListener('click', startGame);
  mainMenuBtn?.addEventListener('click', resetGame);
  winMenuBtn?.addEventListener('click', resetGame);
  nextLevelBtn?.addEventListener('click', () => {
    if (currentLevel >= 2) {
      currentLevel = 1;
      level2Unlocked = false;
      startGame();
      return;
    }
    if (!level2Unlocked) return;
    currentLevel = 2;
    startGame();
  });
  checkArrangementBtn?.addEventListener('click', checkArrangement);
  startGameBtn?.addEventListener('click', startGame);
  startBtn?.addEventListener('click', startGame);
  resetBtn?.addEventListener('click', resetGame);
});
