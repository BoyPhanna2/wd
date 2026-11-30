/* ==========================================================================
   Animations — 3D Rose Petals, Twinkling Stars, Scroll Reveal & Music Playlist
   Respects prefers-reduced-motion; animates only transform & opacity.
   ========================================================================== */

(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let revealObserver = null;
  let audioCtx = null;
  let musicTimer = null;
  let musicEl = null;
  let ytFrame = null;
  const QUEUE_STORAGE_KEY = 'wedding_unplayed_tracks_v1';
  let isPlaying = false;
  let currentTrack = '';
  let activeTracks = [];
  let unplayedQueue = [];
  let trackListSignature = '';
  const failedTracks = new Set();
  let pendingUnlockCleanup = null;

  function observeReveals() {
    const targets = document.querySelectorAll('.reveal');
    if (prefersReduced.matches || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -20px 0px' }
      );
    }

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        revealObserver.observe(el);
      }
    });
  }

  function initAmbientEffects() {
    const layer = document.getElementById('ambient-layer');
    if (!layer || prefersReduced.matches || layer.children.length > 0) return;

    const petalGradients = [
      ['#fde6ea', '#d98ba1'],
      ['#f9d0d9', '#c46783'],
      ['#ee9fb0', '#97304f'],
    ];

    for (let i = 0; i < 10; i += 1) {
      const [c1, c2] = petalGradients[i % petalGradients.length];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 28');
      svg.setAttribute('class', 'rose-petal');
      svg.style.left = `${(i * 9.7 + 4) % 92}%`;
      svg.style.setProperty('--dur', `${10 + (i % 4) * 2.5}s`);
      svg.style.setProperty('--sway-dur', `${3.2 + (i % 3) * 0.9}s`);
      svg.style.setProperty('--delay', `${-(i * 1.3)}s`);
      svg.style.setProperty('--drift', `${(i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 10)}px`);

      const gradId = `petal-g-${i}`;
      svg.innerHTML = `
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c2}"/>
          </linearGradient>
        </defs>
        <path d="M12 2 C19 6 22 14 18 22 C14 27 8 26 5 20 C2 13 6 5 12 2 Z" fill="url(#${gradId})"/>
      `;
      layer.appendChild(svg);
    }

    for (let s = 0; s < 14; s += 1) {
      const star = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const size = 10 + (s % 3) * 4;
      star.setAttribute('viewBox', '0 0 24 24');
      star.setAttribute('class', 'twinkle-star');
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.left = `${(s * 17 + 7) % 94}%`;
      star.style.top = `${(s * 23 + 5) % 92}%`;
      star.style.setProperty('--star-dur', `${2.4 + (s % 4) * 0.8}s`);
      star.style.setProperty('--star-delay', `${-(s * 0.6)}s`);
      star.innerHTML = '<path d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z" fill="currentColor"/>';
      layer.appendChild(star);
    }

    for (let f = 0; f < 10; f += 1) {
      const fstar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const size = 8 + (f % 3) * 3;
      fstar.setAttribute('viewBox', '0 0 24 24');
      fstar.setAttribute('class', 'falling-star');
      fstar.style.width = `${size}px`;
      fstar.style.height = `${size}px`;
      fstar.style.left = `${(f * 11.3 + 5) % 93}%`;
      fstar.style.setProperty('--fall-dur', `${10.5 + (f % 4) * 2.2}s`);
      fstar.style.setProperty('--fall-twinkle', `${2.1 + (f % 3) * 0.7}s`);
      fstar.style.setProperty('--fall-delay', `${-(f * 1.15)}s`);
      fstar.style.setProperty('--fall-drift', `${(f % 2 === 0 ? 1 : -1) * (18 + (f % 3) * 12)}px`);
      fstar.innerHTML = '<path d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z" fill="currentColor"/>';
      layer.appendChild(fstar);
    }

    const shootingPresets = [
      { left: '8%', top: '12%', angle: '28deg', len: '96px', dist: '280px', dur: '6.2s', delay: '-1.2s' },
      { left: '42%', top: '6%', angle: '36deg', len: '112px', dist: '250px', dur: '7.4s', delay: '-3.8s' },
      { left: '4%', top: '34%', angle: '24deg', len: '88px', dist: '300px', dur: '8.1s', delay: '-5.6s' },
      { left: '54%', top: '24%', angle: '40deg', len: '104px', dist: '240px', dur: '6.8s', delay: '-2.5s' },
      { left: '16%', top: '56%', angle: '31deg', len: '92px', dist: '270px', dur: '7.9s', delay: '-4.7s' },
    ];

    shootingPresets.forEach((cfg) => {
      const shooter = document.createElement('span');
      shooter.className = 'shooting-star';
      shooter.style.left = cfg.left;
      shooter.style.top = cfg.top;
      shooter.style.setProperty('--shoot-angle', cfg.angle);

      const streak = document.createElement('span');
      streak.className = 'shooting-star-streak';
      streak.style.setProperty('--shoot-len', cfg.len);
      streak.style.setProperty('--shoot-dist', cfg.dist);
      streak.style.setProperty('--shoot-dur', cfg.dur);
      streak.style.setProperty('--shoot-delay', cfg.delay);

      shooter.appendChild(streak);
      layer.appendChild(shooter);
    });
  }

  function startPentatonicChime() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const pattern = [0, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4];
    let step = 0;

    function playNote() {
      if (!isPlaying || !audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[pattern[step % pattern.length]], now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
      step += 1;
    }

    playNote();
    musicTimer = window.setInterval(playNote, 950);
  }

  function sendYtCommand(func) {
    if (!ytFrame || !ytFrame.contentWindow) return;
    ytFrame.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      'https://www.youtube.com'
    );
  }

  function startYoutubeMusic(videoId) {
    if (!ytFrame) {
      ytFrame = document.createElement('iframe');
      ytFrame.id = 'yt-bg-player';
      ytFrame.title = 'Wedding background music';
      ytFrame.width = '200';
      ytFrame.height = '113';
      ytFrame.allow = 'autoplay; encrypted-media';
      ytFrame.tabIndex = -1;
      ytFrame.setAttribute('aria-hidden', 'true');
      ytFrame.style.cssText = 'position:fixed;left:-9999px;bottom:0;opacity:0.01;pointer-events:none;border:0;';

      const params = new URLSearchParams({
        autoplay: '1',
        loop: '1',
        playlist: videoId,
        controls: '0',
        enablejsapi: '1',
        playsinline: '1',
      });
      if (window.location.origin && window.location.origin !== 'null') {
        params.set('origin', window.location.origin);
      }
      ytFrame.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
      document.body.appendChild(ytFrame);
    } else {
      sendYtCommand('playVideo');
    }
  }

  function resolveTracks(configOrSrc) {
    if (typeof configOrSrc === 'string') return configOrSrc ? [configOrSrc] : [];
    if (!configOrSrc || typeof configOrSrc !== 'object') return [];

    const tracks = [];
    if (Array.isArray(configOrSrc.audioPlaylist)) {
      configOrSrc.audioPlaylist.filter(Boolean).forEach((t) => tracks.push(t));
    }

    const range = configOrSrc.audioRange;
    if (range && typeof range.pattern === 'string') {
      const start = Number.isInteger(range.start) ? range.start : 1;
      const end = Number.isInteger(range.end) ? range.end : start;
      for (let n = start; n <= end; n += 1) {
        tracks.push(range.pattern.replace('{n}', String(n)));
      }
    }

    if (tracks.length === 0 && configOrSrc.audioSrc) {
      tracks.push(configOrSrc.audioSrc);
    }
    return [...new Set(tracks)];
  }

  function loadSavedQueue(validTracks, signature) {
    try {
      const raw = window.sessionStorage.getItem(QUEUE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.signature !== signature || !Array.isArray(parsed.queue)) return null;
      const validSet = new Set(validTracks);
      const filtered = parsed.queue.filter((src) => validSet.has(src) && !failedTracks.has(src));
      return filtered.length > 0 ? filtered : null;
    } catch {
      return null;
    }
  }

  function saveQueue(queue, signature) {
    try {
      window.sessionStorage.setItem(
        QUEUE_STORAGE_KEY,
        JSON.stringify({ signature, queue })
      );
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  }

  function shuffleTracks(playlist, excludeFirst) {
    const playable = playlist.filter((src) => !failedTracks.has(src));
    const pool = playable.length > 0 ? [...playable] : [...playlist];
    if (pool.length <= 1) return pool;

    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    if (excludeFirst && pool[0] === excludeFirst) {
      const swapIdx = pool.findIndex((src) => src !== excludeFirst);
      if (swapIdx > 0) {
        [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
      }
    }
    return pool;
  }

  function syncTrackQueue(configOrSrc) {
    const resolved = resolveTracks(configOrSrc);
    const nextSignature = resolved.join('|');
    if (nextSignature === trackListSignature && activeTracks.length > 0) return;

    trackListSignature = nextSignature;
    activeTracks = resolved;
    failedTracks.clear();

    if (activeTracks.length === 0) {
      unplayedQueue = [];
      return;
    }

    const saved = loadSavedQueue(activeTracks, nextSignature);
    unplayedQueue = saved || shuffleTracks(activeTracks, currentTrack);
  }

  function popNextTrack() {
    if (activeTracks.length === 0) return '';
    if (activeTracks.length === 1) return activeTracks[0];

    unplayedQueue = unplayedQueue.filter((src) => !failedTracks.has(src));
    if (unplayedQueue.length === 0) {
      unplayedQueue = shuffleTracks(activeTracks, currentTrack);
    }

    const next = unplayedQueue.shift() || activeTracks[0];
    saveQueue(unplayedQueue, trackListSignature);
    return next;
  }

  function playNextTrack() {
    if (!isPlaying || !musicEl || activeTracks.length === 0) return;
    currentTrack = popNextTrack();
    if (!currentTrack) return;
    musicEl.src = currentTrack;
    musicEl.play().catch(() => {});
  }

  function clearPendingAutoplayUnlock() {
    if (pendingUnlockCleanup) {
      pendingUnlockCleanup();
      pendingUnlockCleanup = null;
    }
  }

  function armAutoplayUnlock(configOrSrc, btn, dict) {
    clearPendingAutoplayUnlock();
    const onUnlock = (e) => {
      clearPendingAutoplayUnlock();
      if (btn && (e.target === btn || btn.contains(e.target))) {
        return;
      }
      startMusic(configOrSrc, btn, dict);
    };
    document.addEventListener('pointerdown', onUnlock, { capture: true, passive: true });
    document.addEventListener('keydown', onUnlock, { capture: true });
    pendingUnlockCleanup = () => {
      document.removeEventListener('pointerdown', onUnlock, { capture: true });
      document.removeEventListener('keydown', onUnlock, { capture: true });
    };
  }

  function stopMusic() {
    clearPendingAutoplayUnlock();
    isPlaying = false;
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    if (musicEl) {
      musicEl.pause();
    }
    if (ytFrame) {
      sendYtCommand('pauseVideo');
    }
  }

  function startMusic(configOrSrc, btn, dict) {
    if (isPlaying) return;
    clearPendingAutoplayUnlock();
    const srEl = document.getElementById('music-sr-status');
    const hintPill = document.getElementById('audio-hint-pill');
    if (hintPill) hintPill.classList.add('is-hidden');

    isPlaying = true;
    if (btn) btn.setAttribute('aria-pressed', 'true');
    if (srEl && dict && dict.nav) srEl.textContent = dict.nav.musicOnAria;

    syncTrackQueue(configOrSrc);
    const youtubeId = typeof configOrSrc === 'object' && configOrSrc ? (configOrSrc.youtubeVideoId || '') : '';

    if (activeTracks.length > 0) {
      if (!musicEl) {
        musicEl = new Audio();
        musicEl.preload = 'auto';
        musicEl.addEventListener('ended', () => {
          if (activeTracks.length > 1) playNextTrack();
        });
        musicEl.addEventListener('error', () => {
          if (!isPlaying || activeTracks.length === 0) return;
          if (currentTrack) failedTracks.add(currentTrack);
          if (failedTracks.size >= activeTracks.length) {
            if (youtubeId) startYoutubeMusic(youtubeId);
            else startPentatonicChime();
            return;
          }
          playNextTrack();
        });
      }
      musicEl.loop = activeTracks.length === 1;
      if (!currentTrack || !activeTracks.includes(currentTrack) || failedTracks.has(currentTrack)) {
        currentTrack = popNextTrack();
        musicEl.src = currentTrack;
      }
      musicEl.play().catch((err) => {
        if (!isPlaying) return;
        if (err && err.name === 'NotAllowedError') {
          isPlaying = false;
          if (btn) btn.setAttribute('aria-pressed', 'false');
          if (srEl && dict && dict.nav) srEl.textContent = dict.nav.musicOffAria;
          if (hintPill) hintPill.classList.remove('is-hidden');
          armAutoplayUnlock(configOrSrc, btn, dict);
          return;
        }
        if (youtubeId) startYoutubeMusic(youtubeId);
        else startPentatonicChime();
      });
    } else if (youtubeId) {
      startYoutubeMusic(youtubeId);
    } else {
      startPentatonicChime();
    }
  }

  function toggleMusic(configOrSrc, btn, dict) {
    const srEl = document.getElementById('music-sr-status');
    const hintPill = document.getElementById('audio-hint-pill');
    if (hintPill) hintPill.classList.add('is-hidden');

    if (isPlaying) {
      stopMusic();
      if (btn) btn.setAttribute('aria-pressed', 'false');
      if (srEl && dict && dict.nav) srEl.textContent = dict.nav.musicOffAria;
      return;
    }
    startMusic(configOrSrc, btn, dict);
  }

  window.WeddingAnimations = {
    init() {
      initAmbientEffects();
      observeReveals();
    },
    refreshReveals: observeReveals,
    startMusic,
    toggleMusic,
    isMusicPlaying: () => isPlaying,
  };
})();
