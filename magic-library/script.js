// Magic Library - 2D Fantasy Puzzle Adventure (HTML5 Canvas)
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const gameContainer = document.getElementById('game-container');
  const statusBanner = document.getElementById('status-banner');

  const startScreen = document.getElementById('start-screen');
  const arrangementPanel = document.getElementById('arrangement-panel');
  const runePanel = document.getElementById('rune-panel');
  const levelCompleteScreen = document.getElementById('level-complete-screen');
  const gameOverScreen = document.getElementById('game-over-screen');

  const startGameBtn = document.getElementById('start-game-btn');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const muteBtn = document.getElementById('mute-btn');
  const checkArrangementBtn = document.getElementById('check-arrangement-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const winMenuBtn = document.getElementById('win-menu-btn');
  const restartLevelBtn = document.getElementById('restart-level-btn');
  const mainMenuBtn = document.getElementById('main-menu-btn');

  const puzzleSlotsEl = document.getElementById('puzzle-slots');
  const collectedTrayEl = document.getElementById('collected-tray');
  const arrangementFeedbackEl = document.getElementById('arrangement-feedback');
  const runeButtonsEl = document.getElementById('rune-buttons');
  const runeFeedbackEl = document.getElementById('rune-feedback');
  const runeTitleEl = document.getElementById('rune-title');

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
    { id: 'embers', title: 'Tome of Embers', symbol: '🔥', clue: '1. Born of Flame', color: '#f97316', ability: 'Speed Boost!' },
    { id: 'frost', title: 'Frost Grimoire', symbol: '❄️', clue: '2. Heart of Winter', color: '#38bdf8', ability: 'Slows Traps!' },
    { id: 'astral', title: 'Astral Codex', symbol: '✨', clue: '3. Starlight Map', color: '#c084fc', ability: '+15 Bonus!' },
    { id: 'verdant', title: 'Verdant Book', symbol: '🌿', clue: '4. Ancient Roots', color: '#4ade80', ability: '+1 Health!' },
    { id: 'shadow', title: 'Shadow Ledger', symbol: '🌙', clue: '5. Midnight Ink', color: '#818cf8', ability: 'Arcane Sight!' },
  ];

  const RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ'];

  // Game State
  let currentLevel = 1;
  let score = 0;
  let health = 3;
  let timeLeft = 60;
  let isPlaying = false;
  let doorOpen = false;
  let invulnerableUntil = 0;
  let speedBoostUntil = 0;
  let trapsSlowUntil = 0;

  let countdownTimer = null;
  let animFrameId = null;

  const keys = new Set();
  const player = { x: 375, y: 340, w: 28, h: 34, speed: 3.4, targetX: null, targetY: null };
  const door = { x: 345, y: 20, w: 90, h: 72 };
  const shelves = [
    { x: 24, y: 50, w: 60, h: 340 },
    { x: 696, y: 50, w: 60, h: 340 },
    { x: 210, y: 165, w: 90, h: 28 },
    { x: 480, y: 165, w: 90, h: 28 },
  ];

  let books = [];
  let traps = [];
  let switches = [];
  let bonusGem = null;
  let particles = [];

  let collectedIds = new Set();
  let selectedBookId = null;
  let slotPlacements = {};
  let runeSequence = [];
  let playerRuneStep = 0;
  let runeInputLocked = true;

  // Audio
  let soundEnabled = true;
  let audioCtx = null;
  let bgMusicTimer = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, duration = 0.16, type = 'sine', volume = 0.08) {
    if (!soundEnabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function playCollectSound() {
    playTone(523.25, 0.12, 'triangle', 0.1);
    setTimeout(() => playTone(659.25, 0.15, 'triangle', 0.1), 80);
  }

  function playMagicSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => playTone(n, 0.24, 'sine', 0.1), i * 90);
    });
  }

  function startBgMusic() {
    stopBgMusic();
    if (!soundEnabled) return;
    const notes = [261.63, 329.63, 392.0, 329.63];
    let step = 0;
    bgMusicTimer = setInterval(() => {
      if (!soundEnabled || !isPlaying) return;
      playTone(notes[step % notes.length], 0.4, 'sine', 0.025);
      step += 1;
    }, 700);
  }

  function stopBgMusic() {
    if (bgMusicTimer) {
      clearInterval(bgMusicTimer);
      bgMusicTimer = null;
    }
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 1 + Math.random() * 2.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30,
        color,
      });
    }
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function updateHud() {
    if (healthEl) healthEl.textContent = `Health: ${health}`;
    if (healthFillEl) healthFillEl.style.width = `${(health / 3) * 100}%`;
    if (timerEl) timerEl.textContent = `Time: ${timeLeft}s`;
    if (booksCountEl) booksCountEl.textContent = `Books: ${collectedIds.size} / ${BOOKS.length}`;
    if (scoreEl) scoreEl.textContent = `Score: ${score}`;
    if (levelEl) levelEl.textContent = `Level: ${currentLevel}`;
  }

  function setStatus(msg) {
    if (statusBanner) statusBanner.textContent = msg;
  }

  function setupLevel() {
    doorOpen = false;
    collectedIds = new Set();
    selectedBookId = null;
    slotPlacements = {};
    particles = [];
    invulnerableUntil = 0;
    speedBoostUntil = 0;
    trapsSlowUntil = 0;

    player.x = 375;
    player.y = 350;
    player.targetX = null;
    player.targetY = null;

    const bookPositions = [
      { x: 130, y: 90 },
      { x: 615, y: 90 },
      { x: 375, y: 130 },
      { x: 130, y: 330 },
      { x: 615, y: 330 },
    ];
    books = BOOKS.map((b, i) => ({
      ...b,
      x: bookPositions[i].x,
      y: bookPositions[i].y,
      w: 32,
      h: 36,
      collected: false,
    }));

    bonusGem = { x: 375, y: 245, w: 22, h: 22, collected: false };

    if (currentLevel >= 2) {
      traps = [
        { x: 180, y: 230, w: 24, h: 24, vx: 2.3, vy: 1.4 },
        { x: 560, y: 250, w: 24, h: 24, vx: -2.2, vy: 1.7 },
      ];
      switches = [
        { x: 150, y: 215, w: 28, h: 28, active: false },
        { x: 600, y: 215, w: 28, h: 28, active: false },
      ];
      setStatus('Level 2: Forbidden Library — Avoid traps, hit switches & collect 5 books!');
    } else {
      traps = [];
      switches = [];
      setStatus('Level 1: Forgotten Library — Collect all 5 enchanted books!');
    }

    gameContainer?.classList.remove('magic-active');
    updateHud();
  }

  function updateGame() {
    if (!isPlaying) return;

    const now = Date.now();
    const speed = now < speedBoostUntil ? 5.2 : player.speed;
    let dx = 0;
    let dy = 0;

    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      player.targetX = null;
      player.targetY = null;
      if (dx !== 0 && dy !== 0) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
    } else if (player.targetX !== null && player.targetY !== null) {
      const tx = player.targetX - (player.x + player.w / 2);
      const ty = player.targetY - (player.y + player.h / 2);
      const dist = Math.hypot(tx, ty);
      if (dist > 5) {
        dx = tx / dist;
        dy = ty / dist;
      } else {
        player.targetX = null;
        player.targetY = null;
      }
    }

    // Move X & Y with shelf collision
    const nextX = Math.max(12, Math.min(canvas.width - player.w - 12, player.x + dx * speed));
    if (!shelves.some((s) => rectsOverlap({ x: nextX, y: player.y, w: player.w, h: player.h }, s))) {
      player.x = nextX;
    }

    const nextY = Math.max(12, Math.min(canvas.height - player.h - 12, player.y + dy * speed));
    if (!shelves.some((s) => rectsOverlap({ x: player.x, y: nextY, w: player.w, h: player.h }, s))) {
      player.y = nextY;
    }

    // Book collection & abilities
    for (const b of books) {
      if (!b.collected && rectsOverlap(player, b)) {
        b.collected = true;
        collectedIds.add(b.id);
        score += 10;
        if (b.id === 'embers') speedBoostUntil = now + 5000;
        if (b.id === 'frost') trapsSlowUntil = now + 6000;
        if (b.id === 'astral') score += 15;
        if (b.id === 'verdant') health = Math.min(3, health + 1);
        playCollectSound();
        spawnParticles(b.x + 16, b.y + 18, b.color, 16);
        setStatus(`Collected ${b.title}! (${b.ability})`);
        updateHud();

        if (collectedIds.size === BOOKS.length) {
          openArrangementPuzzle();
        }
      }
    }

    // Hidden bonus gem
    if (bonusGem && !bonusGem.collected && rectsOverlap(player, bonusGem)) {
      bonusGem.collected = true;
      score += 25;
      playCollectSound();
      spawnParticles(bonusGem.x + 11, bonusGem.y + 11, '#fde047', 18);
      setStatus('Found Hidden Arcane Gem! +25 Bonus Points!');
      updateHud();
    }

    // Magical switches (Level 2)
    for (const sw of switches) {
      if (!sw.active && rectsOverlap(player, sw)) {
        sw.active = true;
        score += 15;
        trapsSlowUntil = now + 7000;
        playTone(660, 0.2, 'sine', 0.1);
        spawnParticles(sw.x + 14, sw.y + 14, '#38bdf8', 14);
        setStatus('Magical Switch activated! Traps slowed & +15 pts!');
        updateHud();
      }
    }

    // Moving traps (Level 2)
    const trapFactor = now < trapsSlowUntil ? 0.45 : 1;
    for (const t of traps) {
      t.x += t.vx * trapFactor;
      t.y += t.vy * trapFactor;
      if (t.x <= 90 || t.x >= canvas.width - 114) t.vx *= -1;
      if (t.y <= 30 || t.y >= canvas.height - 54) t.vy *= -1;

      if (now > invulnerableUntil && rectsOverlap(player, t)) {
        health = Math.max(0, health - 1);
        invulnerableUntil = now + 1000;
        playTone(160, 0.24, 'sawtooth', 0.12);
        spawnParticles(player.x + 14, player.y + 17, '#ef4444', 14);
        updateHud();
        if (health <= 0) {
          showGameOver('You were overwhelmed by the Forbidden Library traps!');
          return;
        }
      }
    }

    // Enter open Arcane Door
    if (doorOpen && rectsOverlap(player, door)) {
      completeLevel();
      return;
    }

    // Update particles
    particles = particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      return p.life > 0;
    });

    drawGame();
    animFrameId = requestAnimationFrame(updateGame);
  }

  function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Floor & stone grid
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, currentLevel === 1 ? '#1a142e' : '#23112b');
    grad.addColorStop(1, '#110d1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Arcane Door
    ctx.fillStyle = doorOpen ? '#38bdf8' : '#3b2314';
    ctx.strokeStyle = doorOpen ? '#e0f2fe' : '#6d28d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(door.x, door.y, door.w, door.h, [40, 40, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5d0fe';
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(doorOpen ? 'ENTER' : 'LOCKED', door.x + door.w / 2, door.y + 44);

    // Bookshelves
    ctx.fillStyle = '#3f2414';
    ctx.strokeStyle = '#5c361e';
    ctx.lineWidth = 2;
    for (const s of shelves) {
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeRect(s.x, s.y, s.w, s.h);
    }

    // Switches
    for (const sw of switches) {
      ctx.fillStyle = sw.active ? '#38bdf8' : '#64748b';
      ctx.beginPath();
      ctx.arc(sw.x + 14, sw.y + 14, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bonus Gem
    if (bonusGem && !bonusGem.collected) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(bonusGem.x + 11, bonusGem.y + 11, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#110d1f';
      ctx.font = '12px system-ui';
      ctx.fillText('★', bonusGem.x + 11, bonusGem.y + 15);
    }

    // Books
    for (const b of books) {
      if (b.collected) continue;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.font = '18px system-ui';
      ctx.fillText(b.symbol, b.x + b.w / 2, b.y + 24);
    }

    // Traps
    for (const t of traps) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(t.x + 12, t.y + 12, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fecaca';
      ctx.stroke();
    }

    // Player Wizard
    const isHit = Date.now() < invulnerableUntil;
    ctx.globalAlpha = isHit ? 0.55 : 1;
    ctx.fillStyle = '#7c3aed';
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(player.x, player.y, player.w, player.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = '16px system-ui';
    ctx.fillText('🧙', player.x + player.w / 2, player.y + 23);
    ctx.globalAlpha = 1;

    // Particles
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 30);
      ctx.fillRect(p.x, p.y, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  // Puzzle 1: Book Arrangement
  function openArrangementPuzzle() {
    isPlaying = false;
    selectedBookId = null;
    slotPlacements = {};
    if (arrangementFeedbackEl) arrangementFeedbackEl.textContent = '';
    renderArrangementPuzzle();
    arrangementPanel?.classList.remove('hidden');
  }

  function getPuzzleOrder() {
    return currentLevel === 1 ? BOOKS : [BOOKS[2], BOOKS[0], BOOKS[4], BOOKS[1], BOOKS[3]];
  }

  function renderArrangementPuzzle() {
    if (!puzzleSlotsEl || !collectedTrayEl) return;
    const order = getPuzzleOrder();

    puzzleSlotsEl.innerHTML = '';
    order.forEach((expected) => {
      const slotBtn = document.createElement('button');
      slotBtn.type = 'button';
      slotBtn.className = 'puzzle-slot';
      const placedId = slotPlacements[expected.id];
      const placedBook = BOOKS.find((b) => b.id === placedId);

      if (placedBook) {
        slotBtn.classList.add('filled');
        slotBtn.innerHTML = `<strong>${placedBook.symbol} ${placedBook.title}</strong><span>${expected.clue}</span>`;
      } else {
        slotBtn.innerHTML = `<span>Slot:</span><strong>${expected.clue}</strong>`;
      }

      slotBtn.addEventListener('click', () => {
        if (selectedBookId) {
          slotPlacements[expected.id] = selectedBookId;
          selectedBookId = null;
          renderArrangementPuzzle();
        } else if (placedId) {
          delete slotPlacements[expected.id];
          renderArrangementPuzzle();
        }
      });
      puzzleSlotsEl.appendChild(slotBtn);
    });

    const placedIds = new Set(Object.values(slotPlacements));
    const trayBooks = [...BOOKS].reverse().filter((b) => !placedIds.has(b.id));
    collectedTrayEl.innerHTML = '';
    trayBooks.forEach((book) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-book';
      if (selectedBookId === book.id) btn.classList.add('selected');
      btn.style.backgroundColor = book.color;
      btn.textContent = `${book.symbol} ${book.title}`;
      btn.addEventListener('click', () => {
        selectedBookId = selectedBookId === book.id ? null : book.id;
        renderArrangementPuzzle();
      });
      collectedTrayEl.appendChild(btn);
    });
  }

  function checkArrangement() {
    if (!puzzleSlotsEl || !arrangementFeedbackEl) return;
    const order = getPuzzleOrder();
    const slotButtons = puzzleSlotsEl.querySelectorAll('.puzzle-slot');
    let allCorrect = true;

    order.forEach((expected, idx) => {
      const ok = slotPlacements[expected.id] === expected.id;
      slotButtons[idx].classList.remove('correct', 'wrong');
      slotButtons[idx].classList.add(ok ? 'correct' : 'wrong');
      if (!ok) allCorrect = false;
    });

    if (allCorrect) {
      score += 40;
      updateHud();
      playMagicSound();
      arrangementFeedbackEl.textContent = 'Books aligned! Now complete the Rune Sequence!';
      setTimeout(() => {
        arrangementPanel?.classList.add('hidden');
        openRunePuzzle();
      }, 900);
    } else {
      arrangementFeedbackEl.textContent = 'Some books are out of order. Try again!';
    }
  }

  // Puzzle 2: Rune Sequence
  function openRunePuzzle() {
    if (!runeButtonsEl || !runeFeedbackEl) return;
    const len = currentLevel === 1 ? 3 : 4;
    runeSequence = Array.from({ length: len }, () => Math.floor(Math.random() * RUNES.length));
    playerRuneStep = 0;
    runeInputLocked = true;

    if (runeTitleEl) {
      runeTitleEl.textContent = currentLevel === 1 ? 'Basic Rune Sequence' : 'Final Rune Challenge';
    }
    runeFeedbackEl.textContent = 'Watch carefully...';
    runeButtonsEl.innerHTML = '';

    RUNES.forEach((symbol, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rune-btn';
      btn.textContent = symbol;
      btn.addEventListener('click', () => handleRuneClick(idx, btn));
      runeButtonsEl.appendChild(btn);
    });

    runePanel?.classList.remove('hidden');

    // Play sequence
    const btns = runeButtonsEl.querySelectorAll('.rune-btn');
    runeSequence.forEach((runeIdx, step) => {
      setTimeout(() => {
        btns[runeIdx].classList.add('lit');
        playTone(440 + runeIdx * 90, 0.2, 'sine', 0.1);
        setTimeout(() => btns[runeIdx].classList.remove('lit'), 380);
        if (step === runeSequence.length - 1) {
          setTimeout(() => {
            runeInputLocked = false;
            runeFeedbackEl.textContent = 'Your turn! Click the runes in order.';
          }, 420);
        }
      }, 550 * (step + 1));
    });
  }

  function handleRuneClick(idx, btn) {
    if (runeInputLocked) return;
    btn.classList.add('lit');
    playTone(440 + idx * 90, 0.18, 'sine', 0.1);
    setTimeout(() => btn.classList.remove('lit'), 220);

    if (idx === runeSequence[playerRuneStep]) {
      playerRuneStep += 1;
      if (playerRuneStep === runeSequence.length) {
        runeInputLocked = true;
        score += 50;
        updateHud();
        playMagicSound();
        runeFeedbackEl.textContent = 'Arcane Door Unlocked! Walk into the glowing door!';
        setTimeout(() => {
          runePanel?.classList.add('hidden');
          doorOpen = true;
          gameContainer?.classList.add('magic-active');
          setStatus('The Arcane Door is OPEN! Walk into it to complete the level!');
          isPlaying = true;
          animFrameId = requestAnimationFrame(updateGame);
        }, 900);
      }
    } else {
      playerRuneStep = 0;
      playTone(180, 0.2, 'sawtooth', 0.1);
      runeFeedbackEl.textContent = 'Wrong rune! Sequence restarted—try again.';
    }
  }

  function completeLevel() {
    isPlaying = false;
    stopCountdown();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    playMagicSound();

    if (winTitleEl) {
      winTitleEl.textContent = currentLevel === 1 ? 'Level 1 Complete!' : 'Victory! Master of the Library!';
    }
    if (winSubtitleEl) {
      winSubtitleEl.textContent =
        currentLevel === 1
          ? 'You unlocked the Forgotten Library! Ready for the Forbidden Library?'
          : `You conquered both levels with a final score of ${score}!`;
    }
    if (nextLevelBtn) {
      nextLevelBtn.textContent = currentLevel === 1 ? 'Enter Level 2' : 'Play Again';
    }
    levelCompleteScreen?.classList.remove('hidden');
  }

  function startCountdown() {
    stopCountdown();
    timeLeft = currentLevel === 1 ? 60 : 75;
    updateHud();
    countdownTimer = setInterval(() => {
      if (!isPlaying) return;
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

  function showGameOver(reason) {
    isPlaying = false;
    stopCountdown();
    stopBgMusic();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    if (gameOverReasonEl) gameOverReasonEl.textContent = reason;
    gameOverScreen?.classList.remove('hidden');
  }

  function startGame() {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    health = 3;
    if (currentLevel === 1) score = 0;

    startScreen?.classList.add('hidden');
    arrangementPanel?.classList.add('hidden');
    runePanel?.classList.add('hidden');
    levelCompleteScreen?.classList.add('hidden');
    gameOverScreen?.classList.add('hidden');

    setupLevel();
    isPlaying = true;
    startCountdown();
    startBgMusic();
    drawGame();
    animFrameId = requestAnimationFrame(updateGame);
  }

  function resetToMenu() {
    isPlaying = false;
    stopCountdown();
    stopBgMusic();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    currentLevel = 1;
    score = 0;
    health = 3;
    timeLeft = 60;

    arrangementPanel?.classList.add('hidden');
    runePanel?.classList.add('hidden');
    levelCompleteScreen?.classList.add('hidden');
    gameOverScreen?.classList.add('hidden');
    startScreen?.classList.remove('hidden');

    setupLevel();
    drawGame();
  }

  // Controls
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('click', (e) => {
    if (!isPlaying) return;
    const rect = canvas.getBoundingClientRect();
    player.targetX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    player.targetY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });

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

  setupLevel();
  drawGame();
});
