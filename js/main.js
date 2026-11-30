/* ==========================================================================
   Main Application — 3-Stage Intro, Circular Countdown, S-Timeline,
   3D Coverflow Gallery, KHQR Tabs, Wishes/RSVP Form & Floating Dock
   ========================================================================== */

(function () {
  const RING_CIRCUMFERENCE = 188.5;
  let countdownInterval = null;
  let coverflowIndex = 0;
  let circleTarget = 0;
  let circleCurrent = 0;
  let orbitRaf = null;
  let dragRaf = null;
  let cachedStageWidth = 360;
  let autoScrollEnabled = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoScrollTimer = null;
  let isGalleryVisible = false;
  let isGalleryInteracting = false;
  let didDragGallery = false;
  let lightboxIndex = 0;
  let lastFocusedTrigger = null;
  let activeCurrency = 'usd';
  const submittedWishes = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ------------------------------------------------------------------------
     3-Stage Intro Reveal Flow (Scratch Foil -> Welcome Splash -> Portrait)
     ------------------------------------------------------------------------ */
  function initIntroFlow() {
    const stageScratch = document.getElementById('stage-scratch');
    const stageWelcome = document.getElementById('stage-welcome');
    const stagePortrait = document.getElementById('stage-portrait');
    const canvas = document.getElementById('scratch-canvas');
    const promptEl = document.getElementById('scratch-prompt');
    const fallbackBtn = document.getElementById('scratch-fallback-btn');
    const continueBtn = document.getElementById('welcome-continue-btn');
    const skipBtn = document.getElementById('portrait-skip-btn');

    if (!stageScratch || !stageWelcome || !stagePortrait || !canvas) return;

    document.body.classList.add('intro-locked');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const AUTO_SCRATCH_IDLE_MS = 6000;
    let currentStage = 1;
    let revealTimer = null;
    let welcomeTimer = null;
    let portraitTimer = null;
    let portraitSlideInterval = null;
    let autoScratchTimer = null;
    let autoScratchRaf = null;
    let isAutoScratching = false;

    function triggerAudioOnGesture() {
      const musicBtn = document.getElementById('music-toggle');
      const dict = window.WeddingI18n.getDict();
      if (window.WeddingAnimations && !window.WeddingAnimations.isMusicPlaying()) {
        window.WeddingAnimations.startMusic(dict?.config || {}, musicBtn, dict);
      }
    }

    function paintGoldFoil() {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#9e741f');
      grad.addColorStop(0.28, '#e5c16c');
      grad.addColorStop(0.52, '#fff0b3');
      grad.addColorStop(0.76, '#d4af37');
      grad.addColorStop(1, '#8a6114');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Brushed metallic foil texture speckles
      for (let i = 0; i < 900; i += 1) {
        const x = (i * 97) % w;
        const y = (i * 53) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(90,60,10,0.12)';
        ctx.fillRect(x, y, 2, 1);
      }
    }

    function spawnScratchBurst() {
      const burst = document.getElementById('scratch-burst');
      if (!burst || reduced) return;
      const count = 18;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (i % 2 === 0 ? 0.12 : -0.12);
        const dist = 115 + (i % 4) * 32;
        const bx = Math.round(Math.cos(angle) * dist);
        const by = Math.round(Math.sin(angle) * dist);
        const isStar = i % 2 === 0;

        const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        el.setAttribute('viewBox', '0 0 24 24');
        el.setAttribute('class', 'burst-particle');
        const sz = isStar ? 18 : 16;
        el.style.width = `${sz}px`;
        el.style.height = `${sz}px`;
        el.style.color = isStar ? '#fff3d2' : '#f9d0d9';
        el.style.setProperty('--bx', `${bx}px`);
        el.style.setProperty('--by', `${by}px`);
        el.style.setProperty('--brot', `${(i % 2 === 0 ? 1 : -1) * (140 + i * 12)}deg`);
        el.style.setProperty('--bdur', `${750 + (i % 3) * 140}ms`);
        el.innerHTML = isStar
          ? '<path d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z" fill="currentColor"/>'
          : '<path d="M12 2 C19 6 22 14 18 22 C14 27 8 26 5 20 C2 13 6 5 12 2 Z" fill="currentColor"/>';
        burst.appendChild(el);
      }
    }

    function spawnWelcomeFallingStars() {
      const shower = document.getElementById('welcome-star-shower');
      if (!shower || reduced) return;
      shower.innerHTML = '';
      shower.hidden = false;

      const glow = document.createElement('span');
      glow.className = 'welcome-star-shower-glow';
      shower.appendChild(glow);

      const shooterPresets = [
        { left: '4%', top: '8%', angle: '28deg', len: '145px', dist: '380px', dur: '1150ms', delay: '40ms' },
        { left: '26%', top: '4%', angle: '34deg', len: '165px', dist: '410px', dur: '1250ms', delay: '180ms' },
        { left: '92%', top: '10%', angle: '148deg', len: '150px', dist: '390px', dur: '1200ms', delay: '110ms' },
        { left: '72%', top: '6%', angle: '142deg', len: '160px', dist: '400px', dur: '1300ms', delay: '320ms' },
        { left: '12%', top: '26%', angle: '24deg', len: '130px', dist: '350px', dur: '1180ms', delay: '460ms' },
        { left: '84%', top: '28%', angle: '154deg', len: '135px', dist: '360px', dur: '1220ms', delay: '580ms' },
        { left: '44%', top: '14%', angle: '36deg', len: '155px', dist: '390px', dur: '1260ms', delay: '720ms' },
        { left: '58%', top: '18%', angle: '144deg', len: '140px', dist: '360px', dur: '1240ms', delay: '880ms' },
      ];

      shooterPresets.forEach((cfg) => {
        const shooter = document.createElement('span');
        shooter.className = 'welcome-shooter';
        shooter.style.left = cfg.left;
        shooter.style.top = cfg.top;
        shooter.style.setProperty('--wshoot-angle', cfg.angle);

        const streak = document.createElement('span');
        streak.className = 'welcome-shooter-streak';
        streak.style.setProperty('--wshoot-len', cfg.len);
        streak.style.setProperty('--wshoot-dist', cfg.dist);
        streak.style.setProperty('--wshoot-dur', cfg.dur);
        streak.style.setProperty('--wshoot-delay', cfg.delay);

        shooter.appendChild(streak);
        shower.appendChild(shooter);
      });

      const starColors = ['#fff8dc', '#f3d98b', '#ffe8a3', '#e5c16c'];
      const starCount = 24;
      for (let i = 0; i < starCount; i += 1) {
        const star = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const size = 11 + (i % 4) * 4;
        const isEightPoint = i % 3 === 0;
        star.setAttribute('viewBox', '0 0 24 24');
        star.setAttribute('class', 'welcome-falling-star');
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${(i * 13.7 + 4) % 94}%`;
        star.style.color = starColors[i % starColors.length];
        star.style.setProperty('--wfall-dur', `${1850 + (i % 5) * 260}ms`);
        star.style.setProperty('--wfall-delay', `${(i % 8) * 145}ms`);
        star.style.setProperty('--wfall-drift', `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 10)}px`);
        star.innerHTML = isEightPoint
          ? '<path d="M12 1 L13.8 9.2 L22 12 L13.8 14.8 L12 23 L10.2 14.8 L2 12 L10.2 9.2 Z" fill="currentColor"/><path d="M5 5 L11 10.5 L19 5 L13.5 12 L19 19 L12 13.5 L5 19 L10.5 12 Z" fill="currentColor" opacity="0.7"/>'
          : '<path d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z" fill="currentColor"/>';
        shower.appendChild(star);
      }

      window.setTimeout(() => {
        shower.hidden = true;
        shower.innerHTML = '';
      }, 4200);
    }

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    function cancelAutoScratch() {
      window.clearTimeout(autoScratchTimer);
      autoScratchTimer = null;
      if (autoScratchRaf) {
        window.cancelAnimationFrame(autoScratchRaf);
        autoScratchRaf = null;
      }
      isAutoScratching = false;
    }

    function finishIntro() {
      if (currentStage >= 4) return;
      currentStage = 4;
      cancelAutoScratch();
      window.clearTimeout(revealTimer);
      window.clearTimeout(welcomeTimer);
      window.clearTimeout(portraitTimer);
      window.clearInterval(portraitSlideInterval);
      stagePortrait.classList.add('is-exiting');
      stageWelcome.hidden = true;
      stageScratch.hidden = true;
      document.body.classList.remove('intro-locked');
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      });
      document.querySelectorAll('.dock-link').forEach((link) => {
        link.classList.toggle('is-active', link.dataset.section === 'main');
      });
      document.getElementById('main')?.classList.add('is-entering');
      spawnWelcomeFallingStars();
      window.setTimeout(() => {
        stagePortrait.hidden = true;
      }, reduced ? 80 : 520);
    }

    function goToPortraitStage() {
      if (currentStage >= 3) return;
      currentStage = 3;
      window.clearTimeout(welcomeTimer);
      stageWelcome.classList.add('is-exiting');
      stagePortrait.hidden = false;
      window.setTimeout(() => {
        stageWelcome.hidden = true;
      }, reduced ? 60 : 380);

      const slides = Array.from(document.querySelectorAll('#portrait-slides > *'));
      const dots = Array.from(document.querySelectorAll('#portrait-dots span'));
      const floralTpl = document.getElementById('portrait-card-floral-tpl');
      if (floralTpl && floralTpl.content) {
        document.querySelectorAll('#portrait-slides .portrait-card-box').forEach((box) => {
          if (!box.querySelector('.portrait-card-floral-frame')) {
            box.appendChild(floralTpl.content.cloneNode(true));
          }
        });
      }
      let slideIdx = 0;

      if (!reduced && slides.length > 1) {
        portraitSlideInterval = window.setInterval(() => {
          slideIdx = (slideIdx + 1) % slides.length;
          slides.forEach((img, idx) => img.classList.toggle('is-active', idx === slideIdx));
          dots.forEach((dot, idx) => dot.classList.toggle('is-active', idx === slideIdx));
        }, 2200);
      }

      portraitTimer = window.setTimeout(finishIntro, reduced ? 1000 : 11000);
    }

    function goToWelcomeStage() {
      if (currentStage >= 2) return;
      currentStage = 2;
      cancelAutoScratch();
      triggerAudioOnGesture();
      canvas.classList.add('is-cleared');
      if (promptEl) promptEl.classList.add('is-hidden');
      stageScratch.classList.add('is-revealed');
      spawnScratchBurst();

      revealTimer = window.setTimeout(() => {
        if (currentStage !== 2) return;
        stageScratch.classList.add('is-exiting');
        stageWelcome.hidden = false;
        window.setTimeout(() => {
          stageScratch.hidden = true;
        }, reduced ? 60 : 420);
        welcomeTimer = window.setTimeout(goToPortraitStage, reduced ? 400 : 1750);
      }, reduced ? 40 : 1850);
    }

    paintGoldFoil();

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let scratching = false;
    let strokeCount = 0;
    let lastPt = null;
    let totalDragDist = 0;

    function isEnoughScratched() {
      if (!ctx) return false;
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let sampled = 0;
      for (let i = 3; i < pixels.length; i += 4 * 16) {
        sampled += 1;
        if (pixels[i] < 64) cleared += 1;
      }
      return sampled > 0 && cleared / sampled >= 0.12;
    }

    function eraseStrokePoint(x, y) {
      if (!ctx || currentStage !== 1) return;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 72;

      if (lastPt) {
        totalDragDist += Math.hypot(x - lastPt.x, y - lastPt.y);
        ctx.beginPath();
        ctx.moveTo(lastPt.x, lastPt.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 36, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPt = { x, y };

      if (promptEl && !promptEl.classList.contains('is-hidden')) {
        promptEl.classList.add('is-hidden');
      }
    }

    function scratchAt(clientX, clientY) {
      if (!ctx || currentStage !== 1) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;

      eraseStrokePoint(x, y);
      strokeCount += 1;

      if (strokeCount % 3 === 0 && isEnoughScratched()) {
        goToWelcomeStage();
      }
    }

    function runAutoScratch() {
      if (currentStage !== 1 || scratching || isAutoScratching) return;
      if (reduced || !ctx) {
        goToWelcomeStage();
        return;
      }

      isAutoScratching = true;
      lastPt = null;
      const w = canvas.width;
      const h = canvas.height;
      const points = [
        { x: w * 0.26, y: h * 0.24 },
        { x: w * 0.74, y: h * 0.30 },
        { x: w * 0.22, y: h * 0.46 },
        { x: w * 0.78, y: h * 0.54 },
        { x: w * 0.26, y: h * 0.70 },
        { x: w * 0.74, y: h * 0.78 },
      ];
      const segCount = points.length - 1;
      const duration = 950;
      let startTime = null;
      let lastSegIdx = 0;

      eraseStrokePoint(points[0].x, points[0].y);

      function step(now) {
        if (currentStage !== 1 || !isAutoScratching) return;
        if (startTime === null) startTime = now;
        const progress = Math.min(1, (now - startTime) / duration);
        const segFloat = progress * segCount;
        const segIdx = Math.min(Math.floor(segFloat), segCount - 1);
        const localT = progress === 1 ? 1 : segFloat - segIdx;

        // Ensure intermediate vertices are hit if a frame skipped across segments
        while (lastSegIdx < segIdx) {
          lastSegIdx += 1;
          eraseStrokePoint(points[lastSegIdx].x, points[lastSegIdx].y);
        }

        const p0 = points[segIdx];
        const p1 = points[segIdx + 1];
        eraseStrokePoint(p0.x + (p1.x - p0.x) * localT, p0.y + (p1.y - p0.y) * localT);

        if (progress < 1) {
          autoScratchRaf = window.requestAnimationFrame(step);
        } else {
          isAutoScratching = false;
          autoScratchRaf = null;
          lastPt = null;
          goToWelcomeStage();
        }
      }

      autoScratchRaf = window.requestAnimationFrame(step);
    }

    function scheduleAutoScratch() {
      window.clearTimeout(autoScratchTimer);
      autoScratchTimer = null;
      if (currentStage !== 1 || isAutoScratching || scratching) return;
      autoScratchTimer = window.setTimeout(runAutoScratch, AUTO_SCRATCH_IDLE_MS);
    }

    scheduleAutoScratch();

    canvas.addEventListener('pointerdown', (e) => {
      cancelAutoScratch();
      scratching = true;
      lastPt = null;
      totalDragDist = 0;
      triggerAudioOnGesture();
      canvas.setPointerCapture?.(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (scratching) scratchAt(e.clientX, e.clientY);
    });

    function endPointerScratch() {
      if (!scratching) return;
      scratching = false;
      lastPt = null;
      // Reveal immediately after a quick swipe or simple tap
      if (currentStage === 1 && (totalDragDist < 8 || isEnoughScratched())) {
        goToWelcomeStage();
      } else if (currentStage === 1) {
        scheduleAutoScratch();
      }
    }

    window.addEventListener('pointerup', endPointerScratch);
    window.addEventListener('pointercancel', endPointerScratch);

    function handleStage1Activity(e) {
      if (currentStage !== 1 || isAutoScratching || scratching) return;
      if (e.target === canvas) return;
      scheduleAutoScratch();
    }

    document.addEventListener('pointerdown', handleStage1Activity, { passive: true });
    document.addEventListener('keydown', handleStage1Activity);

    fallbackBtn?.addEventListener('click', () => {
      triggerAudioOnGesture();
      finishIntro();
    });
    continueBtn?.addEventListener('click', finishIntro);
    stageWelcome.addEventListener('click', finishIntro);
    stagePortrait.addEventListener('click', finishIntro);
    skipBtn?.addEventListener('click', finishIntro);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && currentStage < 4) {
        finishIntro();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Section Renderers
     ------------------------------------------------------------------------ */
  function renderTimeline(dict) {
    const container = document.getElementById('timeline-list');
    if (!container || !dict.schedule) return;
    container.innerHTML = '';

    dict.schedule.events.forEach((ev, idx) => {
      const side = idx % 2 === 0 ? 'left' : 'right';
      const row = document.createElement('div');
      row.className = `timeline-row timeline-row--${side} reveal`;
      row.style.setProperty('--step-idx', String(idx));

      const card = document.createElement('article');
      card.className = 'timeline-card';
      card.innerHTML = `
        <span class="timeline-time">${escapeHtml(ev.time)}</span>
        <p class="timeline-title">${escapeHtml(ev.title)}</p>
      `;

      const dot = document.createElement('span');
      dot.className = 'timeline-dot';
      dot.setAttribute('aria-hidden', 'true');

      row.append(card, dot);
      container.appendChild(row);
    });
  }

  function renderVenue(dict) {
    if (!dict.config) return;
    const dirLink = document.getElementById('directions-link');
    const mapIframe = document.getElementById('venue-map-iframe');
    if (dirLink && dict.config.mapDirectionsUrl) {
      dirLink.href = dict.config.mapDirectionsUrl;
    }
    if (mapIframe && dict.config.mapEmbedUrl && mapIframe.dataset.loadedUrl !== dict.config.mapEmbedUrl) {
      mapIframe.src = dict.config.mapEmbedUrl;
      mapIframe.dataset.loadedUrl = dict.config.mapEmbedUrl;
    }
  }

  function createSvgUse(symbolId, className) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${symbolId}`);
    svg.appendChild(use);
    return svg;
  }

  function renderGallery(dict) {
    const track = document.getElementById('coverflow-track');
    if (!track || !dict.gallery) return;
    track.innerHTML = '';

    const items = dict.gallery.items;
    if (items.length === 0) return;
    if (coverflowIndex >= items.length) {
      coverflowIndex = 0;
      circleTarget = 0;
      circleCurrent = 0;
    }

    items.forEach((item, idx) => {
      const figure = document.createElement('figure');
      figure.className = 'coverflow-slide';
      figure.setAttribute('role', 'button');
      figure.tabIndex = 0;
      figure.setAttribute('aria-label', item.caption || item.alt);

      const crest = createSvgUse('angkor-crown-crest', 'angkor-frame-crest');

      const box = document.createElement('div');
      box.className = 'coverflow-photo-box';

      const viewport = document.createElement('div');
      viewport.className = 'coverflow-photo-viewport';

      const img = document.createElement('img');
      img.src = item.src;
      img.width = item.width || 800;
      img.height = item.height || 600;
      img.loading = 'eager';
      img.alt = item.alt;
      img.style.setProperty('--slide-idx', String(idx));

      viewport.append(
        img,
        createSvgUse('angkor-kbach-corner', 'angkor-corner angkor-corner--tl'),
        createSvgUse('angkor-kbach-corner', 'angkor-corner angkor-corner--tr'),
        createSvgUse('angkor-kbach-corner', 'angkor-corner angkor-corner--bl'),
        createSvgUse('angkor-kbach-corner', 'angkor-corner angkor-corner--br')
      );

      const cap = document.createElement('figcaption');
      cap.className = 'coverflow-caption';
      cap.textContent = item.caption;

      box.append(viewport, cap);
      figure.append(crest, box);

      figure.addEventListener('click', () => {
        if (didDragGallery) return;
        if (idx === coverflowIndex) {
          openLightbox(idx, figure);
        } else {
          rotateToIndex(idx, true);
        }
      });

      figure.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (idx === coverflowIndex) openLightbox(idx, figure);
          else rotateToIndex(idx, true);
        }
      });

      track.appendChild(figure);
    });

    circleTarget = coverflowIndex;
    circleCurrent = coverflowIndex;
    updateGalleryStageWidth();
    layoutCircularSlides(circleCurrent);
    updateCoverflow();
  }

  function updateGalleryStageWidth() {
    const track = document.getElementById('coverflow-track');
    if (track && track.clientWidth > 0) {
      cachedStageWidth = track.clientWidth;
    }
  }

  function wrapModularDiff(diff, total) {
    let wrapped = ((diff % total) + total) % total;
    if (wrapped > total / 2) wrapped -= total;
    return wrapped;
  }

  function layoutCircularSlides(pos) {
    const track = document.getElementById('coverflow-track');
    if (!track) return;
    const slides = track.children;
    const total = slides.length;
    if (total === 0) return;

    const rx = Math.min(146, Math.max(106, cachedStageWidth * 0.34));

    for (let idx = 0; idx < total; idx += 1) {
      const slide = slides[idx];
      const diff = wrapModularDiff(idx - pos, total);
      const theta = (diff / total) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const x = sin * rx;
      const y = (1 - cos) * 18;
      const rotY = -sin * 24;
      const scale = 0.64 + ((cos + 1) / 2) * 0.36;
      const opacity = Math.max(0, Math.min(1, (cos + 0.52) / 1.15));
      const zIndex = Math.round(((cos + 1) / 2) * 20) + 1;
      const pe = opacity < 0.22 ? 'none' : 'auto';
      const vis = opacity < 0.04 ? 'hidden' : 'visible';

      slide.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) perspective(950px) rotateY(${rotY.toFixed(1)}deg)`;
      slide.style.opacity = opacity.toFixed(3);

      if (slide._z !== zIndex) {
        slide._z = zIndex;
        slide.style.zIndex = String(zIndex);
      }
      if (slide._pe !== pe) {
        slide._pe = pe;
        slide.style.pointerEvents = pe;
      }
      if (slide._vis !== vis) {
        slide._vis = vis;
        slide.style.visibility = vis;
      }
    }
  }

  function startOrbitLoop() {
    if (orbitRaf) return;
    let lastTime = 0;
    function tick(now) {
      if (!lastTime) lastTime = now;
      const dt = Math.min(now - lastTime, 50); // cap at 50ms to avoid jumps
      lastTime = now;

      const delta = circleTarget - circleCurrent;
      if (Math.abs(delta) < 0.0015) {
        circleCurrent = circleTarget;
        layoutCircularSlides(circleCurrent);
        orbitRaf = null;
        return;
      }
      // Time-based lerp: smooth across all frame rates
      const t = 1 - Math.pow(0.00004, dt / 1000);
      circleCurrent += delta * t;
      layoutCircularSlides(circleCurrent);
      orbitRaf = window.requestAnimationFrame(tick);
    }
    orbitRaf = window.requestAnimationFrame(tick);
  }

  function stepCircle(delta, smooth = true) {
    const track = document.getElementById('coverflow-track');
    if (!track || track.children.length === 0) return;
    const total = track.children.length;

    if (dragRaf) {
      window.cancelAnimationFrame(dragRaf);
      dragRaf = null;
    }

    circleTarget += delta;
    coverflowIndex = ((Math.round(circleTarget) % total) + total) % total;
    updateCoverflow();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!smooth || reduced) {
      if (orbitRaf) {
        window.cancelAnimationFrame(orbitRaf);
        orbitRaf = null;
      }
      circleCurrent = circleTarget;
      layoutCircularSlides(circleCurrent);
    } else {
      startOrbitLoop();
    }
  }

  function rotateToIndex(index, smooth = true) {
    const track = document.getElementById('coverflow-track');
    if (!track || track.children.length === 0) return;
    const total = track.children.length;
    const diff = wrapModularDiff(index - circleTarget, total);
    stepCircle(diff, smooth);
  }

  function updateCoverflow() {
    const track = document.getElementById('coverflow-track');
    const counter = document.getElementById('gallery-counter');
    if (!track) return;
    const slides = Array.from(track.children);
    const total = slides.length;
    if (total === 0) return;

    slides.forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === coverflowIndex);
    });

    if (counter) {
      counter.textContent = `${coverflowIndex + 1} / ${total}`;
    }
  }

  function restartAutoScroll() {
    if (autoScrollTimer) {
      window.clearInterval(autoScrollTimer);
      autoScrollTimer = null;
    }
    if (!autoScrollEnabled || !isGalleryVisible || isGalleryInteracting) return;

    autoScrollTimer = window.setInterval(() => {
      const lb = document.getElementById('lightbox');
      if (lb && !lb.hidden) return;
      const total = window.WeddingI18n.getDict()?.gallery?.items?.length || 0;
      if (total > 1) {
        stepCircle(1, true);
      }
    }, 2800);
  }

  function renderKhqrAndFooter(dict) {
    const acctEl = document.getElementById('bank-account-num');
    if (acctEl && dict.config) {
      acctEl.textContent =
        activeCurrency === 'khr'
          ? (dict.config.bankAccountKhr || dict.config.bankAccountUsd)
          : dict.config.bankAccountUsd;
    }

    if (dict.footer) {
      const phoneEl = document.getElementById('footer-phone');
      const tgEl = document.getElementById('footer-telegram');
      const mapEl = document.getElementById('footer-map');
      if (phoneEl && dict.footer.phoneHref) phoneEl.href = dict.footer.phoneHref;
      if (tgEl && dict.footer.telegramHref) tgEl.href = dict.footer.telegramHref;
      if (mapEl && dict.footer.mapHref) mapEl.href = dict.footer.mapHref;
    }
  }

  function renderWishes(dict) {
    const listEl = document.getElementById('wishes-list');
    if (!listEl || !dict.wishes) return;
    listEl.innerHTML = '';

    const combined = [...submittedWishes, ...dict.wishes.initialWishes];
    combined.forEach((wish) => {
      const card = document.createElement('article');
      card.className = 'wish-glass-card';
      card.innerHTML = `
        <p class="wish-glass-name">${escapeHtml(wish.name)}</p>
        <div class="wish-glass-rule" aria-hidden="true"></div>
        <p class="wish-glass-text">“${escapeHtml(wish.message)}”</p>
        <p class="wish-glass-time">${escapeHtml(wish.date || '')}</p>
      `;
      listEl.appendChild(card);
    });
  }

  function renderAll(dict) {
    renderTimeline(dict);
    renderVenue(dict);
    renderGallery(dict);
    renderKhqrAndFooter(dict);
    renderWishes(dict);
    if (window.WeddingAnimations) {
      window.WeddingAnimations.refreshReveals();
    }
    startCountdown(dict);
  }

  /* ------------------------------------------------------------------------
     Circular SVG Ring Countdown
     ------------------------------------------------------------------------ */
  function setRing(valId, ringId, value, max) {
    const valEl = document.getElementById(valId);
    const ringEl = document.getElementById(ringId);
    const str = String(value).padStart(2, '0');
    if (valEl && valEl.textContent !== str) valEl.textContent = str;
    if (ringEl) {
      const ratio = Math.max(0, Math.min(1, value / max));
      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      ringEl.style.strokeDashoffset = String(offset.toFixed(1));
    }
  }

  function startCountdown(dict) {
    if (countdownInterval) window.clearInterval(countdownInterval);
    const targetMs = new Date(dict.config.weddingDateIso).getTime();
    const ringsWrap = document.getElementById('countdown-rings');
    const arrivedEl = document.getElementById('countdown-arrived');

    function tick() {
      const diff = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diff <= 0) {
        if (ringsWrap) ringsWrap.hidden = true;
        if (arrivedEl) arrivedEl.hidden = false;
        return;
      }
      if (ringsWrap) ringsWrap.hidden = false;
      if (arrivedEl) arrivedEl.hidden = true;

      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      setRing('cd-days', 'ring-days', days, 365);
      setRing('cd-hours', 'ring-hours', hours, 24);
      setRing('cd-minutes', 'ring-minutes', mins, 60);
      setRing('cd-seconds', 'ring-seconds', secs, 60);
    }

    tick();
    countdownInterval = window.setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     .ics Calendar Export
     ------------------------------------------------------------------------ */
  function formatIcsUtc(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function downloadCalendarIcs() {
    const dict = window.WeddingI18n.getDict();
    if (!dict) return;

    const start = formatIcsUtc(dict.config.weddingDateIso);
    const end = formatIcsUtc(dict.config.weddingEndIso);
    const stamp = formatIcsUtc(new Date().toISOString());
    const summary = `${dict.hero.groomName} & ${dict.hero.brideName} — ${dict.hero.eyebrow}`;
    const location = dict.hero.venueDisplay;
    const description = dict.hero.invitationLine;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Khmer Wedding Website//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:wedding-${start}@khmerwedding.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${summary}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'wedding-invitation.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  /* ------------------------------------------------------------------------
     Gallery Lightbox
     ------------------------------------------------------------------------ */
  function openLightbox(index, triggerEl) {
    const dict = window.WeddingI18n.getDict();
    if (!dict || !dict.gallery || !dict.gallery.items.length) return;

    const lightbox = document.getElementById('lightbox');
    lastFocusedTrigger = triggerEl || document.activeElement;
    lightboxIndex = (index + dict.gallery.items.length) % dict.gallery.items.length;

    updateLightboxContent(dict);
    lightbox.hidden = false;
    document.getElementById('lightbox-close')?.focus();
  }

  function updateLightboxContent(dict) {
    const item = dict.gallery.items[lightboxIndex];
    const img = document.getElementById('lightbox-img');
    const cap = document.getElementById('lightbox-caption');
    img.src = item.src;
    img.alt = item.alt;
    cap.textContent = `${item.caption} (${lightboxIndex + 1} / ${dict.gallery.items.length})`;
  }

  function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  function stepLightbox(delta) {
    const dict = window.WeddingI18n.getDict();
    if (!dict || !dict.gallery) return;
    lightboxIndex = (lightboxIndex + delta + dict.gallery.items.length) % dict.gallery.items.length;
    updateLightboxContent(dict);
  }

  /* ------------------------------------------------------------------------
     Floating Bottom Dock Active Highlight & Interactions
     ------------------------------------------------------------------------ */
  function initDockSpy() {
    const links = Array.from(document.querySelectorAll('.dock-link'));
    if (links.length === 0) return;

    const sections = links
      .map((link) => {
        const id = link.dataset.section || '';
        const el =
          id === 'main'
            ? document.querySelector('#main .hero-section') || document.getElementById('main')
            : document.getElementById(id);
        return el ? { id, el } : null;
      })
      .filter(Boolean);

    if (sections.length === 0) return;

    let pendingTarget = '';
    let pendingTimer = 0;

    const setActive = (id) => {
      if (!id) return;
      links.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.section === id);
      });
    };

    const getScrollActiveId = () => {
      if (window.scrollY <= 16) return sections[0].id;

      const docEl = document.documentElement;
      if (window.innerHeight + window.scrollY >= docEl.scrollHeight - 24) {
        return sections[sections.length - 1].id;
      }

      const triggerY = Math.min(window.innerHeight * 0.38, 280);
      let currentId = sections[0].id;

      for (const { id, el } of sections) {
        if (el.getBoundingClientRect().top <= triggerY) {
          currentId = id;
        } else {
          break;
        }
      }

      return currentId;
    };

    const clearPending = () => {
      pendingTarget = '';
      window.clearTimeout(pendingTimer);
    };

    const updateActiveFromScroll = () => {
      const currentId = getScrollActiveId();
      if (pendingTarget) {
        if (currentId === pendingTarget) {
          clearPending();
        } else {
          return;
        }
      }
      setActive(currentId);
    };

    const lockUntilTarget = (id) => {
      if (!id) return;
      setActive(id);
      pendingTarget = id;
      window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        pendingTarget = '';
        updateActiveFromScroll();
      }, 1200);
    };

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        updateActiveFromScroll();
      });
    };

    links.forEach((link) => {
      link.addEventListener('click', () => {
        lockUntilTarget(link.dataset.section || '');
      });
    });

    document.getElementById('scroll-top-btn')?.addEventListener('click', () => {
      lockUntilTarget(sections[0].id);
    });

    const cancelPendingOnManualScroll = () => {
      if (!pendingTarget) return;
      clearPending();
      onScroll();
    };

    window.addEventListener('wheel', cancelPendingOnManualScroll, { passive: true });
    window.addEventListener('touchstart', cancelPendingOnManualScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('wedding:langchange', onScroll);

    updateActiveFromScroll();
  }

  function showFormStatus(el, message, isError) {
    el.textContent = message;
    el.className = `form-status is-visible ${isError ? 'form-status--error' : 'form-status--success'}`;
  }

  function setupInteractions() {
    document.getElementById('lang-toggle')?.addEventListener('click', () => {
      window.WeddingI18n.toggle();
    });

    const musicBtn = document.getElementById('music-toggle');
    musicBtn?.addEventListener('click', () => {
      const dict = window.WeddingI18n.getDict();
      window.WeddingAnimations.toggleMusic(dict?.config || {}, musicBtn, dict);
    });

    document.getElementById('calendar-btn')?.addEventListener('click', downloadCalendarIcs);
    document.getElementById('scroll-top-btn')?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Circular 3D orbit & auto-scroll gallery controls
    document.getElementById('gallery-prev')?.addEventListener('click', () => {
      stepCircle(-1, true);
      restartAutoScroll();
    });

    document.getElementById('gallery-next')?.addEventListener('click', () => {
      stepCircle(1, true);
      restartAutoScroll();
    });

    const autoBtn = document.getElementById('gallery-auto-btn');
    if (autoBtn) {
      autoBtn.setAttribute('aria-pressed', String(autoScrollEnabled));
      autoBtn.addEventListener('click', () => {
        autoScrollEnabled = !autoScrollEnabled;
        autoBtn.setAttribute('aria-pressed', String(autoScrollEnabled));
        restartAutoScroll();
      });
    }

    const trackEl = document.getElementById('coverflow-track');
    if (trackEl) {
      let dragStartX = 0;
      let dragStartY = 0;
      let dragStartTarget = 0;
      let lastMoveX = 0;
      let lastMoveTime = 0;
      let releaseVelocity = 0;
      let isDragging = false;
      let isHorizontalSwipe = false;
      let swipeDecided = false;

      function scheduleDragLayout() {
        if (dragRaf) return;
        dragRaf = window.requestAnimationFrame(() => {
          dragRaf = null;
          layoutCircularSlides(circleCurrent);
        });
      }

      function beginDrag(clientX, clientY) {
        updateGalleryStageWidth();
        isDragging = true;
        didDragGallery = false;
        isGalleryInteracting = true;
        isHorizontalSwipe = false;
        swipeDecided = false;
        dragStartX = clientX;
        dragStartY = clientY;
        lastMoveX = clientX;
        lastMoveTime = performance.now();
        releaseVelocity = 0;
        dragStartTarget = circleCurrent;
        if (orbitRaf) {
          window.cancelAnimationFrame(orbitRaf);
          orbitRaf = null;
        }
        restartAutoScroll();
      }

      function moveDrag(clientX, clientY, evt) {
        if (!isDragging) return;
        const dx = clientX - dragStartX;
        const dy = clientY - dragStartY;

        if (!swipeDecided && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
          swipeDecided = true;
          isHorizontalSwipe = Math.abs(dx) >= Math.abs(dy) * 0.85;
          if (!isHorizontalSwipe) {
            // Vertical scroll gesture: release immediately so page scrolls natively
            isDragging = false;
            isGalleryInteracting = false;
            trackEl.classList.remove('is-dragging');
            restartAutoScroll();
            return;
          }
          trackEl.classList.add('is-dragging');
        }

        if (!isHorizontalSwipe) return;

        if (evt && evt.cancelable) evt.preventDefault();

        const now = performance.now();
        const elapsed = now - lastMoveTime;
        if (elapsed >= 8) {
          releaseVelocity = (clientX - lastMoveX) / elapsed;
          lastMoveX = clientX;
          lastMoveTime = now;
        }

        if (Math.abs(dx) > 5) didDragGallery = true;
        const dragUnit = Math.max(88, cachedStageWidth * 0.28);
        circleTarget = dragStartTarget - dx / dragUnit;
        circleCurrent = circleTarget;
        scheduleDragLayout();
      }

      function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        isGalleryInteracting = false;
        trackEl.classList.remove('is-dragging');
        if (dragRaf) {
          window.cancelAnimationFrame(dragRaf);
          dragRaf = null;
        }

        const total = trackEl.children.length || 1;
        const deltaTarget = circleTarget - dragStartTarget;
        let snapped;

        if (isHorizontalSwipe && Math.abs(deltaTarget) > 0.55) {
          snapped = Math.round(circleTarget);
        } else if (isHorizontalSwipe && Math.abs(releaseVelocity) > 0.22) {
          const flickDir = releaseVelocity < 0 ? 1 : -1;
          snapped = Math.round(dragStartTarget) + flickDir;
        } else if (isHorizontalSwipe && Math.abs(deltaTarget) > 0.2) {
          snapped = Math.round(dragStartTarget) + (deltaTarget > 0 ? 1 : -1);
        } else {
          snapped = Math.round(circleTarget);
        }

        isHorizontalSwipe = false;
        swipeDecided = false;
        circleTarget = snapped;
        coverflowIndex = ((snapped % total) + total) % total;
        updateCoverflow();
        startOrbitLoop();
        window.setTimeout(() => { didDragGallery = false; }, 60);
        restartAutoScroll();
      }

      // --- Touch events (mobile) ---
      trackEl.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        beginDrag(t.clientX, t.clientY);
      }, { passive: true });

      trackEl.addEventListener('touchmove', (e) => {
        if (!isDragging || e.touches.length !== 1) return;
        const t = e.touches[0];
        moveDrag(t.clientX, t.clientY, e);
      }, { passive: false });

      trackEl.addEventListener('touchend', endDrag, { passive: true });
      trackEl.addEventListener('touchcancel', endDrag, { passive: true });

      // --- Mouse events (desktop) ---
      trackEl.addEventListener('mousedown', (e) => {
        beginDrag(e.clientX, e.clientY);
        e.preventDefault();
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        moveDrag(e.clientX, e.clientY, e);
      });

      window.addEventListener('mouseup', endDrag);

      trackEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepCircle(-1, true);
          restartAutoScroll();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepCircle(1, true);
          restartAutoScroll();
        }
      });

      trackEl.addEventListener('mouseenter', () => {
        isGalleryInteracting = true;
        restartAutoScroll();
      });
      trackEl.addEventListener('mouseleave', () => {
        isGalleryInteracting = false;
        restartAutoScroll();
      });

      window.addEventListener('resize', () => {
        updateGalleryStageWidth();
        layoutCircularSlides(circleCurrent);
      }, { passive: true });
    }

    const gallerySection = document.getElementById('gallery');
    if (gallerySection && 'IntersectionObserver' in window) {
      const galObs = new IntersectionObserver(
        (entries) => {
          isGalleryVisible = entries[0].isIntersecting;
          if (isGalleryVisible) {
            updateGalleryStageWidth();
          }
          restartAutoScroll();
        },
        { threshold: 0.25 }
      );
      galObs.observe(gallerySection);
    }

    // Lightbox controls
    document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      const lb = document.getElementById('lightbox');
      if (!lb || lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });

    // KHQR USD / KHR currency toggle
    const tabUsd = document.getElementById('tab-usd');
    const tabKhr = document.getElementById('tab-khr');
    function switchCurrency(curr) {
      activeCurrency = curr;
      tabUsd?.classList.toggle('is-active', curr === 'usd');
      tabUsd?.setAttribute('aria-selected', String(curr === 'usd'));
      tabKhr?.classList.toggle('is-active', curr === 'khr');
      tabKhr?.setAttribute('aria-selected', String(curr === 'khr'));
      const dict = window.WeddingI18n.getDict();
      if (dict) renderKhqrAndFooter(dict);
    }
    tabUsd?.addEventListener('click', () => switchCurrency('usd'));
    tabKhr?.addEventListener('click', () => switchCurrency('khr'));

    // Copy bank account number
    const copyBtn = document.getElementById('copy-account-btn');
    copyBtn?.addEventListener('click', async () => {
      const dict = window.WeddingI18n.getDict();
      const acct =
        activeCurrency === 'khr'
          ? (dict?.config?.bankAccountKhr || dict?.config?.bankAccountUsd || '')
          : (dict?.config?.bankAccountUsd || '');
      if (!acct) return;
      try {
        await navigator.clipboard.writeText(acct);
      } catch {
        const temp = document.createElement('input');
        temp.value = acct;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      copyBtn.textContent = dict.gift.copiedBtn;
      window.setTimeout(() => {
        const latest = window.WeddingI18n.getDict();
        copyBtn.textContent = latest?.gift?.copyBtn || dict.gift.copyBtn;
      }, 2000);
    });

    // Wishes & RSVP Form
    const wishesForm = document.getElementById('wishes-form');
    wishesForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dict = window.WeddingI18n.getDict();
      const statusEl = document.getElementById('wishes-status');
      const submitBtn = document.getElementById('wishes-submit');
      const nameVal = wishesForm.elements.name.value.trim();
      const msgVal = wishesForm.elements.message.value.trim();

      if (!nameVal || !msgVal) {
        showFormStatus(statusEl, dict.wishes.validationRequired, true);
        return;
      }

      const endpoint = dict.config.wishesEndpoint;
      const isPlaceholder = !endpoint || endpoint.includes('YOUR_');
      submitBtn.disabled = true;
      submitBtn.textContent = dict.wishes.submittingBtn;
      const formData = new FormData(wishesForm);

      try {
        if (isPlaceholder) {
          showFormStatus(statusEl, dict.wishes.demoMsg, false);
        } else {
          const res = await fetch(endpoint, {
            method: 'POST',
            body: formData,
            headers: { Accept: 'application/json' },
          });
          if (!res.ok) throw new Error('Submission failed');
          showFormStatus(statusEl, dict.wishes.successMsg, false);
        }

        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const h = now.getHours();
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = pad(h % 12 || 12);
        const timestamp = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} | ${h12}:${pad(now.getMinutes())}${ampm}`;

        submittedWishes.unshift({
          name: nameVal,
          message: msgVal,
          date: timestamp,
        });
        renderWishes(window.WeddingI18n.getDict());
        wishesForm.reset();
      } catch {
        showFormStatus(statusEl, dict.wishes.errorMsg, true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = dict.wishes.submitBtn;
      }
    });
  }

  document.addEventListener('wedding:langchange', (e) => {
    renderAll(e.detail.dict);
  });

  document.addEventListener('DOMContentLoaded', async () => {
    initIntroFlow();
    setupInteractions();
    initDockSpy();
    window.WeddingAnimations.init();
    try {
      await window.WeddingI18n.init();
    } catch (err) {
      console.error(err);
    }
  });
})();
