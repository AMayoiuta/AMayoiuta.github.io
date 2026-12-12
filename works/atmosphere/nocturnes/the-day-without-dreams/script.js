// =========================================================
// 大人们的童话 — 星星不愿入睡
// 1. 10 页长卷渐进加载（每页末尾星星闪烁加载下一页）
// 2. 朋友手写显现 / 班主任打字机说教 / 经理微信双方对话
// 3. 尽头星星闪烁 10 秒后开口 -> 点击后【先回滚至顶部，再全页上色与覆写】
// 4. 第二遍重读时：班主任的温暖后续动态打字、经理的温暖后续动态微信弹出
// 5. 页尾无缝渐变进璀璨夜空与 Utopia 终幕
// =========================================================

(function () {
  const FINAL_STAR_WAIT_MS = 5000;
  const LOADER_BLINK_MS = 2200;

  let recolored = false;
  let recolorTriggered = false;
  let currentPhase = '0';
  let finalAwake = false;
  let finalTimer = null;
  let eyeBlinkTimer = null;

  let handwritingStarted = false;
  let handwritingDone = false;
  let typewriterStarted = false;
  let typewriterDone = false;
  let typewriterTimer = null;
  let warmTypewriterStarted = false;
  let warmTypewriterTimer = null;

  let wechatStarted = false;
  let wechatDone = false;
  let wechatTimers = [];
  let warmWechatStarted = false;
  let warmWechatTimers = [];

  let activePerformanceCount = 0;
  const visibleLoaders = new Set();

  const CHAPTER_META = {
    1: { phase: '0', back: '← 夜话', center: '7月14日 / 07:15 / 晴', right: '第 1 页', tab: '无法入梦的那一天 — 日记本' },
    2: { phase: '0', back: '← 夜话', center: '7月14日 / 10:20 / 晴', right: '第 2 页', tab: '7月14日 — 日记本' },
    3: { phase: '1', back: '← 夜话', center: '7月14日 / 11:45 / 晴', right: '第 3 页', tab: '7月14日 — 日记本' },
    4: { phase: '1', back: '← 夜话', center: '7月14日 / 13:30 / 多云', right: '第 4 页', tab: '7月14日 — 日记本' },
    5: { phase: '2', back: '← 夜话', center: '7月14日 / 15:10 / 阴', right: '第 5 页', tab: '7月14日 — 备忘' },
    6: { phase: '2', back: '← 夜话', center: '7月14日 / 16:45 / 阴', right: '第 6 页', tab: '7月14日 — 备忘' },
    7: { phase: '3', back: '← 返回上级', center: '7月14日 / 18:10 / 阴', right: '第 7 页', tab: '7月14日 — 记录' },
    8: { phase: '3', back: '← 返回上级', center: '7月14日 / 19:42 / 雨', right: '第 8 页', tab: '7月14日 — 记录' },
    9: { phase: '3', back: '← 返回上级', center: '7月14日 / 21:18 / 雨', right: '工作日志', tab: '7月14日 — 工作日志' },
    10: { phase: '4', back: '← 返回上级', center: '7月14日 / 23:58', right: '闹钟 07:15', tab: '23:58 — 请按时入睡' },
  };
  let currentChapter = 1;

  // ---------- DOM ----------
  const entryVeil = document.getElementById('entry-veil');
  const dawnVeil = document.getElementById('dawn-veil');
  const wishInput = document.getElementById('wish-input');
  const utopiaWishEcho = document.getElementById('utopia-wish-echo');

  // Gently lift the opening welcome veil after entry
  if (entryVeil) {
    setTimeout(() => {
      entryVeil.classList.remove('is-active');
    }, 2600);
  }

  const topbarBack = document.getElementById('topbar-back');
  const topbarCenter = document.getElementById('topbar-center');
  const topbarRight = document.getElementById('topbar-right');

  const typewriterBody = document.getElementById('typewriter-body');
  const typeCursor = document.getElementById('type-cursor');
  const lectureWarmExtra = document.getElementById('lecture-warm-extra');
  const typewriterWarm = document.getElementById('typewriter-warm');
  const typeCursorWarm = document.getElementById('type-cursor-warm');

  const wechatTyping = document.getElementById('wechat-typing');
  const wechatMsgs = Array.from(document.querySelectorAll('#wechat-body .wc-msg'));
  const wechatAfterlife = document.getElementById('wechat-afterlife');
  const wechatWarmMsgs = Array.from(document.querySelectorAll('#wechat-afterlife .wc-msg'));

  const draftText = document.getElementById('draft-text');
  const draftCount = document.getElementById('draft-count');
  const btnTrim = document.getElementById('btn-trim');
  const btnDiscard = document.getElementById('btn-discard');

  const ackBtns = document.querySelectorAll('.btn-ack');
  const ackOutput = document.getElementById('ack-output');
  let ackCount = 0;

  const finalStarZone = document.getElementById('final-star-zone');
  const finalStarBtn = document.getElementById('final-star-btn');
  const finalStarEyes = document.getElementById('final-star-eyes');
  const finalStarSpeech = document.getElementById('final-star-speech');
  const finalLine1 = document.getElementById('final-line-1');
  const finalLine2 = document.getElementById('final-line-2');
  const btnResee = document.getElementById('btn-resee');
  const utopiaFinale = document.getElementById('utopia-finale');
  const btnResetCold = document.getElementById('btn-reset-cold');

  // ---------- Chapter-Specific Animations ----------
  function runHandwriting() {
    if (handwritingStarted) return;
    handwritingStarted = true;
    activePerformanceCount += 1;
    const cards = document.querySelectorAll('#handwritten-stack .hw-card');
    cards.forEach((card, idx) => {
      setTimeout(() => {
        card.classList.add('is-writing');
      }, 240 + idx * 620);
    });
    // Last card starts at 240 + (n-1)*620, 2nd line finishes ~1900ms after
    const totalMs = 240 + Math.max(0, cards.length - 1) * 620 + 1950;
    setTimeout(() => {
      handwritingDone = true;
      activePerformanceCount = Math.max(0, activePerformanceCount - 1);
      tryTriggerVisibleLoaders();
    }, totalMs);
  }

  function runTypewriter(instant) {
    if (!typewriterBody) return;
    const fullText = typewriterBody.dataset.text || '';
    if (instant) {
      clearTimeout(typewriterTimer);
      typewriterBody.textContent = fullText;
      if (typeCursor) typeCursor.classList.add('is-finished');
      if (typewriterStarted && !typewriterDone) {
        activePerformanceCount = Math.max(0, activePerformanceCount - 1);
      }
      typewriterStarted = true;
      typewriterDone = true;
      return;
    }
    if (typewriterStarted) return;
    typewriterStarted = true;
    activePerformanceCount += 1;
    typewriterBody.textContent = '';
    let i = 0;

    function tick() {
      if (i >= fullText.length) {
        if (typeCursor) typeCursor.classList.add('is-finished');
        typewriterDone = true;
        activePerformanceCount = Math.max(0, activePerformanceCount - 1);
        tryTriggerVisibleLoaders();
        return;
      }
      const ch = fullText[i];
      typewriterBody.textContent += ch;
      i += 1;
      let delay = 42;
      if ('，、'.includes(ch)) delay = 180;
      else if ('。？！'.includes(ch)) delay = 300;
      typewriterTimer = setTimeout(tick, delay);
    }
    tick();
  }

  function runWarmTypewriter() {
    if (!typewriterWarm || warmTypewriterStarted) return;
    warmTypewriterStarted = true;
    const fullText = typewriterWarm.dataset.text || '';
    typewriterWarm.textContent = '';
    let i = 0;

    function tick() {
      if (i >= fullText.length) {
        if (typeCursorWarm) typeCursorWarm.classList.add('is-finished');
        return;
      }
      const ch = fullText[i];
      typewriterWarm.textContent += ch;
      i += 1;
      let delay = 52;
      if ('，、'.includes(ch)) delay = 220;
      else if ('。？！…'.includes(ch)) delay = 320;
      warmTypewriterTimer = setTimeout(tick, delay);
    }
    tick();
  }

  function runWechat(instant) {
    if (instant) {
      wechatTimers.forEach(clearTimeout);
      wechatTimers = [];
      wechatMsgs.forEach((m) => m.classList.add('is-shown'));
      if (wechatTyping) wechatTyping.textContent = '';
      if (wechatStarted && !wechatDone) {
        activePerformanceCount = Math.max(0, activePerformanceCount - 1);
      }
      wechatStarted = true;
      wechatDone = true;
      return;
    }
    if (wechatStarted) return;
    wechatStarted = true;
    activePerformanceCount += 1;

    let elapsed = 420;
    wechatMsgs.forEach((msg) => {
      const isLeft = msg.classList.contains('wc-left');
      if (isLeft && wechatTyping) {
        const t1 = setTimeout(() => {
          wechatTyping.textContent = '对方正在输入…';
        }, Math.max(0, elapsed - 650));
        wechatTimers.push(t1);
      }
      const t2 = setTimeout(() => {
        if (wechatTyping) wechatTyping.textContent = '';
        msg.classList.add('is-shown');
      }, elapsed);
      wechatTimers.push(t2);
      elapsed += isLeft ? 1380 : 1080;
    });

    const tEnd = setTimeout(() => {
      wechatDone = true;
      activePerformanceCount = Math.max(0, activePerformanceCount - 1);
      tryTriggerVisibleLoaders();
    }, elapsed + 200);
    wechatTimers.push(tEnd);
  }

  function runWarmWechat() {
    if (warmWechatStarted) return;
    warmWechatStarted = true;

    let elapsed = 520;
    wechatWarmMsgs.forEach((msg) => {
      const isLeft = msg.classList.contains('wc-left');
      if (isLeft && wechatTyping) {
        const t1 = setTimeout(() => {
          wechatTyping.textContent = '对方正在输入…';
        }, Math.max(0, elapsed - 750));
        warmWechatTimers.push(t1);
      }
      const t2 = setTimeout(() => {
        if (wechatTyping) wechatTyping.textContent = '';
        msg.classList.add('is-shown');
      }, elapsed);
      warmWechatTimers.push(t2);
      elapsed += isLeft ? 1680 : 1320;
    });
  }

  // Trigger chapter performances only when the reader actually scrolls them into view
  function watchPerformanceOnce(el, callback, threshold) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      callback();
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0] && entries[0].isIntersecting) {
          callback();
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
  }

  function onChapterRevealed(chapterId) {
    if (chapterId === 'ch-3') {
      watchPerformanceOnce(document.getElementById('handwritten-stack'), runHandwriting, 0.3);
    } else if (chapterId === 'ch-5') {
      watchPerformanceOnce(document.getElementById('lecture-box'), () => runTypewriter(false), 0.4);
    } else if (chapterId === 'ch-8') {
      watchPerformanceOnce(document.getElementById('wechat-frame'), () => runWechat(false), 0.35);
    }
    updateScroll();
  }

  // ---------- Star Loaders Between Chapters ----------
  const starLoaders = Array.from(document.querySelectorAll('.star-loader'));

  function canLoaderRun(loader) {
    if (activePerformanceCount > 0) return false;
    const nextId = loader.dataset.next;
    // Block chapter's own loader until its performance has actually finished
    if (nextId === 'ch-4' && !handwritingDone) return false;
    if (nextId === 'ch-6' && !typewriterDone) return false;
    if (nextId === 'ch-9' && !wechatDone) return false;
    return true;
  }

  function startLoader(loader) {
    if (loader.dataset.state === 'loading' || loader.dataset.state === 'done') return;
    if (!canLoaderRun(loader)) return;

    loader.dataset.state = 'loading';
    loader.classList.add('is-loading');

    const nextId = loader.dataset.next;
    const nextEl = nextId ? document.getElementById(nextId) : null;

    setTimeout(() => {
      loader.classList.remove('is-loading');
      loader.classList.add('is-done');
      loader.dataset.state = 'done';
      if (nextEl && nextEl.classList.contains('is-locked')) {
        nextEl.classList.remove('is-locked');
        nextEl.classList.add('is-revealed');
        onChapterRevealed(nextId);
      }
    }, LOADER_BLINK_MS);
  }

  function tryTriggerVisibleLoaders() {
    visibleLoaders.forEach((loader) => startLoader(loader));
  }

  if ('IntersectionObserver' in window) {
    const loaderObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const loader = entry.target;
          if (entry.isIntersecting) {
            visibleLoaders.add(loader);
            startLoader(loader);
          } else {
            visibleLoaders.delete(loader);
          }
        });
      },
      { threshold: 0.85 }
    );

    starLoaders.forEach((el) => loaderObserver.observe(el));
  }

  // ---------- Warm Re-Read Observers (for Ch 5 Teacher & Ch 8 Manager) ----------
  function armWarmObservers() {
    if (!('IntersectionObserver' in window)) {
      runWarmTypewriter();
      runWarmWechat();
      return;
    }

    if (lectureWarmExtra) {
      const obsTeacher = new IntersectionObserver(
        (entries) => {
          if (entries[0] && entries[0].isIntersecting && recolored) {
            runWarmTypewriter();
            obsTeacher.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      obsTeacher.observe(lectureWarmExtra);
    }

    if (wechatAfterlife) {
      const obsManager = new IntersectionObserver(
        (entries) => {
          if (entries[0] && entries[0].isIntersecting && recolored) {
            runWarmWechat();
            obsManager.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      obsManager.observe(wechatAfterlife);
    }
  }

  // ---------- Draft Box Self-Censoring ----------
  const DRAFT_STAGES = [
    '今天过生日。好像已经很久没有认真看过一次天了，有时候觉得胸口空落落的，也不知道是太累了还是把什么东西弄丢了。',
    '又长了一岁。最近事情比较多，希望今年能少熬点夜，一切顺利。',
    '岁岁平安。',
    '。',
  ];
  let draftIdx = 0;

  if (btnTrim) {
    btnTrim.addEventListener('click', () => {
      if (draftIdx < DRAFT_STAGES.length - 1) {
        draftIdx += 1;
        draftText.textContent = DRAFT_STAGES[draftIdx];
        draftCount.textContent = `已编辑 ${draftIdx + 3} 次 / 未发送`;
        if (draftIdx === DRAFT_STAGES.length - 1) {
          btnTrim.disabled = true;
          btnTrim.style.opacity = '0.5';
        }
      }
    });
  }

  if (btnDiscard) {
    btnDiscard.addEventListener('click', () => {
      draftText.textContent = '（草稿已清空）';
      draftText.style.color = '#9098a5';
      draftCount.textContent = '未发送';
      if (btnTrim) {
        btnTrim.disabled = true;
        btnTrim.style.opacity = '0.45';
      }
      btnDiscard.disabled = true;
      btnDiscard.style.opacity = '0.45';
    });
  }

  // ---------- 23:58 Ack Buttons ----------
  function nowTime() {
    const d = new Date();
    const pad = (v) => String(v).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  ackBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ackCount += 1;
      const label = btn.dataset.label || '收到';
      const row = document.createElement('div');
      if (label === '明天见') {
        row.textContent = `${nowTime()}  收到。`;
      } else if (ackCount <= 3) {
        row.textContent = `${nowTime()}  已记录（${label}）。`;
      } else {
        row.textContent = `${nowTime()}  无需重复确认，请按时入睡。`;
      }
      ackOutput.append(row);
      while (ackOutput.children.length > 4) {
        ackOutput.removeChild(ackOutput.firstChild);
      }
    });
  });

  // ---------- Continuous Background Aging Based on Actual Active Chapter ----------
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  const allChapters = Array.from(document.querySelectorAll('.chapter'));

  function updateScroll() {
    if (recolored) return;

    const triggerY = window.innerHeight * 0.42;
    let activeNum = 1;
    let intraProgress = 0;

    for (const ch of allChapters) {
      if (ch.classList.contains('is-locked')) continue;
      const rect = ch.getBoundingClientRect();
      if (rect.top <= triggerY) {
        activeNum = Number(ch.dataset.chapter) || 1;
        intraProgress = clamp01((triggerY - rect.top) / Math.max(1, rect.height));
      }
    }

    // Smooth global progress (0..1) strictly anchored to chapter 1..10, never skewed by locked chapters
    const p = clamp01((activeNum - 1 + intraProgress * 0.85) / 9);

    let r, g, b;
    if (p < 0.35) {
      const t = p / 0.35;
      r = Math.round(lerp(251, 249, t));
      g = Math.round(lerp(247, 248, t));
      b = Math.round(lerp(237, 245, t));
    } else if (p < 0.7) {
      const t = (p - 0.35) / 0.35;
      r = Math.round(lerp(249, 243, t));
      g = Math.round(lerp(248, 245, t));
      b = Math.round(lerp(245, 248, t));
    } else {
      const t = clamp01((p - 0.7) / 0.28);
      r = Math.round(lerp(243, 236, t));
      g = Math.round(lerp(245, 239, t));
      b = Math.round(lerp(248, 243, t));
    }
    document.documentElement.style.setProperty('--bg-r', String(r));
    document.documentElement.style.setProperty('--bg-g', String(g));
    document.documentElement.style.setProperty('--bg-b', String(b));

    if (activeNum !== currentChapter || currentPhase !== CHAPTER_META[activeNum].phase) {
      currentChapter = activeNum;
      const m = CHAPTER_META[activeNum];
      currentPhase = m.phase;
      document.body.dataset.phase = m.phase;
      if (topbarBack) topbarBack.textContent = m.back;
      if (topbarCenter) topbarCenter.textContent = m.center;
      if (topbarRight) topbarRight.textContent = m.right;
      if (!document.hidden) document.title = m.tab;
    }
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();

  document.addEventListener('visibilitychange', () => {
    if (recolored) {
      document.title = '无法入梦的那一天 ✦';
      return;
    }
    if (document.hidden) {
      if (Number(currentPhase) >= 3) document.title = '明日 07:15 闹钟已开启';
    } else {
      document.title = CHAPTER_META[currentChapter].tab;
    }
  });

  // ---------- Final Loading Star: Blinks 10s, Then Stops & Speaks ----------
  function startFinalStarWait() {
    if (finalAwake || recolored || finalTimer) return;
    finalStarBtn.classList.add('is-blinking-load');
    finalTimer = setTimeout(() => {
      finalTimer = null;
      awakenFinalStar();
    }, FINAL_STAR_WAIT_MS);
  }

  function cancelFinalStarWait() {
    if (finalTimer) {
      clearTimeout(finalTimer);
      finalTimer = null;
    }
    if (!finalAwake) {
      finalStarBtn.classList.remove('is-blinking-load');
    }
  }

  function streamLine(el, text, onDone) {
    if (!el) {
      if (onDone) onDone();
      return;
    }
    el.textContent = '';
    let i = 0;
    function step() {
      if (recolored) return;
      if (i >= text.length) {
        if (onDone) onDone();
        return;
      }
      const ch = text[i];
      el.textContent += ch;
      i += 1;
      let delay = 75;
      if ('，。？'.includes(ch)) delay = 260;
      else if (ch === '…') delay = 140;
      setTimeout(step, delay);
    }
    step();
  }

  function awakenFinalStar() {
    if (finalAwake || recolored) return;
    finalAwake = true;
    finalStarBtn.classList.remove('is-blinking-load');
    finalStarBtn.classList.add('is-awake');
    finalStarBtn.setAttribute('tabindex', '0');
    finalStarSpeech.classList.add('is-visible');

    streamLine(finalLine1, '……你还没睡呀。', () => {
      setTimeout(() => {
        streamLine(finalLine2, '其实我也曾记得你的梦，还想……再看看吗？', () => {
          if (btnResee && !recolored) btnResee.classList.add('is-ready');
        });
      }, 480);
    });

    function scheduleEyeBlink() {
      if (recolored) return;
      eyeBlinkTimer = setTimeout(() => {
        finalStarBtn.classList.add('is-eye-blink');
        setTimeout(() => {
          finalStarBtn.classList.remove('is-eye-blink');
          scheduleEyeBlink();
        }, 160);
      }, 3400 + Math.random() * 2600);
    }
    scheduleEyeBlink();
  }

  if (finalStarZone && 'IntersectionObserver' in window) {
    const finalObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) startFinalStarWait();
        else cancelFinalStarWait();
      },
      { threshold: 0.3 }
    );
    finalObserver.observe(finalStarZone);
  }

  const allLoaderEyes = Array.from(document.querySelectorAll('.loader-star-eyes'));

  function trackEyeGroup(el, mouseX, mouseY, maxOffset) {
    const svg = el.closest('svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.width === 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = mouseX - cx;
    const dy = mouseY - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const ox = (dx / dist) * Math.min(maxOffset, dist / 60);
    const oy = (dy / dist) * Math.min(maxOffset, dist / 60);
    el.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
  }

  window.addEventListener('mousemove', (e) => {
    allLoaderEyes.forEach((eyes) => trackEyeGroup(eyes, e.clientX, e.clientY, 1.8));
    if (!recolored && finalStarEyes) {
      trackEyeGroup(finalStarEyes, e.clientX, e.clientY, 2.2);
    }
  });

  // ---------- SCROLL FIRST, THEN DAWN WASH & RECOLOR ----------
  function syncWishEcho() {
    if (!utopiaWishEcho || !wishInput) return;
    const val = (wishInput.value || '').trim();
    if (val) {
      utopiaWishEcho.textContent = `我一直替你记着呢——“${val}”`;
      utopiaWishEcho.classList.add('has-wish');
    } else {
      utopiaWishEcho.textContent = '';
      utopiaWishEcho.classList.remove('has-wish');
    }
  }

  if (wishInput) {
    wishInput.addEventListener('input', syncWishEcho);
  }

  function applyRecolor() {
    if (recolored) return;
    recolored = true;
    clearTimeout(eyeBlinkTimer);

    // 1. Gentle morning sunlight curtain wash
    if (dawnVeil) dawnVeil.classList.add('is-active');

    // 2. Ensure every chapter is open and first-read animations are settled
    document.querySelectorAll('.chapter.is-locked').forEach((ch) => {
      ch.classList.remove('is-locked');
      ch.classList.add('is-revealed');
    });
    starLoaders.forEach((l) => {
      l.dataset.state = 'done';
      l.classList.remove('is-loading');
      l.classList.add('is-done');
    });
    document.querySelectorAll('#handwritten-stack .hw-card').forEach((c) => c.classList.add('is-writing'));
    runTypewriter(true);
    runWechat(true);
    syncWishEcho();

    // 3. Paint the entire page with true living color underneath the dawn veil
    document.body.classList.add('recolored');
    utopiaFinale.setAttribute('aria-hidden', 'false');

    if (topbarBack) topbarBack.textContent = '← 夜话';
    if (topbarCenter) topbarCenter.textContent = '7月14日 / 晴 / 重新翻开';
    if (topbarRight) topbarRight.textContent = '无法入梦的那一天';
    document.title = '无法入梦的那一天 ✦';

    // 4. Lift the dawn veil after the whisper lands
    setTimeout(() => {
      if (dawnVeil) dawnVeil.classList.remove('is-active');
    }, 3500);

    // 5. Arm the warm re-read animations (teacher's cake typewriter & manager's warm WeChat)
    armWarmObservers();
    setTimeout(initUtopiaSky, 200);
  }

  function triggerRecolor() {
    if (!finalAwake || recolorTriggered) return;
    recolorTriggered = true;
    if (btnResee) btnResee.disabled = true;

    // 1. Scroll back to the very top FIRST while still in cold state
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 2. Wait until we actually reach the top (or 1150ms max), THEN recolor!
    const startedAt = performance.now();
    function waitUntilTop() {
      if (window.scrollY <= 12 || performance.now() - startedAt > 1150) {
        applyRecolor();
      } else {
        requestAnimationFrame(waitUntilTop);
      }
    }
    requestAnimationFrame(waitUntilTop);
  }

  if (finalStarBtn) {
    finalStarBtn.addEventListener('click', () => {
      if (finalAwake) triggerRecolor();
    });
  }

  if (btnResee) {
    btnResee.addEventListener('click', triggerRecolor);
  }

  if (btnResetCold) {
    btnResetCold.addEventListener('click', () => {
      window.location.reload();
    });
  }

  // =========================================================
  // Utopia Ending Starfield Canvas (only for the bottom ending section)
  // =========================================================
  const utopiaCanvas = document.getElementById('utopia-sky');
  const uCtx = utopiaCanvas ? utopiaCanvas.getContext('2d') : null;
  let uRunning = false;
  let uw = 0;
  let uh = 0;
  let uStars = [];
  let uMeteors = [];
  let uBlooms = [];
  let uLastMeteor = 0;
  const SILVER = ['#ffffff', '#eaf1ff', '#d2e2ff', '#bdd5ff', '#e2dcff'];

  function rand(a, b) { return Math.random() * (b - a) + a; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function resizeUtopiaSky() {
    if (!utopiaCanvas || !uCtx || !recolored) return;
    const rect = utopiaFinale.getBoundingClientRect();
    uw = Math.max(320, rect.width);
    uh = Math.max(480, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    utopiaCanvas.width = Math.floor(uw * dpr);
    utopiaCanvas.height = Math.floor(uh * dpr);
    utopiaCanvas.style.width = `${uw}px`;
    utopiaCanvas.style.height = `${uh}px`;
    uCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(280, Math.max(130, Math.floor((uw * uh) / 3400)));
    uStars = Array.from({ length: count }, () => ({
      x: Math.random() * uw,
      y: rand(uh * 0.12, uh),
      r: Math.random() < 0.16 ? rand(1.1, 1.9) : rand(0.4, 1.0),
      col: pick(SILVER),
      p: rand(0, Math.PI * 2),
      s: rand(0.012, 0.032),
    }));
  }

  function drawFlare4(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
  }

  function utopiaFrame(now) {
    if (!uRunning || !uCtx) return;
    uCtx.clearRect(0, 0, uw, uh);

    for (const s of uStars) {
      s.p += s.s;
      uCtx.globalAlpha = 0.32 + (Math.sin(s.p) * 0.5 + 0.5) * 0.65;
      uCtx.fillStyle = s.col;
      uCtx.beginPath();
      uCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      uCtx.fill();
    }
    uCtx.globalAlpha = 1;

    if (now - uLastMeteor > 4800 && Math.random() < 0.018) {
      uLastMeteor = now;
      uMeteors.push({
        x: rand(uw * 0.25, uw * 0.92),
        y: rand(uh * 0.18, uh * 0.46),
        vx: -rand(6.5, 10),
        vy: rand(2.6, 4.8),
        life: 0,
        maxLife: 32,
      });
    }

    for (let i = uMeteors.length - 1; i >= 0; i--) {
      const m = uMeteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life += 1;
      const t = 1 - m.life / m.maxLife;
      uCtx.strokeStyle = `rgba(220, 236, 255, ${t * 0.8})`;
      uCtx.lineWidth = 1.2;
      uCtx.beginPath();
      uCtx.moveTo(m.x, m.y);
      uCtx.lineTo(m.x - m.vx * 6, m.y - m.vy * 6);
      uCtx.stroke();
      if (m.life >= m.maxLife) uMeteors.splice(i, 1);
    }

    for (let i = uBlooms.length - 1; i >= 0; i--) {
      const b = uBlooms[i];
      b.age += 1;
      const t = b.age / b.maxAge;
      const a = 1 - t;
      uCtx.globalAlpha = a * 0.9;
      uCtx.fillStyle = '#eef4ff';
      drawFlare4(uCtx, b.x, b.y, 4 + t * 9);
      uCtx.fill();
      if (b.age >= b.maxAge) uBlooms.splice(i, 1);
    }
    uCtx.globalAlpha = 1;

    requestAnimationFrame(utopiaFrame);
  }

  function initUtopiaSky() {
    if (!utopiaCanvas || !uCtx) return;
    resizeUtopiaSky();
    if (!uRunning) {
      uRunning = true;
      requestAnimationFrame(utopiaFrame);
    }
  }

  if (utopiaFinale) {
    utopiaFinale.addEventListener('click', (e) => {
      if (!recolored || e.target.closest('a, button')) return;
      const rect = utopiaFinale.getBoundingClientRect();
      uBlooms.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        age: 0,
        maxAge: 65,
      });
    });
  }

  window.addEventListener('resize', resizeUtopiaSky);
})();
