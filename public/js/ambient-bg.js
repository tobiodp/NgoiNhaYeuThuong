import { AMBIENT_CANVAS_THEMES, BG_EFFECTS_STORAGE_KEY } from './constants.js';

const canvas = document.getElementById('ambientCanvas');
const toggleBtn = document.getElementById('bgEffectsToggle');
const root = document.documentElement;
const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let effectsEnabled = true;
try {
  effectsEnabled = localStorage.getItem(BG_EFFECTS_STORAGE_KEY) !== 'off';
} catch {}

if (prefersReducedMotion) {
  effectsEnabled = false;
}

if (canvas && !prefersReducedMotion) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let rafId = null;
  let currentMood = root.dataset.mood || 'calm';
  let particles = [];
  let ripples = [];
  let shootingStar = null;
  let mouse = { x: -999, y: -999 };

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle(theme, mood, spawnAtEdge = false) {
    const color = pick(theme.colors);
    if (mood === 'sad') {
      return {
        x: rand(0, width + 120),
        y: spawnAtEdge ? rand(-60, -10) : rand(0, height),
        len: rand(12, 24),
        vx: -1.4,
        vy: rand(6.5, 10.5),
        alpha: rand(0.25, 0.65),
        color
      };
    }
    if (mood === 'overwhelmed') {
      return {
        x: rand(0, width),
        y: rand(0, height),
        r: rand(0.9, 2.5),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.015, 0.045),
        vx: rand(-0.08, 0.08),
        vy: rand(-0.08, 0.08),
        color
      };
    }
    if (mood === 'anxious') {
      return {
        x: rand(0, width),
        y: spawnAtEdge ? height + rand(10, 60) : rand(0, height),
        r: rand(8, 24),
        vy: -rand(0.35, 0.9),
        wobble: rand(0, Math.PI * 2),
        wobbleSpeed: rand(0.01, 0.028),
        color
      };
    }
    if (mood === 'tired') {
      return {
        x: rand(0, width),
        y: spawnAtEdge ? height + rand(10, 40) : rand(0, height),
        r: rand(2.5, 6),
        vx: rand(-0.35, 0.35),
        vy: -rand(0.25, 0.7),
        phase: rand(0, Math.PI * 2),
        color
      };
    }
    // calm: floating sunlit bokeh + swaying leaves
    const isLeaf = Math.random() < 0.42;
    return {
      isLeaf,
      x: rand(0, width),
      y: spawnAtEdge ? -20 : rand(0, height),
      r: isLeaf ? rand(5, 9) : rand(6, 18),
      vx: rand(-0.35, 0.45),
      vy: isLeaf ? rand(0.55, 1.15) : rand(-0.25, 0.25),
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.025, 0.025),
      sway: rand(0, Math.PI * 2),
      color
    };
  }

  function rebuildParticles() {
    const mood = AMBIENT_CANVAS_THEMES[currentMood] ? currentMood : 'calm';
    const theme = AMBIENT_CANVAS_THEMES[mood];
    particles = Array.from({ length: theme.count }, () => createParticle(theme, mood, false));
    ripples = [];
    shootingStar = null;
  }

  function drawCalmParticle(p) {
    p.sway += 0.02;
    p.x += p.vx + Math.sin(p.sway) * 0.35;
    p.y += p.vy;
    p.angle += p.spin;

    if (p.y > height + 30 || p.y < -30 || p.x > width + 30 || p.x < -30) {
      Object.assign(p, createParticle(AMBIENT_CANVAS_THEMES.calm, 'calm', p.isLeaf));
      if (!p.isLeaf) p.y = rand(0, height);
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    if (p.isLeaf) {
      ctx.rotate(p.angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFirefly(p) {
    p.phase += 0.035;
    p.x += p.vx + Math.sin(p.phase * 0.6) * 0.25;
    p.y += p.vy;
    if (p.y < -20) {
      Object.assign(p, createParticle(AMBIENT_CANVAS_THEMES.tired, 'tired', true));
    }
    const glow = 0.45 + 0.55 * Math.sin(p.phase);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = p.color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRainDrop(p) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.y > height - rand(0, 45)) {
      if (ripples.length < 18 && Math.random() < 0.25) {
        ripples.push({ x: p.x, y: Math.min(height - 14, p.y), r: 2, maxR: rand(14, 28), alpha: 0.45, color: p.color });
      }
      Object.assign(p, createParticle(AMBIENT_CANVAS_THEMES.sad, 'sad', true));
    }
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.vx * 1.4, p.y + p.len);
    ctx.stroke();
  }

  function drawNightStar(p) {
    p.phase += p.speed;
    p.x = (p.x + p.vx + width) % width;
    p.y = (p.y + p.vy + height) % height;
    const alpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBubble(p) {
    p.wobble += p.wobbleSpeed;
    p.x += Math.sin(p.wobble) * 0.45;
    p.y += p.vy;
    if (p.y < -p.r * 2) {
      Object.assign(p, createParticle(AMBIENT_CANVAS_THEMES.anxious, 'anxious', true));
    }
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, Math.max(1.5, p.r * 0.18), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRipplesAndExtras() {
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const rp = ripples[i];
      rp.r += 0.6;
      rp.alpha *= 0.96;
      if (rp.r >= rp.maxR || rp.alpha <= 0.02) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (currentMood === 'overwhelmed') {
      if (!shootingStar && Math.random() < 0.008) {
        shootingStar = {
          x: rand(width * 0.2, width * 0.85),
          y: rand(20, height * 0.35),
          vx: -rand(5, 8),
          vy: rand(2.5, 4.5),
          life: 1
        };
      }
      if (shootingStar) {
        const s = shootingStar;
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.028;
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.strokeStyle = 'rgba(205, 246, 236, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 5, s.y - s.vy * 5);
        ctx.stroke();
        ctx.restore();
        if (s.life <= 0) shootingStar = null;
      }
    }

    if (mouse.x > 0 && mouse.y > 0) {
      const glow = ctx.createRadialGradient(mouse.x, mouse.y, 4, mouse.x, mouse.y, 130);
      glow.addColorStop(0, currentMood === 'overwhelmed' ? 'rgba(94, 196, 168, 0.12)' : 'rgba(255, 255, 255, 0.18)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame() {
    if (!effectsEnabled || document.hidden) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      if (currentMood === 'sad') drawRainDrop(p);
      else if (currentMood === 'overwhelmed') drawNightStar(p);
      else if (currentMood === 'anxious') drawBubble(p);
      else if (currentMood === 'tired') drawFirefly(p);
      else drawCalmParticle(p);
    }

    drawRipplesAndExtras();
    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!effectsEnabled || document.hidden || rafId !== null) return;
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    ctx.clearRect(0, 0, width, height);
  }

  function syncToggleUi() {
    root.classList.toggle('bg-effects-off', !effectsEnabled);
    if (toggleBtn) {
      toggleBtn.textContent = effectsEnabled ? '✨ Hiệu ứng nền: Bật' : '✨ Hiệu ứng nền: Tắt';
      toggleBtn.classList.toggle('is-active', effectsEnabled);
    }
    if (effectsEnabled) startLoop();
    else stopLoop();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });
  window.addEventListener('pointerdown', (event) => {
    if (!effectsEnabled || ripples.length >= 20) return;
    const theme = AMBIENT_CANVAS_THEMES[currentMood] || AMBIENT_CANVAS_THEMES.calm;
    ripples.push({
      x: event.clientX,
      y: event.clientY,
      r: 4,
      maxR: 46,
      alpha: 0.38,
      color: pick(theme.colors)
    });
  });

  window.addEventListener('nyt:moodchange', (event) => {
    currentMood = event.detail?.mood || 'calm';
    rebuildParticles();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  toggleBtn?.addEventListener('click', () => {
    effectsEnabled = !effectsEnabled;
    try {
      localStorage.setItem(BG_EFFECTS_STORAGE_KEY, effectsEnabled ? 'on' : 'off');
    } catch {}
    syncToggleUi();
  });

  resize();
  rebuildParticles();
  syncToggleUi();
} else if (toggleBtn) {
  root.classList.add('bg-effects-off');
  toggleBtn.textContent = '✨ Hiệu ứng nền: Tắt';
}
