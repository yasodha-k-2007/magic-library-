// Magic Library - Game Structure
document.addEventListener('DOMContentLoaded', () => {
  const gameContainer = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const startGameBtn = document.getElementById('start-game-btn');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const playerEl = document.getElementById('player');
  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');

  if (!gameContainer || !playerEl) {
    console.error('Game container or player element not found');
    return;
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
    centerPlayer();
    animationFrameId = requestAnimationFrame(updatePlayer);
  }

  function resetGame() {
    player.active = false;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    keys.clear();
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
