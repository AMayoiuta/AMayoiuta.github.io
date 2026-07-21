// Starfield
const starCanvas = document.getElementById('starfield');
if (starCanvas) {
  const ctx = starCanvas.getContext('2d');
  let w, h;
  function resize() {
    w = starCanvas.width = window.innerWidth;
    h = starCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  const cfg = window.starConfig || {};
  const starColor = cfg.starColor || '#ffffff';
  const meteorColor = cfg.meteorColor || '#8ec4ff';

  const stars = [];
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.3,
      alpha: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.3 + 0.05
    });
  }

  const meteors = [];
  let lastMeteor = 0;
  function spawnMeteor() {
    meteors.push({
      x: Math.random() * w * 0.6,
      y: Math.random() * h * 0.4,
      len: Math.random() * 80 + 50,
      speed: Math.random() * 8 + 6,
      alpha: 1,
      angle: Math.PI / 4 + (Math.random() - 0.5) * 0.2
    });
  }

  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const srgb = hexToRgb(starColor);
    stars.forEach(s => {
      s.alpha += s.speed * 0.015;
      const a = 0.25 + Math.abs(Math.sin(s.alpha)) * 0.75;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${srgb.r},${srgb.g},${srgb.b},${a})`;
      ctx.fill();
    });
    const now = performance.now();
    if (now - lastMeteor > 3000 + Math.random() * 5000) {
      spawnMeteor();
      lastMeteor = now;
    }
    const mrgb = hexToRgb(meteorColor);
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.speed * Math.cos(m.angle);
      m.y += m.speed * Math.sin(m.angle);
      m.alpha -= 0.012;
      if (m.alpha <= 0 || m.x > w || m.y > h) {
        meteors.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(
        m.x, m.y,
        m.x - m.len * Math.cos(m.angle),
        m.y - m.len * Math.sin(m.angle)
      );
      grad.addColorStop(0, `rgba(${mrgb.r},${mrgb.g},${mrgb.b},${m.alpha})`);
      grad.addColorStop(1, `rgba(${mrgb.r},${mrgb.g},${mrgb.b},0)`);
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.len * Math.cos(m.angle), m.y - m.len * Math.sin(m.angle));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    requestAnimationFrame(draw);
  }
  draw();
}

// Footer year
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
