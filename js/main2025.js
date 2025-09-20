// 2025 interactions: start overlay, background music, petals, video thumbs, timeline rewind

(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // BGM autoplay with muted start + fade-in and a hint fallback
  const bgm = $('#bgm');
  const btnToggle = $('#toggleBgm');
  const soundTop = document.getElementById('soundTopPrompt');
  const fadeInVolume = () => {
    if (!bgm) return;
    // start from 0 volume then ramp to 1
    let v = 0;
    bgm.volume = v;
    bgm.muted = false; // unmute after starting
    const step = () => {
      v = Math.min(1, v + 0.05);
      bgm.volume = v;
      if (v < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const tryPlay = async () => {
    if (!bgm) return;
    try {
      // many browsers allow autoplay if muted initially
      bgm.muted = true;
      await bgm.play();
      // small delay before fade-in to avoid click pops
      setTimeout(fadeInVolume, 150);
      soundTop?.classList.add('hidden');
      return true;
    } catch (e) {
      console.debug('Autoplay blocked:', e);
      soundTop?.classList.remove('hidden');
      return false;
    }
  };
  // Initial attempts on common lifecycle events
  document.addEventListener('DOMContentLoaded', tryPlay);
  window.addEventListener('pageshow', () => { tryPlay(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tryPlay(); });

  // Limited retry with backoff (up to 5 tries)
  let attempts = 0;
  const maxAttempts = 5;
  const scheduleRetry = () => {
    if (attempts >= maxAttempts) return;
    attempts++;
    setTimeout(async () => {
      const ok = await tryPlay();
      if (!ok) scheduleRetry();
    }, Math.min(1000 * attempts, 3000));
  };
  scheduleRetry();
  // on first user gesture (broad set), try to unlock silently
  const unlock = async () => {
    await tryPlay();
    unlockEvents.forEach((ev) => window.removeEventListener(ev, unlock));
  };
  const unlockEvents = ['click','touchstart','touchend','pointerdown','pointerup','mousedown','mouseup','keydown','wheel','scroll','mousemove'];
  unlockEvents.forEach((ev) => {
    const opts = ev === 'keydown' ? undefined : { passive: true };
    window.addEventListener(ev, unlock, opts);
  });

  // Top sound bar explicit play
  soundTop?.addEventListener('click', async () => { await tryPlay(); });
  soundTop?.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); await tryPlay(); }
  });

  // Music toggle button
  if (btnToggle && bgm) {
    const refresh = () => {
      const playing = !bgm.paused;
      btnToggle.setAttribute('aria-pressed', String(playing));
      btnToggle.textContent = playing ? '⏸️ 音乐' : '🔊 音乐';
    };
    btnToggle.addEventListener('click', async () => {
      try {
        if (bgm.paused) {
          await bgm.play();
        } else {
          bgm.pause();
        }
      } catch {}
      refresh();
    });
    bgm.addEventListener('play', refresh);
    bgm.addEventListener('pause', refresh);
    refresh();
  }

  // Floating petals
  const petalLayer = $('.petal-bg');
  if (petalLayer) {
    const PETAL_COUNT = 28;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = document.createElement('div');
      p.className = 'petal';
      const delay = (Math.random() * 12).toFixed(2);
      const duration = 10 + Math.random() * 10;
      const left = Math.random() * 100;
      const size = 8 + Math.random() * 10;
      p.style.left = left + 'vw';
      p.style.animationDelay = delay + 's';
      p.style.animationDuration = duration + 's';
      p.style.width = size + 'px';
      p.style.height = (size * 1.3) + 'px';
      petalLayer.appendChild(p);
    }
  }

  // Video thumbs switching
  const player = $('#player');
  const playerSrc = $('#playerSourceMp4');
  if (player && playerSrc) {
    $$('.thumb').forEach((t) => {
      t.addEventListener('click', () => {
        const src = t.getAttribute('data-src');
        if (!src) return;
        player.pause();
        playerSrc.src = src;
        player.load();
        player.play().catch(() => {});
        // highlight selected
        $$('.thumb').forEach((el) => el.classList.remove('ring-2', 'ring-fuchsia-400'));
        t.classList.add('ring-2', 'ring-fuchsia-400');
      });
    });
  }

  // Timeline rewind
  const rewind = $('#rewind');
  const rewindLabel = $('#rewindLabel');
  const items = $$('#timelineList .milestone');
  const refreshTimeline = (year) => {
    items.forEach((li) => {
      const y = Number(li.getAttribute('data-year'));
      li.classList.remove('past', 'current', 'future');
      if (y < year) li.classList.add('past');
      else if (y === year) li.classList.add('current');
      else li.classList.add('future');
    });
  };
  if (rewind && rewindLabel) {
    const update = () => {
      const y = Number(rewind.value);
      rewindLabel.textContent = String(y);
      rewind.setAttribute('aria-valuenow', String(y));
      refreshTimeline(y);
    };
    rewind.addEventListener('input', update);
    update();
  }

  // Red envelope (hongbao) modal
  const btnHongbao = $('#btnHongbao');
  const modal = $('#hongbaoModal');
  const hbOpen = $('#hbOpen');
  const hbContent = $('#hbContent');
  const hbBox = $('.hongbao');
  const confettiLayer = $('#confetti');
  const closeEls = $$('[data-close]', modal || undefined);

  const openModal = () => {
    if (!(modal instanceof HTMLDialogElement)) return;
    try { modal.showModal(); } catch {}
    modal.classList.remove('hidden');
  };
  const closeModal = () => {
    if (!(modal instanceof HTMLDialogElement)) return;
    try { modal.close(); } catch {}
    modal.classList.add('hidden');
    hbContent?.classList.add('hidden');
    hbBox?.classList.remove('open');
    clearConfetti();
  };
  const clearConfetti = () => { if (confettiLayer) confettiLayer.innerHTML = ''; };
  const burstConfetti = () => {
    if (!confettiLayer) return;
    clearConfetti();
    const colors = ['#ffd447','#ff7a18','#ff2757','#fff'];
    for (let i=0;i<120;i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      const clr = colors[i % colors.length];
      const left = Math.random()*100; const dur = 2 + Math.random()*2.5; const delay = Math.random()*0.5;
      c.style.background = clr; c.style.left = left + 'vw'; c.style.top = '-10%';
      c.style.animationDuration = dur + 's'; c.style.animationDelay = delay + 's';
      confettiLayer.appendChild(c);
    }
  };

  btnHongbao?.addEventListener('click', openModal);
  closeEls.forEach(el => el.addEventListener('click', closeModal));
  hbOpen?.addEventListener('click', () => {
    hbBox?.classList.add('open');
    hbContent?.classList.remove('hidden');
    burstConfetti();
  });
})();
