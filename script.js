// =========================================================
// Nocturne Starfield · 灵动繁星与多元星芒
// 6 distinct celestial forms:
//   1. Dense multi-depth twinkling pinpoints (dual-harmonic shimmer)
//   2. Soft out-of-focus bokeh moonlight orbs
//   3. Crystalline 4-point star flares
//   4. Delicate 8-point starbursts (diffraction spikes)
//   5. Tiny diamond & cross-glint stardust
//   6. Sparse hand-sketched hollow 5-point stars
// Plus whisper-thin interactive constellations, silver meteors,
// and transient click-to-bloom stars that gently fade away.
// =========================================================

(function () {
  const canvas = document.getElementById('starfield');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mx = 0.5;
    let my = 0.5;
    let smx = 0.5;
    let smy = 0.5;

    const PALETTE = ['#ffffff', '#eaf1ff', '#d2e2ff', '#bdd5ff', '#e2dcff'];
    let pinpoints = [];
    let bokehOrbs = [];
    let accentStars = [];
    let constellations = [];
    let meteors = [];
    let blooms = [];
    let lastMeteor = 0;

    function rand(a, b) {
      return Math.random() * (b - a) + a;
    }

    function pick(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function init() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Dense twinkling pinpoints
      const count = Math.min(340, Math.max(190, Math.floor((w * h) / 3600)));
      pinpoints = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.96,
        r: Math.random() < 0.16 ? rand(1.15, 1.85) : rand(0.35, 1.05),
        depth: rand(0.18, 1),
        col: pick(PALETTE),
        p1: rand(0, Math.PI * 2),
        s1: rand(0.01, 0.032),
        p2: rand(0, Math.PI * 2),
        s2: rand(0.025, 0.065),
        sharpTwinkle: Math.random() < 0.28,
      }));

      // 2. Soft dreamy bokeh / moonlight orbs drifting slowly
      bokehOrbs = Array.from({ length: 14 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.9,
        r: rand(12, 34),
        vx: rand(-0.08, 0.08),
        vy: rand(-0.06, 0.06),
        depth: rand(0.15, 0.45),
        col: Math.random() < 0.55 ? '196, 218, 255' : '188, 178, 255',
        p: rand(0, Math.PI * 2),
        s: rand(0.005, 0.012),
      }));

      // 3. Varied accent stars: 8-point starburst, 4-point flare, diamond, cross-glint, sparse hollow 5-point
      const accentCount = Math.min(36, Math.max(22, Math.floor((w * h) / 36000)));
      accentStars = Array.from({ length: accentCount }, () => {
        const roll = Math.random();
        let kind = 'diamond';
        if (roll < 0.2) kind = 'starburst8';
        else if (roll < 0.44) kind = 'flare4';
        else if (roll < 0.66) kind = 'cross';
        else if (roll < 0.84) kind = 'diamond';
        else kind = 'hand5';

        return {
          x: rand(w * 0.04, w * 0.96),
          y: rand(h * 0.06, h * 0.88),
          kind,
          size: kind === 'starburst8'
            ? rand(7, 12.5)
            : kind === 'flare4'
              ? rand(4.5, 8)
              : kind === 'hand5'
                ? rand(4.5, 7)
                : rand(3.2, 5.5),
          depth: rand(0.55, 1.15),
          col: pick(PALETTE),
          p: rand(0, Math.PI * 2),
          s: rand(0.014, 0.036),
          rot: rand(-0.35, 0.35),
          jitter: Array.from({ length: 10 }, () => rand(0.88, 1.12)),
        };
      });

      // Whisper-thin constellations at margins
      constellations = [
        [
          { x: w * 0.08, y: h * 0.28 },
          { x: w * 0.14, y: h * 0.22 },
          { x: w * 0.18, y: h * 0.31 },
          { x: w * 0.13, y: h * 0.39 },
        ],
        [
          { x: w * 0.81, y: h * 0.64 },
          { x: w * 0.86, y: h * 0.56 },
          { x: w * 0.92, y: h * 0.61 },
          { x: w * 0.89, y: h * 0.71 },
        ],
      ];
    }

    window.addEventListener('resize', init);
    init();

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX / (w || 1);
      my = e.clientY / (h || 1);
    });

    // Click empty sky -> transient star blooms and gently fades away
    window.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input, textarea')) return;
      const sparks = Array.from({ length: 7 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 7 + rand(-0.28, 0.28);
        return {
          vx: Math.cos(ang) * rand(0.45, 1.2),
          vy: Math.sin(ang) * rand(0.45, 1.2),
          r: rand(0.85, 1.5),
        };
      });
      const kind = pick(['starburst8', 'flare4', 'hand5', 'diamond']);
      blooms.push({
        x: e.clientX,
        y: e.clientY,
        age: 0,
        maxAge: 90,
        rot: rand(-0.3, 0.3),
        size: rand(8.5, 12),
        kind,
        sparks,
      });
    });

    // 4-point crystalline flare
    function drawFlare4(x, y, r, rot, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 11;
      const c = r * 0.14;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(c, -c, r, 0);
      ctx.quadraticCurveTo(c, c, 0, r);
      ctx.quadraticCurveTo(-c, c, -r, 0);
      ctx.quadraticCurveTo(-c, -c, 0, -r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 8-point fine diffraction starburst
    function drawStarburst8(x, y, r, rot, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.35);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.lineCap = 'round';

      // Primary vertical/horizontal spikes
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.85, 0); ctx.lineTo(r * 0.85, 0);
      ctx.stroke();

      // Secondary shorter diagonal spikes
      const d = r * 0.48;
      ctx.lineWidth = 0.65;
      ctx.globalAlpha = alpha * 0.72;
      ctx.beginPath();
      ctx.moveTo(-d, -d); ctx.lineTo(d, d);
      ctx.moveTo(d, -d); ctx.lineTo(-d, d);
      ctx.stroke();

      // Luminous core
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.2, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crisp hairline cross glint
    function drawCrossGlint(x, y, r, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.75, 0); ctx.lineTo(r * 0.75, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tiny faceted diamond sparkle
    function drawDiamond(x, y, r, rot, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * 0.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.52, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.52, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Sparse hand-drawn hollow 5-point star
    function drawHand5(x, y, r, rot, jitter, col, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = (i % 2 === 0 ? r : r * 0.42) * jitter[i];
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    function loop(now) {
      ctx.clearRect(0, 0, w, h);
      smx += (mx - smx) * 0.04;
      smy += (my - smy) * 0.04;
      const px = (smx - 0.5) * -14;
      const py = (smy - 0.5) * -10;

      // 1. Soft dreamy bokeh orbs
      for (const o of bokehOrbs) {
        o.x += o.vx;
        o.y += o.vy;
        if (o.x < -40) o.x = w + 40;
        if (o.x > w + 40) o.x = -40;
        if (o.y < -40) o.y = h + 40;
        if (o.y > h + 40) o.y = -40;
        o.p += o.s;
        const a = 0.025 + (Math.sin(o.p) * 0.5 + 0.5) * 0.045;
        const ox = o.x + px * o.depth;
        const oy = o.y + py * o.depth;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, o.r);
        g.addColorStop(0, `rgba(${o.col}, ${a})`);
        g.addColorStop(1, `rgba(${o.col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, o.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Subtle interactive constellations
      const cursorX = smx * w;
      const cursorY = smy * h;
      for (const pts of constellations) {
        const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
        const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
        const dist = Math.hypot(cursorX - cx, cursorY - cy);
        const boost = Math.max(0, 1 - dist / 340) * 0.22;

        ctx.save();
        ctx.strokeStyle = `rgba(207, 224, 255, ${0.1 + boost})`;
        ctx.lineWidth = 0.75;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const x = pt.x + px * 0.4;
          const y = pt.y + py * 0.4;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        for (const pt of pts) {
          ctx.fillStyle = `rgba(235, 244, 255, ${0.38 + boost * 1.6})`;
          ctx.beginPath();
          ctx.arc(pt.x + px * 0.4, pt.y + py * 0.4, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Actively twinkling pinpoints (dual-harmonic shimmer)
      for (const s of pinpoints) {
        s.p1 += s.s1;
        s.p2 += s.s2;
        const base = Math.sin(s.p1) * 0.5 + 0.5;
        const glint = s.sharpTwinkle ? Math.pow(Math.sin(s.p2) * 0.5 + 0.5, 4) * 0.45 : 0;
        const a = Math.min(1, 0.14 + base * 0.68 + glint);
        ctx.globalAlpha = a;
        ctx.fillStyle = s.col;
        ctx.beginPath();
        ctx.arc(s.x + px * s.depth, s.y + py * s.depth, s.r * (1 + glint * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Varied twinkling accent stars
      for (const s of accentStars) {
        s.p += s.s;
        const pulse = Math.sin(s.p) * 0.5 + 0.5;
        const a = 0.22 + Math.pow(pulse, 1.4) * 0.76;
        const curSize = s.size * (0.82 + pulse * 0.28);
        const x = s.x + px * s.depth;
        const y = s.y + py * s.depth;

        if (s.kind === 'starburst8') drawStarburst8(x, y, curSize, s.rot, s.col, a);
        else if (s.kind === 'flare4') drawFlare4(x, y, curSize, s.rot, s.col, a);
        else if (s.kind === 'cross') drawCrossGlint(x, y, curSize, s.col, a);
        else if (s.kind === 'diamond') drawDiamond(x, y, curSize, s.rot, s.col, a);
        else drawHand5(x, y, curSize, s.rot, s.jitter, s.col, a);
      }

      // 5. Graceful shooting stars
      if (now - lastMeteor > 4200 + Math.random() * 4800) {
        meteors.push({
          x: rand(w * 0.08, w * 0.78),
          y: rand(h * 0.04, h * 0.32),
          len: rand(95, 160),
          sp: rand(6.5, 9.5),
          a: 0.92,
          ang: rand(0.45, 0.62),
        });
        lastMeteor = now;
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.sp * Math.cos(m.ang);
        m.y += m.sp * Math.sin(m.ang);
        m.a -= 0.013;
        if (m.a <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        const tx = m.x - m.len * Math.cos(m.ang);
        const ty = m.y - m.len * Math.sin(m.ang);
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `rgba(232, 242, 255, ${m.a})`);
        g.addColorStop(1, 'rgba(232, 242, 255, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      // 6. Transient click-bloom stars (bloom and fade away)
      for (let i = blooms.length - 1; i >= 0; i--) {
        const b = blooms[i];
        b.age++;
        if (b.age >= b.maxAge) {
          blooms.splice(i, 1);
          continue;
        }
        const t = b.age / b.maxAge;
        const easeIn = Math.min(1, t / 0.16);
        const fadeOut = t < 0.24 ? 1 : 1 - (t - 0.24) / 0.76;
        const alpha = easeIn * fadeOut;

        ctx.save();
        ctx.globalAlpha = alpha * 0.34;
        ctx.strokeStyle = '#cfe0ff';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4 + t * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        const curR = b.size * (0.45 + easeIn * 0.55);
        if (b.kind === 'starburst8') {
          drawStarburst8(b.x, b.y, curR * 1.15, b.rot + t * 0.2, '#eef4ff', alpha);
        } else if (b.kind === 'hand5') {
          drawHand5(b.x, b.y, curR, b.rot + t * 0.25, [1, 1, 1.06, 0.95, 0.94, 1.05, 1, 0.96, 1.04, 1], '#e4eeff', alpha);
        } else if (b.kind === 'diamond') {
          drawDiamond(b.x, b.y, curR, b.rot + t * 0.2, '#ffffff', alpha);
        } else {
          drawFlare4(b.x, b.y, curR * 1.1, b.rot + t * 0.2, '#ffffff', alpha);
        }

        for (const sp of b.sparks) {
          ctx.save();
          ctx.globalAlpha = alpha * 0.75;
          ctx.fillStyle = '#dce8ff';
          ctx.beginPath();
          ctx.arc(b.x + sp.vx * b.age * 0.65, b.y + sp.vy * b.age * 0.65, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  // Homepage opening choreography:
  // 1. Silver horizon line draws & "Per aspera, ad astra." rises above it
  // 2. "Per aspera, ad astra." sinks behind the line and vanishes
  // 3. "愿明日，星月满天" rises from behind the line; nav & links stagger in
  if (document.body.classList.contains('home')) {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      document.body.classList.add('intro-motto', 'intro-sink', 'intro-rise', 'intro-ready');
    } else {
      requestAnimationFrame(() => {
        document.body.classList.add('intro-motto');
      });
      setTimeout(() => {
        document.body.classList.add('intro-sink');
      }, 1550);
      setTimeout(() => {
        document.body.classList.add('intro-rise');
      }, 2150);
      setTimeout(() => {
        document.body.classList.add('intro-ready');
      }, 3300);
    }
  }

  // Subpage entrance choreography + staggered reveal
  if (document.body.classList.contains('page')) {
    requestAnimationFrame(() => {
      document.body.classList.add('page-entered');
    });

    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && reveals.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('in-view');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      reveals.forEach((el, idx) => {
        el.style.transitionDelay = Math.min(idx * 0.09, 0.45) + 's';
        io.observe(el);
      });
    } else {
      reveals.forEach((el) => el.classList.add('in-view'));
    }
  }

  // Gentle fade-out transition when navigating between internal pages
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank' || e.metaKey || e.ctrlKey) {
      return;
    }
    e.preventDefault();
    document.body.classList.add('page-leaving');
    setTimeout(() => {
      window.location.href = link.href;
    }, 320);
  });

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
