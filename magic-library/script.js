// Magic Library - Beginner-Friendly Mouse-Click Edition
document.addEventListener('DOMContentLoaded', () => {
  const gameContainer = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const levelCompleteScreen = document.getElementById('level-complete-screen');
  const gameOverScreen = document.getElementById('game-over-screen');
  const startGameBtn = document.getElementById('start-game-btn');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const muteBtn = document.getElementById('mute-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const winMenuBtn = document.getElementById('win-menu-btn');
  const restartLevelBtn = document.getElementById('restart-level-btn');
  const mainMenuBtn = document.getElementById('main-menu-btn');

  const booksLayer = document.getElementById('books-layer');
  const puzzleSlotsEl = document.getElementById('puzzle-slots');
  const checkArrangementBtn = document.getElementById('check-arrangement-btn');
  const arrangementFeedbackEl = document.getElementById('arrangement-feedback');
  const statusBannerEl = document.getElementById('status-banner');
  const arcaneDoorEl = document.getElementById('arcane-door');

  const healthEl = document.getElementById('health');
  const healthFillEl = document.getElementById('health-fill');
  const timerEl = document.getElementById('timer');
  const booksCountEl = document.getElementById('books-count');
  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');
  const winTitleEl = document.getElementById('win-title');
  const winSubtitleEl = document.getElementById('win-subtitle');
  const gameOverReasonEl = document.getElementById('game-over-reason');

  const BOOKS = [
    { id: 'embers', title: 'Tome of Embers', element: '1. Fire', color: '#ea580c' },
    { id: 'frost', title: 'Frost Grimoire', element: '2. Ice', color: '#0284c7' },
    { id: 'astral', title: 'Astral Codex', element: '3. Arcane', color: '#9333ea' },
    { id: 'verdant', title: 'Verdant Book', element: '4. Nature', color: '#16a34a' },
    { id: 'shadow', title: 'Shadow Ledger', element: '5. Shadow', color: '#4f46e5' },
  ];

  let currentLevel = 1;
  let score = 0;
  let health = 3;
  let timeLeft = 60;
  let countdownTimer = null;
  let isPlaying = false;

  let collectedIds = new Set();
  let selectedBookId = null;
  let slotPlacements = {};

  let soundEnabled = true;
  let audioCtx = null;
  let bgMusicTimer = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.16, type = 'sine', volume = 0.08) {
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
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => playTone(n, 0.25, 'sine', 0.1), i * 90);
    });
  }

  function startBgMusic() {
    stopBgMusic();
    if (!soundEnabled) return;
    const melody = [261.63, 329.63, 392.0, 329.63];
    let step = 0;
    bgMusicTimer = setInterval(() => {
      if (!soundEnabled || !isPlaying) return;
      playTone(melody[step % melody.length], 0.45, 'sine', 0.025);
      step += 1;
    }, 700);
  }

  function stopBgMusic() {
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
  }

  function updateHud() {
    if (healthEl) healthEl.textContent = `Health: ${health}`;
    if (healthFillEl) healthFillEl.style.width = `${(health / 3) * 100}%`;
    if (timerEl) timerEl.textContent = `Time: ${timeLeft}s`;
    if (booksCountEl) booksCountEl.textContent = `Books: ${collectedIds.size} / ${BOOKS.length}`;
    if (scoreEl) scoreEl.textContent = `Score: ${score}`;
    if (levelEl) levelEl.textContent = `Level: ${currentLevel}`;
  }

  function getSlotOrder() {
    return currentLevel === 1 ? BOOKS : [BOOKS[2], BOOKS[0], BOOKS[4], BOOKS[1], BOOKS[3]];
  }

  function renderBooks() {
    if (!booksLayer) return;
    booksLayer.innerHTML = '';

    BOOKS.forEach((book) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'enchanted-book';
      btn.style.backgroundColor = book.color;
      const isCollected = collectedIds.has(book.id);

      if (isCollected) {
        btn.classList.add('collected');
        btn.textContent = `${book.title} (Collected)`;
      } else {
        btn.textContent = `${book.title} (${book.element})`;
      }

      if (selectedBookId === book.id) {
        btn.classList.add('selected');
      }

      btn.addEventListener('click', () => {
        if (!isPlaying) return;
        if (!collectedIds.has(book.id)) {
          collectedIds.add(book.id);
          score += 10;
          selectedBookId = book.id;
          playCollectSound();
          updateHud();
          if (statusBannerEl) {
            statusBannerEl.textContent =
              collectedIds.size === BOOKS.length
                ? 'All 5 books collected! Place each book in its matching slot.'
                : `Collected ${book.title}! Click a slot below or collect the remaining books.`;
          }
        } else {
          selectedBookId = selectedBookId === book.id ? null : book.id;
        }
        renderBooks();
        renderSlots();
      });

      booksLayer.appendChild(btn);
    });
  }

  function renderSlots() {
    if (!puzzleSlotsEl) return;
    puzzleSlotsEl.innerHTML = '';

    const slotOrder = getSlotOrder();
    slotOrder.forEach((expected) => {
      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      slotBtn.className = 'puzzle-slot';

      const placedId = slotPlacements[expected.id];
      const placedBook = BOOKS.find((b) => b.id === placedId);

      if (placedBook) {
        slotBtn.classList.add('filled');
        slotBtn.innerHTML = `<strong>${placedBook.title}</strong><span>${expected.element}</span>`;
      } else {
        slotBtn.innerHTML = `<span>Slot:</span><strong>${expected.element}</strong>`;
      }

      slotBtn.addEventListener('click', () => {
        if (!isPlaying) return;
        if (selectedBookId) {
          // Remove from any previous slot so each book is placed once
          Object.keys(slotPlacements).forEach((key) => {
            if (slotPlacements[key] === selectedBookId) {
              delete slotPlacements[key];
            }
          });
          slotPlacements[expected.id] = selectedBookId;
          selectedBookId = null;
          renderBooks();
          renderSlots();
        } else if (placedId) {
          delete slotPlacements[expected.id];
          renderSlots();
        }
      });

      puzzleSlotsEl.appendChild(slotBtn);
    });

    if (checkArrangementBtn) {
      checkArrangementBtn.disabled = Object.keys(slotPlacements).length < BOOKS.length;
    }
  }

  function checkArrangement() {
    if (!isPlaying || !puzzleSlotsEl) return;
    const slotOrder = getSlotOrder();
    const slotButtons = puzzleSlotsEl.querySelectorAll('.puzzle-slot');
    let allCorrect = true;

    slotOrder.forEach((expected, index) => {
      const isCorrect = slotPlacements[expected.id] === expected.id;
      slotButtons[index].classList.remove('correct', 'wrong');
      slotButtons[index].classList.add(isCorrect ? 'correct' : 'wrong');
      if (!isCorrect) allCorrect = false;
    });

    if (allCorrect) {
      isPlaying = false;
      stopCountdown();
      score += 50;
      updateHud();
      playMagicSound();
      gameContainer?.classList.add('magic-active');
      arcaneDoorEl?.classList.add('open');
      if (arrangementFeedbackEl) {
        arrangementFeedbackEl.textContent = 'Arcane Door Open! All 5 books are in harmony!';
      }

      setTimeout(() => {
        if (winTitleEl) {
          winTitleEl.textContent = currentLevel === 1 ? 'Level 1 Complete!' : 'Level 2 Complete!';
        }
        if (winSubtitleEl) {
          winSubtitleEl.textContent =
            currentLevel === 1
              ? 'The Arcane Door opened! Ready for Level 2?'
              : 'You mastered both levels of the Magic Library!';
        }
        if (nextLevelBtn) {
          nextLevelBtn.textContent = currentLevel === 1 ? 'Start Level 2' : 'Play Again';
        }
        levelCompleteScreen?.classList.remove('hidden');
      }, 900);
    } else {
      health = Math.max(0, health - 1);
      updateHud();
      playTone(180, 0.22, 'sawtooth', 0.1);
      if (arrangementFeedbackEl) {
        arrangementFeedbackEl.textContent = 'Some books are in the wrong slot. Check the highlighted slots!';
      }
      if (health <= 0) {
        showGameOver('You ran out of health! Try arranging carefully.');
      }
    }
  }

  function startCountdown() {
    stopCountdown();
    timeLeft = currentLevel === 1 ? 60 : 45;
    updateHud();
    countdownTimer = setInterval(() => {
      if (!isPlaying) return;
      timeLeft = Math.max(0, timeLeft - 1);
      updateHud();
      if (timeLeft <= 0) {
        showGameOver("Time's up! Try again.");
      }
    }, 1000);
  }

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function showGameOver(reason) {
    isPlaying = false;
    stopCountdown();
    stopBgMusic();
    if (gameOverReasonEl) gameOverReasonEl.textContent = reason;
    gameOverScreen?.classList.remove('hidden');
  }

  function startGame() {
    isPlaying = true;
    collectedIds = new Set();
    selectedBookId = null;
    slotPlacements = {};
    health = 3;
    if (currentLevel === 1) score = 0;

    startScreen?.classList.add('hidden');
    levelCompleteScreen?.classList.add('hidden');
    gameOverScreen?.classList.add('hidden');
    gameContainer?.classList.remove('magic-active');
    arcaneDoorEl?.classList.remove('open');

    if (arrangementFeedbackEl) arrangementFeedbackEl.textContent = '';
    if (statusBannerEl) {
      statusBannerEl.textContent = `Level ${currentLevel}: Click all 5 glowing books to collect them!`;
    }

    renderBooks();
    renderSlots();
    startCountdown();
    startBgMusic();
  }

  function resetToMenu() {
    isPlaying = false;
    stopCountdown();
    stopBgMusic();
    currentLevel = 1;
    score = 0;
    health = 3;
    timeLeft = 60;
    collectedIds = new Set();
    selectedBookId = null;
    slotPlacements = {};

    gameContainer?.classList.remove('magic-active');
    arcaneDoorEl?.classList.remove('open');
    levelCompleteScreen?.classList.add('hidden');
    gameOverScreen?.classList.add('hidden');
    startScreen?.classList.remove('hidden');

    if (arrangementFeedbackEl) arrangementFeedbackEl.textContent = '';
    updateHud();
    renderBooks();
    renderSlots();
  }

  startGameBtn?.addEventListener('click', startGame);
  startBtn?.addEventListener('click', startGame);
  resetBtn?.addEventListener('click', resetToMenu);
  restartLevelBtn?.addEventListener('click', startGame);
  mainMenuBtn?.addEventListener('click', resetToMenu);
  winMenuBtn?.addEventListener('click', resetToMenu);
  checkArrangementBtn?.addEventListener('click', checkArrangement);

  nextLevelBtn?.addEventListener('click', () => {
    currentLevel = currentLevel === 1 ? 2 : 1;
    startGame();
  });

  muteBtn?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    muteBtn.textContent = soundEnabled ? 'Sound: On' : 'Sound: Off';
    if (!soundEnabled) {
      stopBgMusic();
    } else if (isPlaying) {
      startBgMusic();
    }
  });

  updateHud();
  renderBooks();
  renderSlots();
});
