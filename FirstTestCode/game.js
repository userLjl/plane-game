const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreLabel = document.getElementById("scoreLabel");
const hpLabel = document.getElementById("hpLabel");
const powerLabel = document.getElementById("powerLabel");
const finalScore = document.getElementById("finalScore");
const startPanel = document.getElementById("startPanel");
const gameOverPanel = document.getElementById("gameOverPanel");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const soundToggle = document.getElementById("soundToggle");
const bossBar = document.getElementById("bossBar");
const bossBarFill = document.getElementById("bossBarFill");

const world = {
  width: canvas.width,
  height: canvas.height,
};

const state = {
  running: false,
  score: 0,
  hp: 3,
  lastTime: 0,
  bulletTimer: 0,
  enemyTimer: 0,
  powerupTimer: 0,
  stars: [],
  bullets: [],
  enemies: [],
  enemyBullets: [],
  explosions: [],
  powerups: [],
  pointerDown: false,
  soundEnabled: true,
  waveCount: 0,
  boss: null,
  doubleShotTime: 0,
  shieldTime: 0,
};

const player = {
  x: world.width / 2,
  y: world.height - 90,
  w: 44,
  h: 56,
};

const POWERUP_TYPES = {
  double: { color: "#8b6dff", label: "双发", duration: 8 },
  shield: { color: "#19bdf0", label: "护盾", duration: 6 },
};

function playTone(freq = 440, ms = 60, type = "sine", volume = 0.035) {
  if (!state.soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!state.audioCtx) state.audioCtx = new AudioCtx();
  const ac = state.audioCtx;
  if (ac.state === "suspended") ac.resume();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + ms / 1000);
}

function createStars() {
  state.stars = Array.from({ length: 40 }, () => ({
    x: Math.random() * world.width,
    y: Math.random() * world.height,
    r: Math.random() * 2 + 1,
    vy: Math.random() * 40 + 30,
  }));
}

function resetGame() {
  state.score = 0;
  state.hp = 3;
  state.lastTime = 0;
  state.bulletTimer = 0;
  state.enemyTimer = 0;
  state.powerupTimer = 0;
  state.bullets = [];
  state.enemies = [];
  state.enemyBullets = [];
  state.explosions = [];
  state.powerups = [];
  state.waveCount = 0;
  state.boss = null;
  state.doubleShotTime = 0;
  state.shieldTime = 0;
  player.x = world.width / 2;
  player.y = world.height - 90;
  updateHUD();
  createStars();
}

function updateHUD() {
  scoreLabel.textContent = `分数: ${state.score}`;
  hpLabel.textContent = `生命: ${state.hp}`;
  const statuses = [];
  if (state.doubleShotTime > 0) statuses.push(`双发 ${Math.ceil(state.doubleShotTime)}s`);
  if (state.shieldTime > 0) statuses.push(`护盾 ${Math.ceil(state.shieldTime)}s`);
  powerLabel.textContent = statuses.length ? `状态: ${statuses.join(" | ")}` : "状态: 普通";
  if (state.boss) {
    bossBar.classList.remove("hidden");
    const ratio = Math.max(0, state.boss.hp / state.boss.maxHp);
    bossBarFill.style.width = `${ratio * 100}%`;
  } else {
    bossBar.classList.add("hidden");
    bossBarFill.style.width = "100%";
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function spawnBullet() {
  const bulletOffsets = state.doubleShotTime > 0 ? [-10, 10] : [0];
  bulletOffsets.forEach((offsetX) => {
    state.bullets.push({
      x: player.x + offsetX,
      y: player.y - player.h * 0.45,
      r: 4,
      vy: -560,
      damage: 1,
    });
  });
  playTone(720, 40, "square", 0.02);
}

function spawnEnemy() {
  const scale = Math.random() * 0.45 + 0.8;
  const w = 34 * scale;
  const h = 42 * scale;
  state.enemies.push({
    type: "normal",
    x: Math.random() * (world.width - w) + w / 2,
    y: -h,
    w,
    h,
    vy: Math.random() * 90 + 120,
    hp: 1,
  });
}

function spawnBoss() {
  state.boss = {
    type: "boss",
    x: world.width / 2,
    y: -120,
    w: 150,
    h: 120,
    vy: 45,
    hp: 55,
    maxHp: 55,
    dir: 1,
    shootTimer: 0,
  };
  updateHUD();
  playTone(220, 220, "sawtooth", 0.04);
}

function spawnPowerup() {
  const type = Math.random() < 0.5 ? "double" : "shield";
  state.powerups.push({
    type,
    x: Math.random() * (world.width - 40) + 20,
    y: -20,
    r: 11,
    vy: 130,
  });
}

function spawnExplosion(x, y, count = 8, color = "orange") {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = Math.random() * 90 + 90;
    state.explosions.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45,
      ttl: 0.45,
      r: Math.random() * 3 + 2,
      color,
    });
  }
}

function hit(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}

function hitPlayer(damage = 1) {
  if (state.shieldTime > 0) {
    state.shieldTime = Math.max(0, state.shieldTime - 1.5);
    spawnExplosion(player.x, player.y, 6, "#3ad3ff");
    playTone(910, 80, "triangle", 0.03);
  } else {
    state.hp -= damage;
    spawnExplosion(player.x, player.y, 10, "#ffb347");
    playTone(130, 120, "sawtooth", 0.05);
  }
  updateHUD();
}

function update(dt) {
  state.stars.forEach((star) => {
    star.y += star.vy * dt;
    if (star.y > world.height + 5) {
      star.y = -5;
      star.x = Math.random() * world.width;
    }
  });

  state.doubleShotTime = Math.max(0, state.doubleShotTime - dt);
  state.shieldTime = Math.max(0, state.shieldTime - dt);

  state.bulletTimer += dt;
  state.enemyTimer += dt;
  state.powerupTimer += dt;

  if (state.bulletTimer > 0.18) {
    state.bulletTimer = 0;
    spawnBullet();
  }

  if (!state.boss && state.enemyTimer > 0.55) {
    state.enemyTimer = 0;
    spawnEnemy();
    state.waveCount += 1;
    if (state.waveCount > 0 && state.waveCount % 18 === 0) spawnBoss();
  }

  if (state.powerupTimer > 11) {
    state.powerupTimer = 0;
    spawnPowerup();
  }

  state.bullets.forEach((bullet) => {
    bullet.y += bullet.vy * dt;
  });
  state.bullets = state.bullets.filter((bullet) => bullet.y > -10 && !bullet.dead);

  state.enemies.forEach((enemy) => {
    enemy.y += enemy.vy * dt;
    if (enemy.y > world.height + enemy.h) {
      enemy.dead = true;
      hitPlayer(1);
    }
  });

  state.powerups.forEach((power) => {
    power.y += power.vy * dt;
    if (power.y > world.height + power.r) power.dead = true;
  });

  state.enemyBullets.forEach((bullet) => {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.y > world.height + 10 || bullet.x < -10 || bullet.x > world.width + 10) bullet.dead = true;
  });

  if (state.boss) {
    const boss = state.boss;
    if (boss.y < 120) {
      boss.y += boss.vy * dt;
    } else {
      boss.x += boss.dir * 90 * dt;
      if (boss.x > world.width - boss.w * 0.45 || boss.x < boss.w * 0.45) boss.dir *= -1;
      boss.shootTimer += dt;
      if (boss.shootTimer > 1.05) {
        boss.shootTimer = 0;
        [-0.22, 0, 0.22].forEach((angle) => {
          const speed = 210;
          state.enemyBullets.push({
            x: boss.x,
            y: boss.y + boss.h * 0.35,
            w: 8,
            h: 12,
            vx: Math.sin(angle) * speed,
            vy: Math.cos(angle) * speed,
          });
        });
        playTone(260, 90, "triangle", 0.03);
      }
    }
  }

  for (const bullet of state.bullets) {
    for (const enemy of state.enemies) {
      if (enemy.dead || bullet.dead) continue;
      const bulletBox = { x: bullet.x, y: bullet.y, w: bullet.r * 2, h: bullet.r * 2 };
      if (hit(bulletBox, enemy)) {
        bullet.dead = true;
        enemy.dead = true;
        state.score += 10;
        spawnExplosion(enemy.x, enemy.y, 8, "#ff9f5f");
        playTone(520, 70, "triangle", 0.028);
      }
    }
  }

  if (state.boss) {
    const boss = state.boss;
    for (const bullet of state.bullets) {
      if (bullet.dead) continue;
      const bulletBox = { x: bullet.x, y: bullet.y, w: bullet.r * 2, h: bullet.r * 2 };
      if (hit(bulletBox, boss)) {
        bullet.dead = true;
        boss.hp -= bullet.damage;
        spawnExplosion(bullet.x, bullet.y, 4, "#ffd66d");
      }
    }
    if (boss.hp <= 0) {
      state.score += 180;
      spawnExplosion(boss.x, boss.y, 18, "#ff6b5e");
      state.boss = null;
      playTone(180, 260, "square", 0.05);
    }
  }

  const playerBox = { x: player.x, y: player.y, w: player.w * 0.7, h: player.h * 0.7 };
  for (const enemy of state.enemies) {
    if (!enemy.dead && hit(playerBox, enemy)) {
      enemy.dead = true;
      hitPlayer(1);
    }
  }

  if (state.boss && hit(playerBox, state.boss)) {
    hitPlayer(1);
  }

  for (const bullet of state.enemyBullets) {
    if (!bullet.dead && hit(playerBox, bullet)) {
      bullet.dead = true;
      hitPlayer(1);
    }
  }

  for (const power of state.powerups) {
    const powerHitbox = { x: power.x, y: power.y, w: power.r * 2, h: power.r * 2 };
    if (!power.dead && hit(playerBox, powerHitbox)) {
      power.dead = true;
      const config = POWERUP_TYPES[power.type];
      if (power.type === "double") state.doubleShotTime = config.duration;
      if (power.type === "shield") state.shieldTime = config.duration;
      spawnExplosion(power.x, power.y, 10, config.color);
      playTone(860, 90, "sine", 0.045);
    }
  }

  state.enemies = state.enemies.filter((enemy) => !enemy.dead);
  state.enemyBullets = state.enemyBullets.filter((bullet) => !bullet.dead);
  state.powerups = state.powerups.filter((power) => !power.dead);

  state.explosions.forEach((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  });
  state.explosions = state.explosions.filter((particle) => particle.life > 0);

  updateHUD();
  if (state.hp <= 0) gameOver();
}

function drawCloud(x, y, s) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
  ctx.arc(x + 16 * s, y + 4 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(x - 14 * s, y + 6 * s, 12 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, world.height);
  gradient.addColorStop(0, "#9be9ff");
  gradient.addColorStop(0.5, "#7dd9ff");
  gradient.addColorStop(1, "#6bc1ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, world.width, world.height);
  drawCloud(80, 120, 1.1);
  drawCloud(330, 200, 0.85);
  drawCloud(180, 300, 1);

  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  state.stars.forEach((star) => {
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.fillStyle = "#3e7bff";
  ctx.beginPath();
  ctx.moveTo(0, -player.h * 0.5);
  ctx.lineTo(player.w * 0.35, player.h * 0.4);
  ctx.lineTo(0, player.h * 0.2);
  ctx.lineTo(-player.w * 0.35, player.h * 0.4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffef8d";
  ctx.fillRect(-6, -6, 12, 16);
  ctx.fillStyle = "#2b58bb";
  ctx.fillRect(-player.w * 0.45, 10, player.w * 0.9, 8);

  if (state.shieldTime > 0) {
    ctx.strokeStyle = "rgba(58, 211, 255, 0.92)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBullets() {
  ctx.fillStyle = "#fffef2";
  state.bullets.forEach((bullet) => {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawEnemies() {
  state.enemies.forEach((enemy) => {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.fillStyle = "#ff7e69";
    ctx.beginPath();
    ctx.moveTo(0, enemy.h * 0.5);
    ctx.lineTo(enemy.w * 0.5, -enemy.h * 0.3);
    ctx.lineTo(0, -enemy.h * 0.5);
    ctx.lineTo(-enemy.w * 0.5, -enemy.h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffef8d";
    ctx.beginPath();
    ctx.arc(0, -enemy.h * 0.1, enemy.w * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBoss() {
  if (!state.boss) return;
  const boss = state.boss;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.fillStyle = "#9a4fff";
  ctx.beginPath();
  ctx.moveTo(0, -boss.h * 0.52);
  ctx.lineTo(boss.w * 0.45, -boss.h * 0.1);
  ctx.lineTo(boss.w * 0.32, boss.h * 0.42);
  ctx.lineTo(0, boss.h * 0.3);
  ctx.lineTo(-boss.w * 0.32, boss.h * 0.42);
  ctx.lineTo(-boss.w * 0.45, -boss.h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffe06e";
  ctx.fillRect(-18, -20, 36, 20);
  ctx.restore();
}

function drawEnemyBullets() {
  ctx.fillStyle = "#ff6565";
  state.enemyBullets.forEach((bullet) => {
    ctx.fillRect(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h);
  });
}

function drawPowerups() {
  state.powerups.forEach((power) => {
    const color = POWERUP_TYPES[power.type].color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(power.x, power.y, power.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(power.type === "double" ? "2X" : "S", power.x, power.y + 4);
  });
}

function drawExplosions() {
  state.explosions.forEach((particle) => {
    const lifeRatio = particle.life / particle.ttl;
    const color = particle.color || "orange";
    ctx.fillStyle = color.startsWith("#")
      ? `${color}${Math.floor(lifeRatio * 255).toString(16).padStart(2, "0")}`
      : `rgba(255, ${Math.floor(120 + lifeRatio * 110)}, 0, ${lifeRatio})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r * lifeRatio, 0, Math.PI * 2);
    ctx.fill();
  });
}

function render() {
  drawBackground();
  drawPowerups();
  drawPlayer();
  drawBullets();
  drawEnemyBullets();
  drawEnemies();
  drawBoss();
  drawExplosions();
}

function frame(time) {
  if (!state.running) return;
  if (!state.lastTime) state.lastTime = time;
  const dt = Math.min((time - state.lastTime) / 1000, 0.033);
  state.lastTime = time;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function gameOver() {
  state.running = false;
  finalScore.textContent = `本局分数: ${state.score}`;
  gameOverPanel.classList.remove("hidden");
}

function startGame() {
  resetGame();
  state.running = true;
  startPanel.classList.add("hidden");
  gameOverPanel.classList.add("hidden");
  requestAnimationFrame(frame);
}

function movePlayer(x, y) {
  player.x = clamp(x, player.w * 0.5, world.width - player.w * 0.5);
  player.y = clamp(y, player.h * 0.5, world.height - player.h * 0.5);
}

canvas.addEventListener("pointerdown", (event) => {
  state.pointerDown = true;
  const rect = canvas.getBoundingClientRect();
  movePlayer(event.clientX - rect.left, event.clientY - rect.top);
});

canvas.addEventListener("pointermove", (event) => {
  if (!state.pointerDown || !state.running) return;
  const rect = canvas.getBoundingClientRect();
  movePlayer(event.clientX - rect.left, event.clientY - rect.top);
});

window.addEventListener("pointerup", () => {
  state.pointerDown = false;
});

soundToggle.addEventListener("change", () => {
  state.soundEnabled = soundToggle.checked;
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

window.WECHAT_SHARE_CONFIG = {
  title: "卡通飞机大战",
  desc: "点击开玩！挑战 Boss，拾取双发和护盾道具，看看你能拿多少分。",
  link: window.location.href,
  imgUrl: `${window.location.origin}${window.location.pathname.replace(/[^/]+$/, "")}share-cover.svg`,
};

resetGame();
render();
